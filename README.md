# LinguaRoot — Four-Language Cultural Learning Platform

Offline-first capstone learning application supporting **EXACTLY FOUR** initial languages:

1. **Nihali** (`nll`, **PRIMARY**) — 289 visually verified entries across 10 structured lessons, 8 scholarly grammar guides, and 17 example sentences extracted from *The Nihali Language (Grammar, Texts and Vocabulary)* by K.S. Nagaraja (CIIL Mysore).
2. **Tiwa** (`lax`, Starter) — 153 genuine entries reused verbatim from the uploaded prototype (`linguaroot_minified.json`).
3. **Juang** (`jun`, Starter) — 120 verified entries reused verbatim from the uploaded prototype (`CIIL–NCERT Juang Primer 2024`).
4. **Ahirani** (`ahr`, Starter) — 146 starter entries (26 intact `clear`, 120 transparently flagged `needs_review`) from a forensic 5-batch audit of all **6,982 rows** in `ahirani_dictionary.txt`.

> Santali is intentionally excluded from this initial version. Zero missing data was fabricated.

## Generated Dataset Deliverables

- `datasets/nihali.json` & `datasets/nihali.csv`
- `datasets/tiwa.json` & `datasets/tiwa.csv`
- `datasets/juang.json` & `datasets/juang.csv`
- `datasets/ahirani.json` & `datasets/ahirani.csv`
- `datasets/schema.json` (JSON Schema Draft 2020-12)
- `datasets/languages.registry.json` (dynamic extensible registry)
- `datasets/reports/validation_report.json` & `.md`
- `datasets/reports/review_required.json` & `.csv`
- `datasets/reports/ahirani_full_audit.csv` (all 6,982 audited rows)

App-ready JSON copies live in `public/data/`.

## Important Forensic Data Findings

- **Prototype inspection**: The uploaded prototype arrived as `linguaroot_minified.json` (no `.zip`). It contained zero Nihali and zero Santali records (0 overlap between Nihali and Tiwa).
- **Ahirani dictionary audit**: Systemic legacy-font substitution and UTF-16LE/CJK artifacts were detected across `ahirani_dictionary.txt` (e.g. `रोण`←र, `दोन`←द, `बिलबा`←बि, `चारपाई`←च, `लिक ल`←लि, `ळेल`←ळ, `जेर वान`←जीवन) plus biblical proper nouns. Corrupted entries are explicitly flagged rather than fabricated.

## Run Locally

```bash
npm install
cp .env.example .env.local   # Optional: add GEMINI_API_KEY and Supabase keys
npm run dev                  # Frontend at http://localhost:5173
npm run dev:server           # Express + Gemini TTS proxy at http://localhost:3001
```

## Build, Lint & Test

```bash
npm run datasets:build       # Rebuild & re-validate all JSON/CSV datasets & reports
npm test                     # Validate schema, scope, zero-Santali, loader & quiz engine
npm run lint                 # TypeScript strict check
npm run build                # Production Vite bundle -> dist/
npm run build:server         # Bundle Express backend -> server.js
```

## Supabase Setup (Optional Cloud Auth & Sync)

1. Create a Supabase project and run [`supabase/schema.sql`](supabase/schema.sql).
2. Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` to `.env.local`.
3. Without Supabase keys, LinguaRoot operates seamlessly in Offline-First Local Guest mode with browser persistence and service-worker caching.