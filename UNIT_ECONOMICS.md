# Unit economics

All numbers below are assumptions that I chose and can defend, not measured results. The tool is too new to have real data.

## What a converted customer is worth

- **Contract size.** A typical converting team spends about $5,000 a month on LLM APIs and commits it through Meterline, so the contract is **$60,000 a year** in Meterline revenue.
- **Margin.** Meterline resells capacity and keeps about **10% gross margin**, so one customer brings **$6,000 a year** in gross profit.
- **Life.** I assume 24 months, so a customer is worth about **$12,000** in lifetime gross profit.
- **Cost to serve.** TokenTrim itself costs almost nothing. It runs on free tiers, and the intake costs about $0.0003 per description.

## The funnel I assume, per 1,000 visitors

| Step | Rate | Count |
|---|---|---|
| Visitors | | 1,000 |
| Complete a report | 40% | 400 |
| Save by email | 20% of reports | 80 |
| High savings (over $1,000 a month) | 15% of emails | 12 |
| Book a call | 35% of high savings | 4.2 |
| Become a paying customer | 25% of calls | 1.05 |

So about **1 paying customer per 950 visitors**.

## Acquisition cost per channel

There is no paid budget, so the cost is my time, valued at $30 an hour.

| Channel | Hours | Cost | Visitors | Customers | CAC |
|---|---|---|---|---|---|
| Show HN | 6 | $180 | 1,500 | 1.58 | $114 |
| Reddit communities | 8 | $240 | 800 | 0.84 | $286 |
| X thread and direct messages | 10 | $300 | 600 | 0.63 | $476 |
| LinkedIn and advisors | 10 | $300 | 400 | 0.42 | $714 |

The Meterline gateway channel has almost no marginal cost, because the data already exists.

## Conversion rates needed to be profitable

A healthy rule is a CAC below one third of lifetime value, so **below $4,000**. If I paid $2 per visit, 1,000 visitors would cost $2,000 and I would need at least 0.5 customers from them. That is a report-to-customer rate of **0.125%**. For example, **1% of reports becoming a booked call** and **12.5% of calls becoming customers**. My assumed funnel gives 1.05% and 25%, about twice the break-even.

## What would have to be true for $1M ARR in 18 months

$1M ARR at $60,000 a contract is about **17 customers**. At 1 customer per 950 visitors that needs roughly **16,000 visitors over 18 months**, or about 900 a month, which is realistic. The harder conditions are these:

- At least 15% of saved emails really have savings above $1,000 a month, which depends on reaching teams with large bills.
- At least a quarter of calls close within about 60 days.
- Meterline can really offer a discount of 20% or more and still keep around 10% margin.
- Customers stay for at least a year.

If ARR meant gross profit instead of revenue, the target would be about 167 customers and 160,000 visitors, which would need paid channels and the gateway channel.
