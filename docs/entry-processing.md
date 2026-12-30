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

The LLM turns the notes into the entries to add, filtering noise. The server validates them, encrypts them and writes them to the database. The MCP client gets back a short summary, which names anything useful that is missing, such as scale.

For now there is no LLM: the notes are stored as they came, as the action of one entry. The planning step (`features/entries/server/plan-push.ts`) takes only the notes, so it can be evaluated without a database or a key, and the LLM replaces only it.

Related work is not linked at rest (see `database.md`). A smart, multi-step pull over the raw entries connects it for the goal at hand.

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
- Prompts, evaluation, and provider wiring.
