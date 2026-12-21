# Go-to-market

## The exact target user

A **backend or platform engineering lead at a seed to Series A startup** (10 to 60 engineers) whose product calls Claude or OpenAI in production, and whose monthly API bill has just passed $2,000. A close second is the **technical founder** at a smaller company who pays the bill by card and has never looked at it line by line.

**Not for:** teams on a flat subscription plan, such as a team plan for a coding assistant, where the cost is already fixed, and large enterprises that buy managed services and track cost in a spreadsheet. One real conversation also told me that teams that have used AI for three or four years have usually built their own optimisation pipelines. TokenTrim is aimed at teams that pay per token and have not built one yet.

## The moment they need this

Finance or the founder asks why the API invoice grew again, or a new model price drops and someone asks whether to switch. The engineer has one afternoon and no benchmark spreadsheet. They search for phrases like "reduce OpenAI API cost", "Claude prompt caching savings", "Claude vs GPT price per million tokens" and "LLM cost calculator".

## Where they spend time

Hacker News (Show HN and the comments on every model launch), r/ClaudeAI, r/OpenAI and r/LocalLLaMA, the AI engineer lists on X, LLM-focused Discord servers such as the LangChain and Anthropic developer communities, and LinkedIn, where solutions architects and consultants post about LLM costs. My first real customer conversation was with a solutions architect, who said he recommends caching, batch and routing to customers but does not use them on his own project because it is not built for scale. That points to a second audience: **advisors who recommend these levers and need something to show clients.**

## First 100 users in 30 days, with no paid budget

- **Week 1.** Run my own workload through TokenTrim and post the report link as a Show HN, with a short honest write-up of how the engine orders the levers. Post the same story in r/ClaudeAI and r/OpenAI, once each, following each community's rules.
- **Week 2.** Publish an X thread with three example reports and their share links. The share page and its preview image are the growth loop: each report is a post that carries the tool inside it.
- **Week 3.** Write one article, "The order matters: how to cut an LLM bill without counting savings twice", with an embedded report. Reply with a report link, one reply per thread, in public threads where engineers complain about API costs.
- **Week 4.** Message 30 people who sent a report link and ask them to share it with one teammate. Send direct messages to 20 consultants and solutions architects with a pre-filled example for their clients.

## One channel only Meterline could use

Meterline runs a routing gateway, so it sees real traffic. It can send a prospect a report **pre-filled from their actual last 30 days of tokens**, with no form to fill in, and offer to switch the savings on. No other tool has that data.

## What good week-1 numbers look like

- 300 visits, 120 completed reports and 25 saved by email.
- 10 shared links that each bring at least one visit.
- 3 reports above $1,000 a month in savings and 1 call request.
- Under 20% of intake attempts ending in the fallback message.

Below 100 completed reports means the distribution is weak. High visits with low completion means the form is the problem.
