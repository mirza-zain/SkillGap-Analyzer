# SkillGap — Resume-to-Job Fit Analyzer

SkillGap analyzes a resume against a job description and returns a fit score, verified and missing skills, and a short, actionable study roadmap.

## Demo / What it does
- Upload a resume (PDF) or paste resume text.
- Paste a job description to analyze against.
- The server extracts text (PDFs via `pdf-parse`), calls an LLM to evaluate match, and returns a JSON analysis.
- The UI shows a circular fit score (color-coded), verified skills, missing requirements, and a 1–4 week roadmap with resource links.

## Tech stack
- Framework: Next.js (App Router)
- Language: TypeScript
- UI: React + Tailwind CSS
- PDF parsing: `pdf-parse`
- LLM providers: Gemini primary, Groq fallback (configured via env vars)
- Tooling: ESLint, Next build/dev scripts

Key versions are listed in [package.json](package.json).

## Architecture & data flow
1. Client sends resume text/file + job description to `/api/analyze`.
2. Server extracts text (if PDF) and builds a prompt for the LLM.
3. LLM returns validated JSON: `{ fitScore, verifiedSkills, requiredSkills, missingRequirements, roadmap }`.
4. Client saves the result in `sessionStorage` and renders the Analysis page.

Core files:
- API and LLM logic: [app/api/analyze/route.ts](app/api/analyze/route.ts)
- Analysis UI: [app/analysis/page.tsx](app/analysis/page.tsx)
- Home / upload UI: [app/screens/home/page.tsx](app/screens/home/page.tsx)
- Layout: [app/layout.tsx](app/layout.tsx)
- Navbar: [app/screens/components/Navbar.tsx](app/screens/components/Navbar.tsx)

## Setup (local)
1. Install dependencies:

```bash
npm install
```

2. Add environment variables in `.env.local` (example):

```
GEMINI_API_KEY=your_gemini_key_here
GROQ_API_KEY=your_groq_key_here
```

3. Run the dev server:

```bash
npm run dev
```

Open http://localhost:3000.

## Production / Deploy
- Recommended: Vercel (supports Next.js App Router by default).
- Ensure `GEMINI_API_KEY` and/or `GROQ_API_KEY` are set in the deployment environment.

## Security & operational notes
- Keep LLM API keys server-side; never expose them to the client.
- Validate and limit upload sizes; consider virus scanning in production.
- LLM calls may incur cost and rate limits; consider caching and rate-limiting.

## Presentation notes
- Screens to show: Home (input), Analysis (fit score ring, skills, roadmap).
- Emphasize user flow and how the roadmap is derived from missing requirements.
- Show key files (use the links above) during a live walkthrough.

## Limitations & future work
- Add authentication and persistent user storage.
- Improve LLM prompt robustness and schema validation.
- Add caching, batching, and cost controls for LLM usage.
- Expand roadmap personalization and add progress tracking.

---
If you want, I can also generate a short slide deck (bullet slides) or speaker notes based on this README.
