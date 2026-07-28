# AGENTS.md

## Stack
- Backend: Django + Django REST Framework
- Database: PostgreSQL
- Async jobs: Celery + Redis
- Storage: AWS S3 (signed URLs, never public buckets)
- Frontend: Next.js + React + TypeScript + Tailwind CSS + Zustand + Framer Motion
- Auth: JWT

## Hard constraints
- Do NOT call any paid LLM API (OpenAI, Gemini, Anthropic, etc.) anywhere in this codebase for V1.
  All image/color/tagging logic must use local libraries only: `rembg` for background removal,
  `colorthief` for color extraction, Python stdlib `colorsys` for color-matching math.
- All image-processing (background removal, tagging) must run as an async Celery task,
  never inline in the request/response cycle.
- Follow REST conventions matching the endpoints listed in the attached PRD's Section 10.
- Write unit tests for any rules-engine logic (outfit matching, color scoring).

## Code style
- Python: type hints, black-formatted
- TypeScript: strict mode, no `any`