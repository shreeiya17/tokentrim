# TokenTrim

TokenTrim is a free web tool that shows what you spend on LLM APIs and how much you could save. You describe your workload in plain English or fill in a form, and it returns a cost breakdown with cheaper model options, the pricing levers you are missing (caching, batch, routing) and your monthly and annual savings. It is built for engineers and founders whose API bill keeps growing, and it works as a lead-generation tool for Meterline, a fictional company created for this assignment.

**Live demo:** https://tokentrim-five-lime.vercel.app/

**Demo video:** [Watch the walkthrough](https://drive.google.com/file/d/1k0D9Iq6fYGIw_BAGbFxY-as8w1hiLZMe/view?usp=sharing)

## Screenshots

![The calculator with the plain-English box](docs/screenshots/01-calculator.png)

![The results page with savings, lever chart and model options](docs/screenshots/02-results.png)

![A shared report page](docs/screenshots/03-shared-report.png)

![Saving the report by email and the shareable link](docs/screenshots/04-save-report.png)

## What it does

- Describe a workload in your own words. An LLM turns it into form fields and marks every guessed value as estimated. You review everything before any cost is calculated.
- A deterministic cost engine covers 21 models from six providers: OpenAI, Anthropic, Google, Mistral, DeepSeek and open-weight models on Groq.
- Levers are applied in a fixed order so savings are never counted twice: model change or routing, batch, caching on the chosen model, then a committed-capacity discount.
- Every report has a public link with a generated share image. Email and company details are never part of it.
- Savings over $1,000 a month point to Meterline. Savings under $50 are reported honestly, with no invented numbers.

## Quick start

You need Node.js 22 or newer.

```bash
git clone https://github.com/shreeiya17/tokentrim.git
cd tokentrim
npm install
cp .env.example .env.local        # then fill in the values below
node --env-file=.env.local scripts/migrate.mjs   # creates the two tables once
npm run dev                       # http://localhost:3000
```

Run the checks used by CI:

```bash
npm run lint
npm run typecheck
npm test
```

### Environment variables

| Variable | Purpose |
|---|---|
| `DATABASE_URL` | Neon Postgres pooled connection string |
| `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` | Redis for rate limits and the daily spend counter |
| `GROQ_API_KEY` | Key for the plain-English intake |
| `RESEND_API_KEY` | Resend key with sending access only |
| `DAILY_LLM_CAP_USD` | Hard daily spend cap for the LLM key. Default 2, clamped to 5 |
| `RESEND_FROM`, `SITE_URL` | Optional sender address and public site URL |

No secret is in the repository or in the browser bundle. All LLM calls go through server routes.

### Deploy

Import the repository into Vercel with the Next.js preset, add the variables above without quotes, and deploy. Every push to `main` redeploys.

## Decisions

1. **The cost engine is plain TypeScript, and AI only reads the user's words.** A model could have written the recommendations, but the numbers would not be repeatable or testable. The cost is that the engine cannot reason about unusual setups. The gain is 14 tests that prove the maths, including one that proves the levers add up exactly.
2. **The model extracts facts and the code fills the gaps.** My first intake prompt asked the model to flag its own guesses, and it flagged only some. The second version returned incomplete output. The final version lets the model return only what the user said, and code adds documented defaults and marks them as estimates. It costs a little flexibility and removes a whole class of failures.
3. **Quality tiers follow a public benchmark, not provider labels or price.** Mistral Large 4 is Mistral's flagship by name but scores below its cheaper models, so it is treated as small tier and never recommended. Models with no benchmark score are placed cautiously and flagged in the report.
4. **A failed AI call never touches the user's form.** Clearing it would destroy hand-typed entries because of our failure. The cost is that old AI-filled values can stay on screen, so the message says the form was not changed and the estimated tags stay visible.
5. **Prices are a checked data file, not a live feed.** Every price has an official source URL and a check date, so a reviewer can verify it. The cost is that prices can go stale, and the engine already handles one scheduled change (Gemini 3.8 Flash doubles on 2027-01-01).

## Known limits

- Resend's free tier delivers only to the account owner's address until a domain is verified. The lead is saved and the report link is shown even when the email cannot be sent.
- Savings assume the user's current spend uses no caching and no batch.
- Quality tiers come from one public benchmark. Users should test any suggested model on their own prompts.
- Not built: live spot-check, usage CSV import, price-change alerts, embeddable widget.

## Project documents

[ARCHITECTURE](ARCHITECTURE.md), [BUILD_LOG](BUILD_LOG.md), [RETRO](RETRO.md), [TESTS](TESTS.md), [PRICING_SOURCES](PRICING_SOURCES.md), [MODEL_TIERS](MODEL_TIERS.md), [PROMPTS](PROMPTS.md), [GTM](GTM.md), [UNIT_ECONOMICS](UNIT_ECONOMICS.md), [CUSTOMER_CONVERSATIONS](CUSTOMER_CONVERSATIONS.md), [LANDING_COPY](LANDING_COPY.md), [METRICS](METRICS.md).
