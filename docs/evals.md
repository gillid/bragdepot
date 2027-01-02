---
description: Evals of what the model does with pushed notes, what is scored, what passes, and when to run them
---

# Evals

Evals show whether a change of model, prompt or flow makes the product better, with numbers in place of a few tries by hand. They ask real models, which costs money and answers differently each time, so they run on demand and never on CI. The scoring code is ordinary code, covered by unit tests.

`pnpm evals` needs `AI_GATEWAY_API_KEY` in `.env`. One case or group runs with `-t`, such as `pnpm evals -t "date:"`. `EVAL_REPEATS` (3) sets how often each case runs, and `EVAL_CONCURRENCY` (5) how many cases run side by side. The gateway needs bought credits for that, as its free tier allows few requests a minute. Calls made side by side can answer slower, so compare speeds with `EVAL_CONCURRENCY=1`. The summary is printed, and every entry the model wrote is kept in `evals/results/`, which git ignores.

`EVAL_TARGETS` compares models and providers instead: a comma-separated list of `model@provider`, with `:reasoning` added for a model that cannot answer without. Targets run side by side and each asks in turn, and one table ranks them. `-t` then picks targets, and each runs every case. Providers that train on prompts or retain data are refused, as in the app.

## Push

A case is a made-up note and what should come of it (`evals/push/cases/`). It goes through the planning step and the limits of a real push, without an account, a key or a database.

A run passes when all of these hold:

- **Outcome:** saved, nothing saved or refused, as the case says, with the right number of entries.
- **Nothing made up:** each date is the one the notes give, a problem or result the notes say nothing about is left out, and none of the words the case rules out appear. A run also fails when an achievement whose date or fields are to be checked cannot be found among several entries.
- **Time:** the model answers within the time a push allows. Evals wait longer, so that a slow answer is measured and not cut off.

Reported beside it, without failing a run: names and numbers that were lost, how much longer or shorter the entries are than the notes, and the cost. A case runs several times, since one pass hides failures.

Cases named "beyond the limit" skip the notes limit of `product.md`, to judge whether it could be raised.

## Still open

- A model as judge of missed facts, made-up facts and tone, which words cannot check.
- Comparing prompts and multi-step flows side by side, and running notes that are not committed.
- Evals of what agents are told, and of the framed pull.
