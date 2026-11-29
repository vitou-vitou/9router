# Cheapest model close to Grok 4.7

Researched 2026-11-28. Primary sources only. A score belongs to the harness and index version named in the row. The September 2026 Grok 4.7 write-up uses an older Coding Agent Index and is not comparable to the v2.1 numbers below.

## Answer

Stay on **Grok 4.7** when Cursor’s included pool runs out. It is the same model, and extra use is already priced at the xAI API rate: **$2.00 input, $0.50 cached input, $6.00 output per 1M tokens** on the short-context tier. Add prepaid credit on The X Subscription, or turn on on-demand usage on a legacy plan. Nothing else is closer, because nothing else is this model inside Cursor’s agent.

Buy **`gpt-6.2-sol`** when the goal is a lower bill for coding that still clears Grok 4.7 on the current independent index. OpenAI’s list price is **$2.00 input, $0.10 cached input, $10.00 output** per 1M tokens. That output rate is higher than Grok’s. The measured task cost is lower because the model uses fewer tokens. On Artificial Analysis Coding Agent Index v2.1, Codex with GPT-6.2 Sol at **medium** scores **45** at **$0.57 per task**. Grok Build with Grok 4.7 at **xhigh** scores **42** at **$15.35 per task**. Sol at **high** scores **47** at **$0.76**. Sol at **low** scores **37**, which is under Grok, so low is the wrong setting for this goal.

`gpt-6.2-sol` is not on Cursor’s published model list (that list stops at the GPT-5.6 family). The buy is an OpenAI API key, used from Codex or from 9router’s OpenAI provider (`open-sse/providers/registry/openai.js`). Inside Cursor, Plus cannot select a third-party model or a personal API key. Premium and above can, and those requests bill from prepaid credit at list price starting with the first request. They do not draw the included Grok pool.

## What Grok 4.7 costs and what Cursor does at the limit

xAI serves `grok-4.7` (alias `grok-4.7-latest`) with a 500k context window. Short context is under 200k prompt tokens. At 200k and above, the higher rates apply to every token in that request. Batch is 20% off. The US regional endpoint is 1.1× the global rates. Grok 4.7 Fast is the same model at 2× (1.5× on long context). Fast is sold only inside Cursor and Grok Build. It is not on the public xAI API.

| Tier | Input | Cached input | Output | Source |
| --- | --- | --- | --- | --- |
| xAI, prompt under 200k | $2.00 | $0.50 | $6.00 | [xAI pricing](https://docs.x.ai/developers/pricing), [Grok 4.7](https://docs.x.ai/developers/models/grok-4.7) |
| xAI, prompt at or above 200k | $4.00 | $1.00 | $12.00 | Same pricing page |
| Cursor overage, standard | $2.00 | $0.50 | $6.00 | [Cursor models and pricing](https://cursor.com/docs/models-and-pricing) |
| Cursor, input over 256k, up to 500k | $4.00 | $1.00 | $12.00 | Same page. Cursor’s long-context cutoff is 256k. xAI’s is 200k |
| Cursor Fast | $4.00 | $1.00 | $12.00 | Same page. Fast plus long context is $6.00 / $1.50 / $18.00 |

Cursor’s included weekly pool covers Grok 4.7, Grok 4.6, Grok 4.5, and Composer 2.5, shared with the Grok apps. Third-party models are not in that pool. When the pool is empty, The X Subscription keeps going from prepaid credit at the rates above. A legacy plan keeps going only if on-demand usage is on. Unused included usage does not roll over. Credit lasts until it is spent or until 365 days after purchase.

Plus ($8/mo, or $80/yr) is Grok and Composer only, at fixed settings: Fast off, effort medium, Grok 4.7 at a 256k window. Plus cannot use third-party models or your own API key. Premium ($30/mo) and above can, paid from prepaid credit at API list price. On an individual plan, requests made with your own API key are billed by that provider and do not draw included usage or prepaid credit. Teams and Enterprise still add a Cursor Token Rate of $0.25 per 1M tokens on eligible third-party and bring-your-own-key traffic. Models whose cache-read price is under $0.10 per 1M tokens on every tier are exempt. `gpt-6.2-sol` cache reads are $0.10, so they are not under that line.

Sources: [Cursor models and pricing](https://cursor.com/docs/models-and-pricing), [Usage and limits](https://cursor.com/help/models-and-usage/usage-limits), [xAI release notes, 21 September 2026](https://docs.x.ai/developers/release-notes).

## Quality proximity

Two Artificial Analysis indexes, both fetched 2026-11-28. Higher is better. These are independent measurements. They are not xAI’s claims.

Coding Agent Index v2.1 is three equally weighted benchmarks: FrontierCode-AA 2.0 (132 tasks), Terminal-Bench 4.1 (66), and SWE-Atlas-QnA-AA (124). Each task is the mean of three attempts. Cost is pay-per-token API cost, including cache pricing, not a subscription. The Grok row is Grok Build. The GPT rows are Codex. A score is the pair, not the bare model inside Cursor.

| Setup | Effort | Index | Repo | Terminal | Q&A | Cost / task | Tokens / task |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Codex, GPT-6.1 Sol | max | 52 | 42 | 54 | 60 | $1.51 | 4.33M |
| Codex, GPT-6.2 Sol | xhigh | 50 | 40 | 58 | 51 | $0.90 | 3.26M |
| Codex, GPT-6.2 Sol | max | 49 | 42 | 58 | 46 | $1.22 | 4.25M |
| Codex, GPT-6.2 Sol | high | 47 | 38 | 54 | 51 | $0.76 | 2.96M |
| Codex, GPT-6.2 Sol | medium | 45 | 36 | 49 | 50 | $0.57 | 2.28M |
| Grok Build, Grok 4.7 | xhigh | 42 | 30 | 32 | 63 | $15.35 | 17.1M |
| Codex, GPT-6.2 Sol | low | 37 | 28 | 41 | 42 | $0.33 | 1.31M |
| Grok Build, GLM-5.3-Flash | max | 35 | 17 | 33 | 56 | $0.59 | 16.5M |
| Codex, GLM-5.3-Flash | max | 28 | 15 | 22 | 47 | $0.59 | 18M |

Grok 4.7’s advantage on this index is repository Q&A (63 versus 50 for Sol medium). It is behind on repo changes and terminal tasks. GLM-5.3-Flash is cheaper and scores below Grok on both harnesses. Full GLM-5.3 was not in this table.

Source: [Codex vs Grok Build](https://artificialanalysis.ai/agents/coding-agents/comparisons/codex-vs-grok-build), index described on [Coding agents](https://artificialanalysis.ai/agents/coding-agents).

Intelligence Index v5.0.2 uses one harness across models. It is a different test from the coding-agent index. Cost here is the weighted cost of an Intelligence Index task.

| Model | Effort | Index | Engineering | Terminal-Bench 4.1 | FrontierCode-AA 2.0 | AA-Briefcase Elo | Cost / task |
| --- | --- | --- | --- | --- | --- | --- | --- |
| GPT-6.2 Sol | high | 55 | 59 | 58.1% | 40.2% | 1541 | $0.56 |
| GPT-6.2 Sol | medium | 52 | 56 | 53.5% | 41.4% | 1494 | $0.41 |
| GPT-6.2 Sol | low | 41 | 44 | 37.9% | 31.4% | 1229 | $0.18 |
| Grok 4.7 | xhigh | 35 | 42 | 24.2% | 28.9% | 1634 | $7.77 |
| Grok 4.7 | high | 35 | 42 | 24.7% | 27.5% | 1629 | $6.18 |

Grok 4.7 xhigh still leads GPT-6.2 Sol high on AA-Briefcase (1634 versus 1541). That is long-horizon knowledge work, not the coding-agent index. Sol leads on the engineering, terminal, and FrontierCode rows in this table.

Source: [GPT-6.2 Sol vs Grok 4.7](https://artificialanalysis.ai/models/comparisons/gpt-6-2-sol-vs-grok-4-7).

The 21 September 2026 article scored Grok 4.7 xhigh at 46 on an older Intelligence Index and 56 on an older Coding Agent Index (DeepSWE v1.1, Terminal-Bench 4.0, SWE-Atlas-QnA), 4th behind Claude Fable 5.1, GPT-6 Astra, and Claude Opus 5, in each model’s own harness. Those numbers are a different test. Do not subtract them from the v2.1 scores. Source: [Benchmarking Grok 4.7](https://artificialanalysis.ai/articles/benchmarking-grok-4-7).

Holes: no v2.1 row here for Claude Sonnet 5.5, Claude Opus 5.5, Gemini 4 Carbon, DeepSeek V4 Pro, Qwen3.8 Max, full GLM-5.3, or Composer 2.5. Those models are not ranked against Grok in this note.

## Price table

List price, standard short context, USD per 1M tokens. The mix columns are the cost of 1M tokens total, uncached. 1:1 is half input and half output. 5:1 is five parts input and one part output. Cache, batch, and long context are extra, not folded in.

| Model id | Vendor | Input | Output | 1:1 mix | 5:1 mix | Notes | Source |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `grok-4.7` | xAI / Cursor overage | $2.00 | $6.00 | $4.00 | $2.67 | Cached input $0.50. Long context $4 / $12. Batch 20% off on the xAI API | [xAI pricing](https://docs.x.ai/developers/pricing), [Cursor](https://cursor.com/docs/models-and-pricing) |
| `gpt-6.2-sol` | OpenAI | $2.00 | $10.00 | $6.00 | $3.33 | Cached input $0.10. Cache write $2.50 (30 min). Above 272k input, input and cache double and output is 1.5× for the whole request. Batch is half. Not listed in Cursor’s model table | [GPT-6.2 Sol](https://developers.openai.com/api/docs/models/gpt-6.2-sol), [OpenAI pricing](https://developers.openai.com/api/docs/pricing) |
| `gpt-6.1-sol` | OpenAI | $2.00 | $10.00 | $6.00 | $3.33 | Same short-context list price as 6.2 Sol. Codex max scores 52 at $1.51/task, above 6.2 Sol high, at a higher measured task cost | [OpenAI pricing](https://developers.openai.com/api/docs/pricing), [Codex vs Grok Build](https://artificialanalysis.ai/agents/coding-agents/comparisons/codex-vs-grok-build) |
| `gpt-6.2-astra` | OpenAI | $8.00 | $40.00 | $24.00 | $13.33 | Higher coding-agent score (53 at max, $5.12/task) and a much higher rate card | [OpenAI pricing](https://developers.openai.com/api/docs/pricing) |
| Claude Sonnet 5.5 | Anthropic | $2.00 | $10.00 | $6.00 | $3.33 | Cache read $0.10. Listed in Cursor. No v2.1 score in the pages opened for this note | [Anthropic pricing](https://platform.claude.com/docs/en/about-claude/pricing), [Cursor](https://cursor.com/docs/models-and-pricing) |
| Claude Opus 5.5 | Anthropic | $4.00 | $20.00 | $12.00 | $6.67 | Cache read $0.20. Dearer than Grok on the rate card. No v2.1 score opened here | [Anthropic pricing](https://platform.claude.com/docs/en/about-claude/pricing) |
| Claude Fable 5.2 | Anthropic | $8.00 | $40.00 | $24.00 | $13.33 | Cache read $0.20 | [Anthropic pricing](https://platform.claude.com/docs/en/about-claude/pricing) |
| GLM-5.3 | Z.AI | $1.40 | $4.40 | $2.90 | $1.90 | Cached input $0.26. Listed in Cursor at the same rates. Full model was not in the v2.1 table opened here | [Z.AI pricing](https://docs.z.ai/guides/overview/pricing), [Cursor](https://cursor.com/docs/models-and-pricing) |
| GLM-5.3-Flash | Z.AI | $0.15 | $0.50 | $0.33 | $0.21 | Cheaper, and below Grok on both harnesses above (35 and 28) | [Z.AI pricing](https://docs.z.ai/guides/overview/pricing) |
| `deepseek-v4-pro` | DeepSeek | $1.32 peak / $0.66 off-peak | $3.96 peak / $1.98 off-peak | $2.64 peak | $1.76 peak | Cache hit $0.044 peak / $0.022 off-peak. Peak hours 01:00–04:00 and 06:00–10:00 UTC, Monday–Friday, excluding Chinese public holidays. No v2.1 score opened here | [DeepSeek pricing](https://api-docs.deepseek.com/quick_start/pricing/) |
| Composer 2.5 | Cursor | $0.50 | $2.50 | $1.50 | $0.83 | Same weekly pool as Grok. Overage is this rate. Quality versus Grok 4.7 was not on the pages opened here | [Cursor](https://cursor.com/docs/models-and-pricing) |
| Gemini 4 Carbon | Google, as listed by Cursor | $2.00 | $10.00 | $6.00 | $3.33 | Cursor says introductory pricing through 2026-11-30. From 2026-12-01: $4 input, $0.20 cache read, $20 output. No v2.1 score opened here | [Cursor](https://cursor.com/docs/models-and-pricing) |

`gpt-5.6-sol` is still listed at $4 / $20 on OpenAI’s pricing page, which says that promotional price lasts until 2026-11-30. Cursor’s model table says the promotion runs through 2026-11-21. The post-promotion price is not on the page. It is not the buy in this note.

## What to buy

For overflow inside Cursor, buy **prepaid Grok 4.7 credit**, not a different model. The rate card matches the xAI API, and the IDE behavior stays the same. Skip Fast unless latency is worth 2×. A direct xAI API key does not make Grok cheaper, and it does not include Cursor’s agent.

For the cheap coding substitute, buy **`gpt-6.2-sol` and run it at high, or at medium if you want the lowest setting that still beats Grok 4.7 xhigh on Coding Agent Index v2.1**. High is the better default: index 47 versus 42, about $0.76 per task in Codex versus $15.35 for Grok Build. Medium is the cheaper pass: index 45, about $0.57. The rate card itself is not cheaper. One million uncached tokens at a 1:1 split cost $6 on Sol and $4 on Grok. The saving shows up when the agent finishes in fewer tokens, which is what Artificial Analysis measured in Codex, not what Cursor’s agent is guaranteed to do.

Use it when the weekly pool is gone by calling the OpenAI API. 9router already has an OpenAI provider. On Premium or above, a personal key on an individual plan is billed by OpenAI and does not touch the Grok pool. Plus has to upgrade before that path exists. Teams pay the extra $0.25 per 1M tokens on this model, because its cache-read price is $0.10 rather than under $0.10.

Leave GLM-5.3-Flash, Composer 2.5, and Gemini 4 Carbon out of the “close to Grok 4.7” slot. Flash scored lower. Composer’s overage is the cheapest Cursor-native token rate, and its quality against Grok was not published on the pages opened here. Carbon’s $2 / $10 introductory price ends 2026-12-01.

## Sources

Pages fetched for this note:

- https://docs.x.ai/developers/pricing
- https://docs.x.ai/developers/models/grok-4.7
- https://docs.x.ai/developers/models
- https://docs.x.ai/developers/release-notes
- https://docs.x.ai/developers/grok-4-7
- https://x.ai/api
- https://cursor.com/docs/models-and-pricing
- https://cursor.com/help/models-and-usage/usage-limits
- https://artificialanalysis.ai/articles/benchmarking-grok-4-7
- https://artificialanalysis.ai/agents/coding-agents
- https://artificialanalysis.ai/agents/coding-agents/comparisons/codex-vs-grok-build
- https://artificialanalysis.ai/models/comparisons/gpt-6-2-sol-vs-grok-4-7
- https://developers.openai.com/api/docs/pricing
- https://developers.openai.com/api/docs/models/gpt-6.2-sol
- https://platform.claude.com/docs/en/about-claude/pricing
- https://docs.z.ai/guides/overview/pricing
- https://api-docs.deepseek.com/quick_start/pricing/
