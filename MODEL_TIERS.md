# Model Tiers

TokenTrim places every model in one of three quality tiers (small, mid, flagship) on a single scale that is shared across providers. A separate list marks which flagship models count as frontier-class. This file is generated from `src/data/models.json` and `src/data/tiers.json` by `scripts/gen-model-tiers.mjs`, so it always matches what the engine uses.

## Evidence and method

The main source is the Artificial Analysis Intelligence Index, a public leaderboard that scores models on a mix of reasoning, knowledge and coding evaluations: https://artificialanalysis.ai/leaderboards/models (checked 2026-12-17). Where a model is listed at several reasoning settings, the table shows the highest listed setting.

Tier thresholds on that index: flagship at 55 or higher, mid from 40 to 54, small below 40. 15 of 21 models have a score. The other 6 are not scored on the leaderboard, so they are placed in the small tier, which is the cautious choice, and are marked as judgment.

## Tier placement per model

| Model | Role in provider lineup | Quality tier | Frontier-class | Intelligence Index | Evidence |
|---|---|---|---|---|---|
| Claude Fable 5.2 | flagship | flagship | yes | 62 | Artificial Analysis leaderboard |
| GPT-6.3 Astra | flagship | flagship | yes | 61 | Artificial Analysis leaderboard |
| Gemini 4 Neon | flagship | flagship | yes | 59 | Artificial Analysis leaderboard |
| Claude Opus 5.5 | flagship | flagship | yes | 55 | Artificial Analysis leaderboard |
| Gemini 4 Carbon | flagship | flagship | yes | 55 | Artificial Analysis leaderboard |
| Gemini Helium | mid | flagship | yes | 55 | Artificial Analysis leaderboard |
| GPT-6.2 Sol | mid | mid | no | 54 | Artificial Analysis leaderboard |
| Claude Sonnet 5.5 | mid | mid | no | 52 | Artificial Analysis leaderboard |
| GPT-6.1 Terra | mid | mid | no | 47 | Artificial Analysis leaderboard |
| DeepSeek V4.1 Flash | smallest | small | no | 38 | Artificial Analysis leaderboard |
| Mistral 5 Flash | mid | small | no | 37 | Artificial Analysis leaderboard |
| Claude Haiku 5.5 | smallest | small | no | 34 | Artificial Analysis leaderboard |
| Mistral 5 Nano | smallest | small | no | 33 | Artificial Analysis leaderboard |
| GPT-6 Luna | smallest | small | no | 24 | Artificial Analysis leaderboard |
| Mistral Large 4 | flagship | small | no | 24 | Artificial Analysis leaderboard |
| DeepSeek V4 Pro | flagship | small | no | not scored | Judgment: not scored, placed cautiously (https://api-docs.deepseek.com/quick_start/pricing) |
| Gemini 3.5 Flash-Lite | smallest | small | no | not scored | Judgment: not scored, placed cautiously (https://ai.google.dev/gemini-api/docs/pricing) |
| Gemini 3.8 Flash | mid | small | no | not scored | Judgment: not scored, placed cautiously (https://ai.google.dev/gemini-api/docs/pricing) |
| GPT-OSS 120B (Groq) | flagship | small | no | not scored | Judgment: not scored, placed cautiously (https://console.groq.com/docs/models) |
| GPT-OSS 20B (Groq) | smallest | small | no | not scored | Judgment: not scored, placed cautiously (https://console.groq.com/docs/models) |
| Qwen3.8 27B (Groq, preview) | mid | small | no | not scored | Judgment: not scored, placed cautiously (https://console.groq.com/docs/models) |

## Minimum tier per task type

| Task | Must stay frontier | Good enough is fine | Cheapest that works |
|---|---|---|---|
| Chat | frontier-class only | mid or above | mid or above |
| Classification and extraction | frontier-class only | small or above | small or above |
| Summarisation | frontier-class only | mid or above | small or above |
| Code generation | frontier-class only | mid or above | mid or above |
| RAG and Q&A | frontier-class only | mid or above | small or above |
| Agentic and multi-step | frontier-class only | flagship | mid or above |

Reasons: classification and extraction are short, well-defined outputs, and Anthropic positions its smallest model for exactly this work. Agentic tasks chain many steps, so one weak step breaks the run, which is why "good enough" keeps the flagship tier and "cheapest" never goes below mid. Code generation and chat keep a mid floor because quality gaps are easy for users to notice.

## Where I used judgment

- **Tier thresholds are mine.** GPT-6.2 Sol scores 54, one point below Claude Opus 5.5 at 55, so the line between mid and flagship is a judgment call and not a measured gap.
- **Unscored models:** Gemini 3.8 Flash, Gemini 3.5 Flash-Lite, DeepSeek V4 Pro, GPT-OSS 120B (Groq), Qwen3.8 27B (Groq, preview), GPT-OSS 20B (Groq). They are placed in the small tier and flagged in the engine output, so the report tells the user their tier is a judgment call.
- **Lineup role is not capability.** Mistral Large 4 is Mistral's named flagship but scores 24, below Mistral 5 Flash (37) and Mistral 5 Nano (33), and it costs more than both. It stays in the list so users can select it as their current model, and the engine treats it as small tier, so it is never recommended over a cheaper, better model.
- **Gemini 4 Neon over Carbon.** Google describes Carbon as its most capable model, but the leaderboard scores Neon higher at the same setting, and Neon costs less. Both are frontier-class. Gemini Helium scores 55, equal to Claude Opus 5.5, at a much lower price, so it is also frontier-class.
- **Reasoning setting matters.** Scores change a lot with the setting a model runs at. GPT-6.3 Astra scores 61 at max and 39 at low. TokenTrim assumes the user's current calls run at a comparable setting to the recommended model, and the report says so.
- **Version mismatch.** The leaderboard lists DeepSeek V4.1 Flash 1214, while the price page lists the 1017 snapshot. I assume the same tier for both.
- **Models not in the engine.** Gemini 4 Hydrogen (50), Kimi K3.1 Pro (43) and MiniMax-M4 (43) are on the leaderboard but not in the price table yet.
- **Routing.** Routing sends a share of easy requests to the cheapest small model. The share per task type is an assumption set in `ASSUMPTIONS` in the engine, and it is never used for lines marked "must stay frontier".
