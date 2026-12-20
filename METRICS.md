# Metrics

## North Star metric

**Qualified reports per week:** completed reports with savings above $1,000 a month that were saved by email or shared.

Most people will use TokenTrim a few times a year, so daily activity is meaningless. Revenue arrives only when a team with a large, inefficient workload raises its hand. This metric counts exactly those moments, and it falls if the traffic is wrong, if the form is broken or if the savings are not believable.

## Three input metrics

1. **Report completion rate:** visitors who press "Calculate my savings" and see a result. It measures the form and the plain-English intake.
2. **Capture rate:** completed reports that end in an email or a created share link. It measures trust in the numbers.
3. **Share-driven visits per report:** visits to shared report pages from a link someone else created. It measures the growth loop, and a value above 0.3 would mean the tool grows on its own.

## What to instrument first

Count these events without storing any prompt text or personal data:

- page view, intake used, intake fallback with its reason, calculate pressed, report created, link copied, lead submitted, call requested
- views of a shared report page, split by whether the viewer came from a shared link

The reports and leads tables already give creation and lead counts. The missing piece is a small events table or a privacy-friendly analytics script for views and the intake fallback rate. The fallback rate matters because it shows whether the AI feature works in real use.

## What number would make me change direction

- **Completion rate under 25% after 500 visitors:** the form or the intake is the problem. I would simplify the form before any promotion.
- **High-savings reports under 5% of saved emails:** the audience is too small-spending. I would move distribution from general communities to teams with large bills, such as advisors and the gateway channel.
- **Share-driven visits under 0.1 per report after 200 reports:** the growth loop is not working. I would stop relying on sharing and invest in one outbound channel.
