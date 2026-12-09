import "dotenv/config";
import express from "express";
import type { Request, Response } from "express";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { GoogleGenAI, Type } from "@google/genai";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const SYSTEM_INSTRUCTION =
  "You are an automated recruitment evaluation assistant. Compare the candidate profile strictly against the given job description and criteria. Never infer or use name, age, gender, religion, caste, nationality, marital status, disability, photo, or address. If information is missing write 'Not provided' and never guess. Quote a short verbatim snippet from the profile text for each criterion rating (Met, Partial, Not provided). A career gap must be flagged neutrally and never penalised. Write a clear, plain-English 1-2 sentence summary so a recruiter can understand the fit immediately. Return JSON only.";

interface IncomingCriterion {
  id: string;
  name: string;
  keywords: string[];
  priority: "must-have" | "nice-to-have";
  weight: number;
}

interface EvaluateBody {
  redactedText?: unknown;
  jobDescription?: unknown;
  criteria?: unknown;
  candidateRef?: unknown;
}

function getConfiguredApiKey(): string | null {
  const key = process.env.GEMINI_API_KEY?.trim();
  if (!key || key === "MY_GEMINI_API_KEY") {
    return null;
  }
  return key;
}

async function startServer(): Promise<void> {
  const app = express();
  const port = 3000;

  app.use(express.json({ limit: "1mb" }));

  // Stateless health check
  app.get("/api/health", (_req: Request, res: Response) => {
    res.json({
      ok: true,
      aiAvailable: Boolean(getConfiguredApiKey()),
      model: "gemini-4-hydrogen",
    });
  });

  // Stateless live Gemini evaluation proxy — stores nothing on disk or across requests.
  // Receives only browser-redacted candidate text, job description, and extracted criteria.
  app.post("/api/evaluate", async (req: Request, res: Response) => {
    const apiKey = getConfiguredApiKey();
    if (!apiKey) {
      res.status(503).json({
        error: "Gemini API key is not configured on the server.",
        fallbackRecommended: true,
      });
      return;
    }

    const body = req.body as EvaluateBody;
    if (typeof body?.redactedText !== "string" || body.redactedText.trim().length === 0) {
      res.status(400).json({ error: "Candidate text is required." });
      return;
    }

    if (!Array.isArray(body?.criteria) || body.criteria.length === 0) {
      res.status(400).json({ error: "At least one evaluation criterion is required." });
      return;
    }

    const sanitizedText = body.redactedText.slice(0, 35000);
    const jobDescription =
      typeof body.jobDescription === "string"
        ? body.jobDescription.slice(0, 12000)
        : "";
    const candidateRef =
      typeof body.candidateRef === "string" ? body.candidateRef.slice(0, 64) : "CANDIDATE";

    const criteriaList: IncomingCriterion[] = [];
    for (const item of body.criteria.slice(0, 20)) {
      if (
        item &&
        typeof item === "object" &&
        typeof (item as IncomingCriterion).id === "string" &&
        typeof (item as IncomingCriterion).name === "string"
      ) {
        const c = item as IncomingCriterion;
        criteriaList.push({
          id: c.id.slice(0, 64),
          name: c.name.slice(0, 140),
          keywords: Array.isArray(c.keywords)
            ? c.keywords.filter((k): k is string => typeof k === "string").slice(0, 20)
            : [],
          priority: c.priority === "nice-to-have" ? "nice-to-have" : "must-have",
          weight: typeof c.weight === "number" ? c.weight : 0,
        });
      }
    }

    if (criteriaList.length === 0) {
      res.status(400).json({ error: "Criteria list could not be validated." });
      return;
    }

    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });

    const userPrompt = [
      `Candidate Reference: ${candidateRef}`,
      "",
      jobDescription ? `Job Description:\n${jobDescription}\n` : "",
      "Criteria Extracted from Job Description:",
      ...criteriaList.map(
        (c, idx) =>
          `${idx + 1}. [id=${c.id}] ${c.name} (${c.priority}, weight=${c.weight}%) | keywords: ${c.keywords.join(", ") || "none"}`
      ),
      "",
      "Instructions:",
      "- Rate every criterion above as 'Met', 'Partial', or 'Not provided' based strictly on the redacted profile.",
      "- Copy an exact short verbatim phrase from the profile content (not a heading) for evidenceQuote, or 'Not provided'.",
      "- Write a simple 1-2 sentence plain-English summary, 2-3 short strengths, and 1-3 missing gaps (if any).",
      "- Convert months to years and count internships, freelance work, and projects.",
      "- Never penalise career breaks; set careerBreakDetected=true and write a neutral note if mentioned.",
      "",
      "Redacted Profile Text:",
      sanitizedText,
    ].join("\n");

    const candidateModels = ["gemini-4-hydrogen", "gemini-3.1-flash-lite"];
    let lastErrorMessage = "Gemini evaluation request failed.";

    for (const modelName of candidateModels) {
      try {
        const response = await ai.models.generateContent({
          model: modelName,
          contents: userPrompt,
          config: {
            systemInstruction: SYSTEM_INSTRUCTION,
            responseMimeType: "application/json",
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                summary: {
                  type: Type.STRING,
                  description: "1-2 simple, easy-to-read sentences explaining how well this candidate matches the job.",
                },
                strengths: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                  description: "Up to 3 short, clear candidate strengths matching the job.",
                },
                gaps: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                  description: "Up to 3 missing skills or details not found in the profile.",
                },
                skillsFound: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                  description: "Job-relevant skills explicitly stated in the redacted text.",
                },
                education: {
                  type: Type.STRING,
                  description: "Education qualification found, or 'Not provided'.",
                },
                experienceYears: {
                  type: Type.NUMBER,
                  description: "Total relevant years of experience including internships, freelance, and projects. 0 if not provided.",
                },
                experienceProvided: {
                  type: Type.BOOLEAN,
                  description: "Whether duration of experience was stated in the profile.",
                },
                experienceSummary: {
                  type: Type.STRING,
                  description: "Short factual summary of experience found, or 'Not provided'.",
                },
                careerBreakDetected: {
                  type: Type.BOOLEAN,
                  description: "True if a career gap, sabbatical, or caregiving break is mentioned.",
                },
                careerBreakNote: {
                  type: Type.STRING,
                  description: "Neutral note if careerBreakDetected is true, otherwise empty string.",
                },
                criteriaEvaluations: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      criterionId: { type: Type.STRING },
                      rating: {
                        type: Type.STRING,
                        description: "Must be exactly one of: Met, Partial, Not provided",
                      },
                      evidenceQuote: {
                        type: Type.STRING,
                        description: "Exact short quote copied verbatim from the profile content, or 'Not provided'.",
                      },
                    },
                    required: ["criterionId", "rating", "evidenceQuote"],
                  },
                },
              },
              required: [
                "summary",
                "strengths",
                "gaps",
                "skillsFound",
                "education",
                "experienceYears",
                "experienceProvided",
                "experienceSummary",
                "careerBreakDetected",
                "careerBreakNote",
                "criteriaEvaluations",
              ],
            },
          },
        });

        const rawText = (response.text ?? "{}").trim();
        const parsed = JSON.parse(rawText);
        res.json({ ok: true, model: modelName, evaluation: parsed });
        return;
      } catch (err) {
        lastErrorMessage =
          err instanceof Error ? err.message : "Gemini evaluation request failed.";
      }
    }

    res.status(502).json({
      error: lastErrorMessage,
      fallbackRecommended: true,
    });
  });

  const isProd = process.env.NODE_ENV === "production";

  if (!isProd) {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, "dist");
    app.use(express.static(distDir));
    app.get("/{*path}", (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, "index.html"));
    });
  }

  app.listen(port, "0.0.0.0", () => {
    console.log(`FairHire Assist server running on http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
