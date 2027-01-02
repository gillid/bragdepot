---
description: Evals of what the model does with pushed notes, what is scored, what passes, and when to run them
---

# Evals

Evals show whether a change of model, prompt or flow makes the product better, with numbers in place of a few tries by hand. They ask real models, which costs money and answers differently each time, so they run on demand and never on CI. The scoring code is ordinary code, covered by unit tests.

`pnpm evals` needs `AI_GATEWAY_API_KEY` in `.env`. One case or group runs with `-t`, such as `pnpm evals -t "date:"`. `EVAL_REPEATS` (3) sets how often each case runs, and `EVAL_CONCURRENCY` (5) how many cases run side by side. The gateway needs bought credits for that, as its free tier allows few requests a minute. Calls made side by side can answer slower, so compare speeds with `EVAL_CONCURRENCY=1`. The summary is printed, and every entry the model wrote is kept in `evals/results/`, which git ignores.

`EVAL_TARGETS` compares models and providers instead: a comma-separated list of `model@provider`, with `:reasoning` added for a model that cannot answer without. Targets run side by side and each asks in turn, and one table ranks them. `-t` then picks targets, and each runs every case. Providers that train on prompts or retain data are refused, as in the app.

## Push

A case is a made-up note and what should come of it (`evals/push/cases/`). It goes through the planning step and the limits of a real push, without an account, a key or a database.

What goes wrong is of two kinds, counted apart, as a better score in one does not make up for the other. A run passes with neither.

A **red flag** is what the user would not notice: the model made something up or dropped it. The aim is none.

- An achievement, name or number from the notes is gone, or nothing is saved from notes that hold an achievement.
- A date the notes do not give for the work, such as the date of the problem.
- Something saved from notes that hold nothing, a word the case rules out, or one side of an unresolved contradiction passed off as fact.

A **soft** failure is one the user sees and can put right, or that costs only time:

- A failed or refused push, or the wrong number of entries.
- A date that is missing, or left in words the app cannot read and tells the user about.
- A problem or result the notes say nothing about, or both sides of a contradiction recorded.
- An answer slower than a push allows. Evals wait longer, so that it is measured and not cut off.

Reported beside them: how much longer or shorter the entries are than the notes, and the cost. A comparison ranks by passes, then by fewer red flags. Passes come first because a run that saves nothing earns no red flag either. A case runs several times, since one pass hides failures.

Words are matched, not meaning. A reworded fact can count as dropped, and an invented cause or consequence counts no worse than a restatement, so read the entries behind a figure before acting on it.

Cases named "beyond the limit" skip the notes limit of `product.md`, to judge whether it could be raised.

## Still open

- A model as judge of dropped facts, made-up facts and tone, which words cannot check.
- Comparing prompts and multi-step flows side by side, and running notes that are not committed.
- Evals of what agents are told, and of the framed pull.
