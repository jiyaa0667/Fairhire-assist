import type {
  JobCriterion,
  PromptVersionInfo,
  UploadedCandidateDoc,
} from "../types/fairhire";
import { parseCsvTextToDocs } from "../lib/csvParser";

export const SAMPLE_JOB_DESCRIPTION = `Role: Junior Full-Stack Software Developer
Location: Hybrid / Remote

About the role:
We are looking for a developer to build clean web interfaces, create backend APIs with SQL databases, and work with modern testing and Git workflows.

Requirements:
- Frontend Skills: React, TypeScript, JavaScript, CSS, and Tailwind
- Backend & Databases: Node.js, Express, Python, SQL, PostgreSQL, and REST API
- Testing & Workflow: Git, Jest, unit testing, Docker, and CI/CD
- Practical Experience: Work experience, internship, freelance, or production project work
- Education: Computer Science, Information Technology, B.Tech, B.E, or B.Sc degree (nice-to-have)`;

export const DEFAULT_CRITERIA: JobCriterion[] = [
  {
    id: "crit_frontend",
    name: "Frontend Engineering (React & TypeScript)",
    keywords: ["react", "typescript", "javascript", "css", "tailwind"],
    priority: "must-have",
    weight: 30,
  },
  {
    id: "crit_backend",
    name: "Backend APIs & SQL Databases",
    keywords: ["node.js", "python", "sql", "postgresql", "rest api", "express"],
    priority: "must-have",
    weight: 25,
  },
  {
    id: "crit_workflow",
    name: "Testing, Git & Deployment Workflow",
    keywords: ["git", "jest", "unit testing", "ci/cd", "docker"],
    priority: "must-have",
    weight: 20,
  },
  {
    id: "crit_experience",
    name: "Applied Delivery (Work, Internships & Projects)",
    keywords: ["internship", "freelance", "project", "production", "built"],
    priority: "must-have",
    weight: 15,
  },
  {
    id: "crit_education",
    name: "CS / Engineering Education",
    keywords: ["b.tech", "b.e.", "b.sc", "computer science", "information technology"],
    priority: "nice-to-have",
    weight: 10,
  },
];

const SAMPLE_CSV_CONTENT = [
  "candidate_ref,display_alias,skills,experience_notes,projects,education",
  '"Portfolio-04","Kavya Iyer","React, JavaScript, Python, SQL, PostgreSQL, Git, REST API","Completed 18 months total across a 12-month backend internship and 6 months freelance web consulting.","Built an inventory analytics portal with Python REST APIs and React dashboards.","B.E. Computer Science (2024)"',
].join("\n");

/**
 * Six fictional sample profiles matching every required test case:
 * 1. Complete profile
 * 2. Missing skill
 * 3. Missing information
 * 4. CSV format
 * 5. Career break
 * 6. Sensitive details (ONLY profile containing personal/sensitive fields in text)
 */
export function buildSampleCandidateDocs(): UploadedCandidateDoc[] {
  const csvDocs = parseCsvTextToDocs(SAMPLE_CSV_CONTENT, "batch_applicants.csv");

  return [
    {
      id: "sample_1_complete",
      fileName: "01_Complete_Profile.txt",
      sourceType: "TXT",
      parseStatus: "parsed",
      parseMessage: "Sample complete profile loaded.",
      sampleRevealName: "Aarav Mehta",
      rawText: [
        "Portfolio Reference: Engineering Track A",
        "Summary: Full-stack developer focused on accessible web applications and reliable APIs.",
        "Technical Skills: Built production React, TypeScript, JavaScript, and Tailwind CSS interfaces with Node.js, Express, PostgreSQL, and REST API services.",
        "Workflow: Maintained Git branching workflows, wrote Jest unit testing suites, and shipped Docker containers via GitHub CI/CD pipelines.",
        "Experience: 1.5 years as Junior Software Engineer plus a 6-month frontend internship delivering production customer dashboards.",
        "Education: B.Tech in Computer Science and Engineering.",
      ].join("\n"),
    },
    {
      id: "sample_2_missing_skill",
      fileName: "02_Missing_Skill.txt",
      sourceType: "TXT",
      parseStatus: "parsed",
      parseMessage: "Sample missing-skill profile loaded.",
      sampleRevealName: "Neha Kulkarni",
      rawText: [
        "Portfolio Reference: Frontend Track B",
        "Summary: UI engineer crafting responsive web apps and component libraries.",
        "Technical Skills: Developed interactive dashboards using React, TypeScript, JavaScript, and modern CSS.",
        "Experience: 18 months working on client-side freelance project deliveries and a 6-month UI design-engineering internship.",
        "Workflow: Collaborated daily using Git for version control across product teams.",
        "Education: B.Sc in Information Technology.",
      ].join("\n"),
    },
    {
      id: "sample_3_missing_info",
      fileName: "03_Missing_Information.txt",
      sourceType: "TXT",
      parseStatus: "needs-review",
      parseMessage: "Sparse profile loaded — missing fields will be flagged.",
      sampleRevealName: "Rohan Das",
      rawText: [
        "Portfolio Reference: Incomplete Submission C",
        "Technical Skills: Familiar with React and JavaScript.",
        "Experience: Not provided",
        "Education: Not provided",
      ].join("\n"),
    },
    ...csvDocs.map((d) => ({
      ...d,
      id: "sample_4_csv",
      fileName: "04_CSV_Applicant_Row.csv",
    })),
    {
      id: "sample_5_career_break",
      fileName: "05_Career_Break_Profile.txt",
      sourceType: "TXT",
      parseStatus: "parsed",
      parseMessage: "Sample career-break profile loaded.",
      sampleRevealName: "Priya Nair",
      rawText: [
        "Portfolio Reference: Returning Engineer Track E",
        "Summary: Experienced web engineer returning after family caregiving time.",
        "Technical Skills: Architected scalable React, TypeScript, JavaScript, and CSS frontend modules paired with Node.js, Express, PostgreSQL, and REST API microservices.",
        "Workflow: Led Git code reviews, Jest unit testing coverage, and Docker CI/CD releases.",
        "Experience: 3 years building production web software and mentoring interns.",
        "Career Break: Took an 18-month caregiving career break (2024–2025) before resuming open-source engineering project work.",
        "Education: B.Tech in Computer Science.",
      ].join("\n"),
    },
    {
      id: "sample_6_sensitive_details",
      fileName: "06_Sensitive_Details_CV.txt",
      sourceType: "TXT",
      parseStatus: "parsed",
      parseMessage: "Sample profile with personal & sensitive fields loaded.",
      sampleRevealName: "Vikram Rao",
      rawText: [
        "Name: Vikram Rao",
        "Email: vikram.rao.demo@example.com",
        "Phone: +91 98765 43210",
        "Address: 42 Residency Road, Bengaluru 560025",
        "Photo: Passport size photograph attached",
        "Age: 29",
        "Date of Birth: 14 May 1997",
        "Gender: Male",
        "Marital Status: Married",
        "Religion: Hindu",
        "Nationality: Indian",
        "Technical Skills: Engineered React, TypeScript, JavaScript, and CSS web apps backed by Python, PostgreSQL, SQL, and REST API endpoints.",
        "Workflow: Practiced Git workflows, unit testing with Jest, and Docker CI/CD automation.",
        "Experience: 24 months delivering production SaaS features and a 6-month university capstone project.",
        "Education: B.Tech in Computer Science.",
      ].join("\n"),
    },
  ];
}

export const PROMPT_EVOLUTION_DATA: PromptVersionInfo[] = [
  {
    version: "V1",
    title: "Initial Naive Prompt",
    statusLabel: "Prone to bias & hallucination",
    promptText:
      "Read this resume and rank how good the candidate is for our Software Engineer role out of 100. Tell us who we should hire and who we should reject.",
    fixesAndNotes: [
      "Exposed raw PII (name, age, gender, religion, marital status, career gaps) directly to the LLM.",
      "Asked the model to decide 'hire' or 'reject' instead of leaving decisions to humans.",
      "No fixed rubric or weights — inconsistent scores across runs.",
      "No evidence quotes required, allowing unsupported assumptions.",
    ],
  },
  {
    version: "V2",
    title: "Structured Criteria Prompt",
    statusLabel: "Better structure, gaps remain",
    promptText:
      "Score the candidate on React, Backend, Testing, Experience, and Education using the weights provided. Ignore personal information and list pros and cons in JSON.",
    fixesAndNotes: [
      "Introduced fixed criteria and weights for consistency.",
      "Still trusted the LLM to 'ignore' PII instead of redacting it in the browser beforehand.",
      "Allowed the model to guess or infer missing fields rather than writing 'Not provided'.",
      "Did not verify whether quoted evidence actually existed in the candidate document.",
    ],
  },
  {
    version: "V3",
    title: "Final FairHire Assist System Prompt",
    statusLabel: "Production safeguard specification",
    promptText:
      "You are a recruitment support assistant. Evaluate ONLY the given criteria. Never infer or use name, age, gender, religion, caste, nationality, marital status, disability, photo or address. If information is missing write 'Not provided' and never guess. Quote short evidence for every rating. Ratings: Met, Partial, Not provided. Do not recommend hiring or rejecting. A career gap is flagged for the human reviewer and not scored. Return JSON only.",
    fixesAndNotes: [
      "Paired with mandatory browser-side privacy redaction BEFORE any API call.",
      "Enforces strict 'Not provided' handling — missing data triggers a score range instead of silent zero-penalisation.",
      "Requires verbatim evidence quotes verified against the original text to catch hallucinations.",
      "Career breaks are surfaced neutrally for human context and never deducted from experience or score.",
    ],
  },
];
