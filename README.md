<div align="center">
  <img src="docs/pastel-banner.svg" alt="FairHire Assist — Pastel Morphism Banner" width="100%" />

  <br /><br />

  <p>
    <img src="https://img.shields.io/badge/React-19-99F6E4?style=for-the-badge&logo=react&logoColor=0F766E" alt="React 19" />
    <img src="https://img.shields.io/badge/TypeScript-5+-DDD6FE?style=for-the-badge&logo=typescript&logoColor=5B21B6" alt="TypeScript" />
    <img src="https://img.shields.io/badge/Tailwind_CSS-v4-BAE6FD?style=for-the-badge&logo=tailwindcss&logoColor=0369A1" alt="Tailwind CSS v4" />
    <img src="https://img.shields.io/badge/Gemini_AI-Live_Evaluation-FEF3C7?style=for-the-badge&logo=googlegemini&logoColor=B45309" alt="Gemini AI" />
    <img src="https://img.shields.io/badge/Privacy-Zero_Storage-FFE4E6?style=for-the-badge" alt="Zero Storage" />
  </p>

  <h3>Smart, fair resume screening and full candidate comparison in seconds.</h3>
  <p>
    Built with an interactive <strong>pastel color morphism</strong> interface — just add your Job Description and candidate resumes to automatically hide personal bias, rank every candidate from best to worst, inspect strengths and missing skills, and send interview invites.
  </p>
</div>

---

## How It Works

<div align="center">
  <img src="docs/pastel-workflow.svg" alt="FairHire Assist Automated 5-Step Workflow" width="100%" />
</div>

---

## Key Features

| Feature | What It Does |
| :--- | :--- |
| **JD-First Automated Criteria** | Reads your Job Description and automatically extracts weighted evaluation requirements totaling `100%` — no manual rubric setup required. |
| **Multi-Format Browser Parsing** | Reads **PDF** (`pdfjs-dist`), **DOCX** (`mammoth`), **TXT**, **CSV** (one candidate per row), and pasted text right in your browser. |
| **Smart Multi-Profile Splitter** | Automatically separates multiple candidates pasted into one text box or uploaded in a single document so every applicant is scored individually. |
| **In-Browser Privacy Shield** | Redacts 11 sensitive personal attributes (*Name, Email, Phone, Address, Photo, Age/DOB, Gender, Marital Status, Religion/Caste, Nationality, Disability*) **before** any AI call. |
| **Full Candidate Comparison Table** | Shows **all uploaded candidates** ranked from `#1 Best Match` to `Lowest Match`, highlighting **What Is Strong**, **What Is Missing**, **Best Candidate**, and **Why to Skip** the lowest fit. |
| **Live Gemini AI + Fallback** | Evaluates candidates using Gemini (`gemini-4-hydrogen` with automatic model/local rule-based fallback) and verifies evidence quotes against source text. |
| **1-Click Messaging & Export** | Choose or Skip candidates directly, draft interview invites or missing-info follow-ups, copy CSV/summaries, or print a clean PDF shortlist report. |
| **Interactive Pastel UI/UX** | Cursor-reactive silky pastel aurora waves, luminous click halos, 3D tilt cards, light pastel / twilight dark mode toggle, and `prefers-reduced-motion` support. |

---

## Tech Stack

- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS v4, Motion (`motion/react`), Lucide Icons
- **Document Parsing:** `pdfjs-dist` (PDF), `mammoth` (DOCX), custom RFC-4180 CSV & multi-profile text splitters
- **Backend Proxy:** Express (`server.ts`) + `@google/genai` SDK (stateless, zero database or disk storage)

---

## Local Setup

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Configure environment variables:**
   Copy `.env.example` to `.env` and add your Gemini API key:
   ```env
   GEMINI_API_KEY="your_gemini_api_key_here"
   ```

3. **Run in development:**
   ```bash
   npm run dev
   ```
   The app will start on `http://localhost:3000`.

4. **Build for production:**
   ```bash
   npm run build
   npm start
   ```

---

## Project Structure

```text
├── docs/
│   ├── pastel-banner.svg          # Pastel morphism GitHub README banner
│   └── pastel-workflow.svg        # 5-step automated workflow graphic
├── src/
│   ├── components/
│   │   ├── InteractivePastelBackdrop.tsx
│   │   ├── Navbar.tsx
│   │   ├── HeroSection.tsx
│   │   ├── ProblemSection.tsx
│   │   ├── SolutionSection.tsx
│   │   ├── AiToolSection.tsx
│   │   ├── ToolInputPanel.tsx
│   │   ├── ToolResultsTabs.tsx
│   │   ├── AboutSection.tsx
│   │   └── Footer.tsx
│   ├── lib/
│   │   ├── fileParser.ts          # PDF, DOCX, TXT, CSV extraction
│   │   ├── profileSplitter.ts     # Auto-splits multi-candidate pastes/files
│   │   ├── privacyFilter.ts       # Local 11-category PII redaction
│   │   └── ruleEngine.ts          # JD criteria extraction, AI & fallback scoring
│   └── data/
│       └── sampleData.ts          # 6 built-in demo candidate profiles
├── server.ts                      # Stateless Express + Gemini API server
└── .env.example
```

---

## Privacy Notice

All file parsing, multi-profile splitting, and sensitive attribute redaction run locally in your browser. Nothing is stored in any database or saved on disk.

---

<div align="center">
  <sub>Built with pastel color morphism · FairHire Assist</sub>
</div>
