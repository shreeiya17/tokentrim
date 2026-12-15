# TokenTrim

TokenTrim is a free web tool that shows teams what they spend on LLM APIs and how much they could save. You describe your workload in plain English or fill in a form, and TokenTrim returns a cost breakdown with cheaper model options, missed pricing levers (caching, batch, routing) and total monthly and annual savings. It is built for engineers and founders whose API bill keeps growing, and it is a lead-generation asset for Meterline.

**Live demo:** https://tokentrim-five-lime.vercel.app/

**Demo video:** coming soon

## Screenshots

Coming soon.

## Quick start

Requires Node.js 22 or newer.

```bash
git clone https://github.com/shreeiya17/tokentrim.git
cd tokentrim
npm install
cp .env.example .env.local
npm run dev
```

Open http://localhost:3000.

Run the checks used by CI:

```bash
npm run lint
npm run typecheck
npm test
```

### Deploy

Import the repository into Vercel (framework preset: Next.js), add the environment variables below, and deploy. Every push to `main` redeploys automatically.

### Environment variables

See `.env.example`. Real values go in `.env.local` locally and in the Vercel project settings in production. Never commit them.

## Decisions

1. **Cost engine is plain TypeScript with no AI.** The LLM is used only to turn a plain-English description into workload fields. All cost math and recommendations are deterministic, so they are testable and explainable.
2. **Disabled Next.js cache components.** Report pages are database-backed, and the extra caching rules add complexity with no benefit here.

More decisions will be added as the build progresses.
