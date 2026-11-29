# Latest Gemini price at $1

Checked 2026-11-28 against the Gemini Developer API pricing page. That page says it was last updated 2026-10-30 UTC.

The newest model on the page is `gemini-4-argon`. Its default paid price is not $1. The $1 rate is the discounted input price, and it ends 2026-11-30.

## Answer

`gemini-4-argon` Standard paid input is **$2.00 per 1M tokens through 2026-11-30**, then **$4.00 starting 2026-12-01**. Output is **$10.00**, then **$20.00**. Source: [Gemini Developer API pricing](https://ai.google.dev/gemini-api/docs/pricing), `gemini-4-argon` section, first price table under the Standard / Batch / Flex labels.

The same section’s next two tables are half of that introductory Standard rate:

| | Through 2026-11-30 | From 2026-12-01 |
| --- | --- | --- |
| Input | $1.00 / 1M tokens | $2.00 / 1M tokens |
| Output, including thinking | $5.00 / 1M tokens | $10.00 / 1M tokens |
| Context cache | $0.05 / 1M tokens | $0.10 / 1M tokens |

The Paid plan on that page says the Batch API is a 50% cost reduction. $1 is half of the $2 introductory Standard input, so those two tables are the discounted tiers (the page prints the names Batch and Flex immediately before the tables). The extract does not repeat the tier name on each table, so the Batch-versus-Flex split of those two identical $1 tables is an inference from order and from the 50% Batch rule, not a label printed inside the cells.

A later Argon table on the same page is a flat **$1.00 input / $5.00 output** with no end date in the cell, cache $0.05, and “Used to improve our products: Yes”. The footnote on that table is “Discounts and model availability are subject to change.” The page does not name that table. Elsewhere it describes an invite-only Contributor Tier whose speed matches Standard and whose calls are used to improve Google’s products.

Argon is not on the free tier. The page says every token is billed, including thinking tokens.

## What is not $1

Standard `gemini-4-argon` is $2 / $10 until 2026-11-30, then $4 / $20. A fourth Argon table is $3.60 / $18 until that date, then $7.20 / $36. The extract does not name that table.

`gemini-4-hydrogen` and `gemini-4-carbon` do not appear on this pricing page.

## Other current $1 rates on the same page

These are older or narrower than Argon. All figures are paid tier, per 1M tokens, from the same pricing page.

| Model id | $1 rate | Not $1 |
| --- | --- | --- |
| `gemini-3.1-pro-preview` | Input $1.00 when the prompt is 200k tokens or less, on the two tables after the Standard table. Output on those tables is $6.00. | Standard input is $2.00 / $12.00 output for prompts at or under 200k. Over 200k, the discounted input is $2.00. |
| `gemini-3-pro-image` | Text input $1.00 on the tables after Standard. The page says text input and output is priced the same as Gemini 3.1 Pro. | Standard text input is $2.00. Image output is priced separately. |
| `gemini-robotics-er-2-preview` | Standard input $1.00 for text, image, video, and audio through 2026-12-31. Output $5.00 through that date. | Input becomes $2.00 and output $10.00 on 2027-01-01. |
| `gemini-robotics-er-2-streaming-preview` | Standard input $1.00 through 2026-12-31. | Input becomes $2.00 on 2027-01-01. |
| `gemini-3-flash-preview` | Audio input $1.00. | Text, image, and video input are $0.50. Output is $3.00. |
| `gemini-2.5-flash` | Audio input $1.00. | Text, image, and video input are $0.30. Output is $2.50. The page says this id is deprecated and, effective 2026-12-01, requests route to `gemini-3.5-flash-lite` and are billed at that model’s rates. |
| `gemini-2.5-pro` preview TTS | Text input $1.00 on the first TTS table. | Audio output on that table is $20.00. |

Cache storage of **$1.00 per 1M tokens per hour** shows up on several Flash models, including `gemini-3.8-flash` and `gemini-3.6-flash` starting 2027-01-01, and on `gemini-3-flash-preview` and `gemini-2.5-flash` now. That is storage, not generation.

The agents section says the Antigravity Agent is charged at standard Gemini list rates for input, output, and intermediate reasoning tokens. Environment compute is not billed during the preview. There is no separate $1 Antigravity price.

## Sources

- [Gemini Developer API pricing](https://ai.google.dev/gemini-api/docs/pricing). Fetched 2026-11-28. Page footer: last updated 2026-10-30 UTC.
- Same URL as served by [Google AI Studio pricing](https://aistudio.google.com/docs/pricing). The Studio copy repeats the Argon-era Flash prices and the `gemini-2.5-flash` deprecation note. It does not add Hydrogen or Carbon.
