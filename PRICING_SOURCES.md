# Pricing Sources

All prices are USD per 1M tokens from each provider's official pricing page. This file is generated from `src/data/models.json` by `scripts/gen-pricing-sources.mjs`.

## Anthropic
- Claude Fable 5.2: input $8 / output $40 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-17
  - Prompt caching: read $0.2, write 1.25x input per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-17
  - Batch: 50% off — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-17
  - Note: Same price as Claude Mythos 5.2, which is not publicly available.
- Claude Opus 5.5: input $4 / output $20 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-17
  - Prompt caching: read $0.2, write 1.25x input per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-17
  - Batch: 50% off — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-17
  - Note: Listed as an extra, cheaper top-tier option.
- Claude Sonnet 5.5: input $2 / output $10 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-17
  - Prompt caching: read $0.1, write 1.25x input per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-17
  - Batch: 50% off — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-17
- Claude Haiku 5.5: input $0.1 / output $0.5 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-17
  - Prompt caching: read $0.01, write 1.25x input per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-17
  - Batch: 50% off — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-17
  - Note: Rates apply to prompts up to 100,000 tokens; above that input is $0.50 and output is $2.50.

## OpenAI
- GPT-6.3 Astra: input $8 / output $40 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-17
  - Prompt caching: read $0.4, write 1.25x input per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-17
  - Batch: 50% off — https://developers.openai.com/api/docs/pricing — checked 2026-12-17
  - Note: Short-context rates (up to 272,000 input tokens).
- GPT-6.2 Sol: input $2 / output $10 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-17
  - Prompt caching: read $0.1, write 1.25x input per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-17
  - Batch: 50% off — https://developers.openai.com/api/docs/pricing — checked 2026-12-17
  - Note: Short-context rates.
- GPT-6.1 Terra: input $1 / output $5 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-17
  - Prompt caching: read $0.05, write 1.25x input per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-17
  - Batch: 50% off — https://developers.openai.com/api/docs/pricing — checked 2026-12-17
  - Note: Extra option between Sol and Luna. Short-context rates.
- GPT-6 Luna: input $0.1 / output $0.5 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-17
  - Prompt caching: read $0.01, write 1.25x input per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-17
  - Batch: 50% off — https://developers.openai.com/api/docs/pricing — checked 2026-12-17
  - Note: Short-context rates.

## Google (Gemini)
- Gemini 4 Carbon: input $4 / output $20 per 1M tokens — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-17
  - Prompt caching: read $0.2 per 1M tokens — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-17
  - Batch: 50% off — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-17
  - Note: Implicit caching only. From 2027-01-12 cache writes on Gemini 4 models cost 1.25x input. Docs do not say whether caching stacks with batch; treated as not stacking (conservative).
- Gemini 3.8 Flash: input $0.75 / output $3.75 per 1M tokens — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-17
  - Prompt caching: read $0.075 per 1M tokens — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-17
  - Batch: 50% off — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-17
  - Note: Promotional price through 2026-12-31; doubles from 2027-01-01. Docs do not say whether caching stacks with batch; treated as not stacking (conservative).
- Gemini 3.5 Flash-Lite: input $0.3 / output $2.5 per 1M tokens — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-17
  - Prompt caching: read $0.03 per 1M tokens — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-17
  - Batch: 50% off — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-17
  - Note: Docs do not say whether caching stacks with batch; treated as not stacking (conservative).
- Gemini 4 Neon: input $3 / output $15 per 1M tokens — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-17
  - Prompt caching: read $0.15 per 1M tokens — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-17
  - Batch: 50% off — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-17
  - Note: Implicit caching only. From 2027-01-12 cache writes on Gemini 4 models cost 1.25x input. Docs do not say whether caching stacks with batch; treated as not stacking (conservative).
- Gemini Helium: input $1.5 / output $7.5 per 1M tokens — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-17
  - Prompt caching: read $0.075 per 1M tokens — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-17
  - Batch: 50% off — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-17
  - Note: Implicit caching only. From 2027-01-12 cache writes on Gemini 4 models cost 1.25x input. Docs do not say whether caching stacks with batch; treated as not stacking (conservative).

## Mistral
- Mistral Large 4: input $0.7 / output $2.1 per 1M tokens — https://docs.mistral.ai/inference/pricing — checked 2026-12-17
  - Prompt caching: read $0.07 per 1M tokens — https://docs.mistral.ai/inference/pricing — checked 2026-12-17
  - Batch: 50% off — https://docs.mistral.ai/inference/pricing — checked 2026-12-17
- Mistral 5 Flash: input $0.21 / output $0.6 per 1M tokens — https://docs.mistral.ai/inference/pricing — checked 2026-12-17
  - Prompt caching: read $0.025 per 1M tokens — https://docs.mistral.ai/inference/pricing — checked 2026-12-17
  - Batch: 50% off — https://docs.mistral.ai/inference/pricing — checked 2026-12-17
- Mistral 5 Nano: input $0.105 / output $0.3 per 1M tokens — https://docs.mistral.ai/inference/pricing — checked 2026-12-17
  - Prompt caching: read $0.0125 per 1M tokens — https://docs.mistral.ai/inference/pricing — checked 2026-12-17
  - Batch: 50% off — https://docs.mistral.ai/inference/pricing — checked 2026-12-17

## DeepSeek
- DeepSeek V4 Pro: input $1.32 / output $3.96 per 1M tokens — https://api-docs.deepseek.com/quick_start/pricing — checked 2026-12-17
  - Prompt caching: read $0.044 per 1M tokens — https://api-docs.deepseek.com/quick_start/pricing — checked 2026-12-17
  - Note: Peak-hour rates, used as the conservative default. Off-peak rates are half.
- DeepSeek V4.1 Flash: input $0.3 / output $1.2 per 1M tokens — https://api-docs.deepseek.com/quick_start/pricing — checked 2026-12-17
  - Prompt caching: read $0.006 per 1M tokens — https://api-docs.deepseek.com/quick_start/pricing — checked 2026-12-17
  - Note: DeepSeek currently lists only two models, so Flash is both its mid and smallest option. Peak-hour rates; off-peak is half. No batch API listed.

## Groq (open-weight models)
- GPT-OSS 120B (Groq): input $0.33 / output $0.71 per 1M tokens — https://console.groq.com/docs/models — checked 2026-12-17
  - Prompt caching: read $0.165 per 1M tokens — https://console.groq.com/docs/models — checked 2026-12-17
  - Batch: 50% off — https://console.groq.com/docs/models — checked 2026-12-17
  - Note: Open-weight model hosted on Groq. Cached input is 50% off; the caching discount does not stack with the batch discount.
- Qwen3.8 27B (Groq, preview): input $0.8 / output $4 per 1M tokens — https://console.groq.com/docs/models — checked 2026-12-17
  - Note: Preview model. Groq's Llama models show Contact Sales with no public price, so they are excluded.
- GPT-OSS 20B (Groq): input $0.17 / output $0.36 per 1M tokens — https://console.groq.com/docs/models — checked 2026-12-17
  - Prompt caching: read $0.085 per 1M tokens — https://console.groq.com/docs/models — checked 2026-12-17
  - Batch: 50% off — https://console.groq.com/docs/models — checked 2026-12-17
