# Architecture

TokenTrim takes a description of an LLM workload, calculates what it costs today, and shows which cheaper models and pricing levers would cut the bill. One rule shapes the design: **an LLM is used only to read the user's words. All cost math and recommendations are deterministic code.**

## System diagram

```mermaid
flowchart TD
  U["Browser"] -->|"plain-English text"| I["POST /api/intake"]
  I --> R[("Upstash Redis: rate limit and daily spend cap")]
  I --> G["Groq: gpt-oss-20b"]
  G --> N["Normalize: add defaults, mark estimates"]
  N --> V["Strict schema check"]
  V -->|"filled form for review"| U
  U -->|"reviewed workload"| E["Cost engine in the browser"]
  E -->|"report on screen"| U
  U -->|"save or share"| P["POST /api/reports"]
  P --> E2["Cost engine again on the server"]
  E2 --> D[("Neon Postgres: reports")]
  U -->|"email and optional details"| L["POST /api/leads"]
  L --> D2[("Neon Postgres: leads")]
  L --> M["Resend: report email"]
  S["Shared link /r/id"] --> D
  S --> O["Share image: next/og"]
```

## Data flow, from words to report

1. **Description.** The visitor types a description, for example "a support bot on GPT-4-class models, 40k chats a month, and a nightly job that tags 200k tickets". The text is limited to 1,000 characters.
2. **Guards.** The intake route checks a per-IP rate limit (10 calls an hour), then reserves the worst-case cost of one call against the daily spend cap. If either check fails, the visitor sees the manual form with a message.
3. **Extraction.** One call to `openai/gpt-oss-20b` on Groq returns JSON. The model reports only what the visitor said, and every field except the request count is optional.
4. **Defaults in code.** `normalizeLine` fills each missing or invalid field with a documented default (typical token counts per task, "good enough" quality, no caching or batch, the provider's mid-tier model when only a provider was named) and records it in `inferredFields`.
5. **Strict validation.** The completed lines are checked against a Zod schema: a known model id, positive integer volumes, valid task and quality, shares between 0 and 1.
6. **Review.** The form is filled in. Inferred values are marked "Estimated, please check". Nothing is calculated until the visitor presses the button.
7. **Calculation.** The cost engine runs in the browser, so results are instant. Levers are applied in a fixed order: model change or routing, then batch, then caching on the chosen model, then the committed discount. The savings of each lever add up exactly to the total, and a test proves it.
8. **Save and share.** Creating a link sends the workload to the server, which recalculates everything and stores models, volumes and savings. A shared report can therefore never show numbers the engine did not produce. The report page at `/r/[id]` renders the stored result and a generated share image for the link preview.
9. **Lead.** Email, company, role and spend band go to a separate table through `/api/leads`. A hidden honeypot field and a rate limit (5 per hour) protect the form. The email is sent with Resend. If sending fails, the lead is still saved and the visitor sees the link.

## Why this stack

- **Next.js with React and TypeScript.** The page, the API routes and the dynamic share image live in one codebase and deploy as one unit. The engine is plain TypeScript, so the same code runs in the browser for instant results and on the server for stored reports. I chose it over a separate React app plus an API server because that would double the deployment work for a six-day build.
- **Tailwind.** Fast to build accessible, responsive layouts without a template or a component kit.
- **Neon Postgres.** A real relational database with a free tier that works over HTTP, so there are no connection pools to manage in serverless functions.
- **Upstash Redis.** HTTP-based, so it works in serverless functions. It holds the rate-limit counters and the daily spend counter.
- **Groq with an open-weight model.** Very low latency and cost, and a free tier that needs no payment card, so a runaway bill is impossible by construction. A hard cap is enforced in code as well.
- **Vercel.** Zero-configuration hosting for Next.js with automatic deploys on every push.

## How LLM cost and latency stay bounded

- **Small input.** At most 1,000 characters per request, checked in the browser and on the server.
- **One small call.** One call per description to a small model, no retries, at most 2,000 output tokens, and a 12 second timeout.
- **Rate limit.** 10 intake calls per hour per IP.
- **Hard daily cap.** Before each call the server reserves the worst case (about $0.0015) in Redis. If the reservation would pass the cap, the model is not called. After the call the reservation is replaced with the real cost from the token counts. The cap is set to $2 and the code clamps any configured value to $5. At the cap, visitors see the manual form and the rest of the site keeps working.
- **Everything else is free of the LLM.** The engine, the report pages and the share image never call a model.

## What I would change to handle 10,000 reports a day

10,000 reports a day is about one request every ten seconds on average, so the current design would hold, but these changes would make it safe:

- **Cache report pages and share images at the CDN.** Reports never change after they are created.
- **Move rate limiting to the edge** with a sliding window and add a bot challenge on the lead form.
- **Send email from a queue** with retries, so a slow provider never delays a response, and verify a sending domain.
- **Cache intake results** by a hash of the normalized text, because many visitors describe similar workloads.
- **Refresh prices automatically.** A scheduled job would compare the official pricing pages with `models.json` and open a change for review.
- **Set the spend cap from traffic.** At 10,000 descriptions a day the cost is roughly a few dollars, so the cap and its alerts must scale with the budget.
- **Add monitoring.** Error rates, fallback rates and cap hits would be tracked, with an alert when the fallback rate rises.
- **Add a second model provider** behind the same interface, so one outage does not turn off the intake.
