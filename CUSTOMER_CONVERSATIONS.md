# Customer conversations

Three real conversations are recorded below, all held in writing on LinkedIn with people who work with LLM APIs. Names are shortened to initials and employers are described in general terms. None of the entries is invented, and where a person did not give a figure the entry says so.

## Conversation 1: U.T.

- **Role:** Solutions architect at a large public database company, who also builds personal AI projects.
- **Company stage:** Large public company. The spend he described is on a personal project.
- **Approximate monthly LLM spend:** Not disclosed. He tops up credits when they run low and gave no figure.
- **How we talked:** Written questions on 2026-12-16, answered the same day.

**Quotes:**

- "I mostly use claude, and add credits whenever I need them."
- "I tried OpenAI and Claude and got better responses from Claude, so I stuck with it."
- "for my personal project since they are not built for scale I don't use these techniques."

**Most surprising thing:** He recommends caching, batch pricing and routing to his customers, but uses none of them himself. For him these levers are advice for other people's scale and not a habit. He also chose his model by comparing answers once and has not revisited it, other than trying new models as they launch.

**What it changed:** His first answer is the common case, a person who says only "Claude" and has no spend figure. I added that case to the plain-English intake. When only a provider is named, the code now picks that provider's mid-tier model and marks the choice as estimated. His top-up habit is why the monthly spend question on the lead form is optional and has a "Not sure" option. And because he judged quality by feel, every recommendation in the report states its tier and its trade-off and tells the reader to test on their own prompts.

## Conversation 2: R.S.

- **Role:** Software engineer in an AI and engineering team at a very large consulting firm.
- **Company stage:** Very large established firm.
- **Approximate monthly LLM spend:** Not known to him. He works on a corporate account and has no view of billing.
- **How we talked:** Written questions on 2026-12-20, answered the same evening. A follow-up asking for one concrete example had not been answered when I wrote this.

**Quotes:**

- "I use models based on the use case"
- "it totally depends on the use cases. No revisit."
- "I use corporate account so no idea on billing"

**Most surprising thing:** An engineer who chooses models for real products has no idea what they cost. The person who picks the model and the person who sees the invoice are different people, so nobody owns the savings. He does not pay the bill himself, so this is the weakest of my conversations.

**What it changed:** He answered per use case, which confirmed that the form must describe several workload lines, each with its own model and task, and not one setup. Since he cannot act on the bill, the report has to travel to whoever can. I added a line above the share-link button that reads "Not the person who pays the bill? Create a link and send it to whoever does." The link needs no login and shows no email or company, so an engineer can forward it safely to a manager or to finance.

## Conversation 3: S.P.

- **Role:** Backend software engineer at an AI startup.
- **Company stage:** Startup.
- **Approximate monthly LLM spend:** Not disclosed. He did not describe his own spend and answered about companies in general.
- **How we talked:** Written questions on 2026-12-20, answered on 2026-12-21.

**Quotes:**

- "companies know their cost before hand"
- "they don't care about the cost"
- "the cost is sorted on a simple Excel sheet and shared across"
- "every team which are using ai from last 3 - 4 years have almost built their own pipeline for these kind of optimizations."

**Most surprising thing:** He questioned the premise of the tool. Teams on a flat subscription already know their cost, teams on managed API services do not care about it, enterprises track it in a spreadsheet, and teams with several years of AI experience have built their own optimisation pipelines. The people who need TokenTrim are a narrower group than I had assumed.

**What it changed:** I narrowed the audience in GTM.md to teams that pay per token and have not built their own optimisation, and added a "not for" paragraph. I also added one sentence above the workload form, "TokenTrim is for pay-per-token API usage. A flat subscription plan already has a fixed cost.", so visitors on a plan do not spend time on a tool that cannot help them.
