---
description: How pushes, raw pulls, framed pulls, exports and restores are processed on the fly, with no stored embeddings or log dumps, and what is still open
---

# Entry processing

Nothing derived from entry content is stored next to the entries: no embeddings, no vectors, no raw log dumps. Every operation is processed on demand. An entry is stored as an encrypted record.

## Operations

| Operation        | Steps                                  | Server-side LLM |
| ---------------- | -------------------------------------- | --------------- |
| Push             | LLM, encrypt, write                    | yes             |
| Framed pull      | fetch, decrypt, select, LLM, return    | yes             |
| Raw pull         | fetch, decrypt, return                 | no              |
| View (web UI)    | as a raw pull, shown in the browser    | no              |
| Edit (web UI)    | validate, encrypt, replace one entry   | no              |
| Delete (web UI)  | delete one entry                       | no              |
| Export (web UI)  | fetch, decrypt, return as a file       | no              |
| Restore (web UI) | validate, encrypt, replace all entries | no              |

## Shared steps

Pulls and export start the same way:

1. **Fetch** all of the user's encrypted records. Relevance cannot be judged before decryption.
2. **Decrypt** them in memory with the key from the request.
3. **Select** the relevant records with smart search and filtering over the decrypted content. It must be reliable and fast. Only framed pulls need it. Whether it is always on, or skipped when all entries fit the LLM context, is open. Keeping it always on would save tokens.

## Push

Push only adds entries. It never decrypts, changes or deletes stored ones, so earlier entries do not reach the LLM. It only adds up their stored size, to hold the storage limit (see `product.md`). Duplicates and corrections are therefore stored too, and are resolved on pull, where the newer entry wins.

The LLM turns the notes into the entries to add, filtering noise. One without an action is not saved. The server validates them, encrypts them and writes them to the database. The MCP client gets back a title for each entry and what it lacks: a problem, a result or a readable date, as on the Entries page, or scale (no number in it). Those are worked out from the entry, not asked of the model. Titles are not stored.

The planning step (`features/entries/server/push-plan/`) takes only the notes and today's date, which dates a "yesterday", so it can be evaluated without a database or an encryption key. It is one model request today, composed so that further steps, such as a review and a second draft, can be tried against evals. A date is kept only when the model can quote the words of the notes it came from. "This sprint" is recorded as the current ISO week: a sprint is often longer, but a readable week is worth more than the words. If the model fails or answers badly, the push fails and saves nothing: the caller still has the notes. A rate limit does not count against the weekly limit, as nothing was charged.

Related work is not linked at rest (see `database.md`). A smart, multi-step pull over the raw entries connects it for the goal at hand.

## Model requests

All go through `libs/ai/server/` and the Vercel AI Gateway, only to providers that neither train on prompts nor retain data, from one list kept for all models (`providers.ts`). It holds those seen to enforce the reply schema, as a provider's own claim to support it is not always true, and they are tried in its order, which favours speed. The second is there for when the first is down: a slow or unreadable answer fails the request. The gateway routes this way only on bought credit, so without it every request is refused.

- **Model:** `deepseek/deepseek-v4.1-flash` unless the caller asks for another, cheap on purpose until evals (see `evals.md`) choose one. A caller can also set the providers and the reasoning, for evals.
- **Reasoning:** off. With it on, a note near the length limit took over 20 seconds instead of about 4.
- **Timeout:** 5 seconds for the complete answer, as nothing is streamed. A caller that expects more passes its own, as push does for long notes (10 seconds).
- **No retries:** they would spend the timeout waiting, and hide a rate limit behind it.
- **Length:** the notes have their own limit (see `product.md`), which bounds what a model is sent. It is no higher than an entry’s, as longer notes made the model write entries over theirs. The model is asked for 900 characters an entry, as it keeps to a length only roughly. The limit of 1000 is then enforced.
- **Stand-in:** with `AI_STAND_IN`, push saves the notes as one entry without asking a model, so that e2e tests the flow; the output is for evals. Ignored on production.

## Raw pull

Returns the entries as JSON, oldest first, without an LLM. The caller's own agent can frame them as it sees fit. Export is the same operation over all entries, delivered as a backup file (see `product.md`).

## Restore

The server validates the whole file, encrypts each entry and replaces the stored ones in one transaction that holds the user's row, as a key replacement does. It happens whole or not at all, and repeating it after a lost answer changes nothing.

## Framed pull

After selection, the LLM frames the records for the requested output (see `product.md`), and the result is returned. It is not stored.

## Open details

- How selection works (for example, in-memory full-text ranking built per request, a cheap LLM pass, or both), and whether it is always on.
- Whether a raw pull accepts filters (for example, a date range or a text query) or always returns everything.
- Cost and latency of pulls as the number of entries grows, since each fetches and decrypts everything. Measured on a local database with 370-byte entries: about 6 µs an entry to decrypt and parse, and about 150 ms for a raw pull of 10,000. That pull returns over 5 MB, above Vercel's 4.5 MB limit for responses that are not streamed (not yet checked on a deployment), and far more than an agent's context holds.
- The framed pull's prompt, and evaluation.
