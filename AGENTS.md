# Guidance for AI coding agents

This repository is **PaperDoc** (maternal-health fuzzy/NSGA-II research prototype), not a PDF SaaS.

## Before changing deploy / URLs

1. Read `INFO.md` and `LIVE.md`.
2. Never point users at `https://paperdoc.onrender.com` (unrelated demo).
3. Production frontend is `https://paperdoc-mh.onrender.com`.

## Bring-up priority

1. Prefer Docker: `docker compose up -d --build` → http://localhost:5173  
2. Else follow `AGENT_SETUP_PROMPT.md` Prompt B (Node + Python).  
3. For Render repairs use Prompt C in that file.

## Fuzzy Engine dependency chain

Browser → Express `/api/v1/fuzzy/*` → FastAPI ML `/fuzzy/*`

If Fuzzy fails, check ML health, then API health, then `VITE_API_BASE_URL` in the **built** frontend.

## Do not

- Commit `.env` secrets or Mongo Atlas passwords.
- Set static Render service name to bare `paperdoc`.
- Require Mongo for fuzzy inference to work.
