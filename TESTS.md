# Tests

34 automated tests, written with Vitest. They run in CI on every push (see `.github/workflows/ci.yml`).

How to run them:

```bash
npm test
```

### `src/lib/engine/engine.test.ts`

Covers: cost engine: baseline and levers; cost engine: levers are not double-counted; cost engine: recommendations; price data integrity.

- computes the current monthly cost from list prices
- applies batch pricing only to the batchable share
- prices caching with the provider's real read and write rates
- does not stack caching on batch for providers that say it does not stack
- applies scheduled price changes by date (Gemini 3.8 Flash doubles on 2027-01-01)
- lever savings plus optimised cost equal the baseline exactly
- prices caching on the recommended model, not the one being replaced
- applies the committed discount to spend left after the other levers
- never moves a must-stay-frontier line off the frontier set or routes it
- downgrades a cheapest-that-works classification job to a model that meets the tier
- reports honestly low savings for an already efficient setup
- flags a large saving as a Meterline lead
- returns at most three model options per line
- every model has an official source URL and a check date

### `src/lib/intake.test.ts`

Covers: plain-English intake pipeline.

- keeps what the user stated and fills the rest with defaults marked as estimates
- uses the provider's mid-tier model when only the provider is named, and says so
- replaces invalid optional values with defaults instead of failing
- drops a line that has no usable request count
- shows a clear message when the model finds no workload in the text
- falls back with a clear message when the model returns unusable output
- falls back when the model call fails or times out
- does not call the model once the daily cap is reached
- rejects empty and over-long input without calling the model

### `src/lib/limits.test.ts`

Covers: rate limiting; daily spend cap.

- allows requests up to the limit and blocks the next one
- tracks each IP separately and resets in the next window
- refuses a call that would pass the cap and gives the reservation back
- replaces the reservation with the real cost
- clamps the configured cap to the five dollar ceiling

### `src/lib/schemas/workload.test.ts`

Covers: intake output validation (strict); intake output validation (model reply structure).

- accepts well-formed output, including JSON wrapped in code fences
- rejects an unknown model id and out-of-range shares
- rejects negative or zero token counts and an empty lines array
- returns an error instead of throwing on invalid JSON
- accepts a reply with missing optional fields and null values
- rejects a reply that is not JSON or does not have a lines array

This file is generated from the test files by `scripts/gen-tests-md.mjs`.
