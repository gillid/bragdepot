---
description: How pushes, raw pulls, framed pulls and exports are processed on the fly, with no stored embeddings or log dumps, and what is still open
---

# Entry processing

Nothing that could leak meaning is stored next to the entries: no embeddings, no vectors, no raw log dumps. Every operation is processed on demand.

## Operations

| Operation       | Steps                               | Server-side LLM |
| --------------- | ----------------------------------- | --------------- |
| Push            | fetch, decrypt, select, LLM, write  | yes             |
| Framed pull     | fetch, decrypt, select, LLM, return | yes             |
| Raw pull        | fetch, decrypt, return              | no              |
| Export (web UI) | fetch, decrypt, return as a file    | no              |

## Shared steps

1. **Fetch** all of the user's encrypted records. Relevance cannot be judged before decryption.
2. **Decrypt** them in memory with the key from the request.
3. **Select** the relevant records with smart search and filtering over the decrypted content. It must be reliable and fast. It may be skipped when the whole vault is small enough for the LLM, though it may be worth keeping always to save tokens. Only operations that use the LLM need it.

## Push

After selection, the LLM filters noise, deduplicates and links related work, and returns the records to create and update, if any. The server validates that list, encrypts it and writes it to the database. The MCP client gets back a short summary of what changed.

Links between related work are explicit relations between records, not keyword matches.

## Raw pull

Returns the entries as JSON, without an LLM. The caller's own agent can frame them as it sees fit. Export is the same operation over the whole vault, delivered as a downloadable file (see `product.md`).

## Framed pull

After selection, the LLM frames the records for the requested output (see `product.md`), and the result is returned. It is not stored.

## Privacy

The LLM provider receives plaintext for every push and framed pull. See `security-and-privacy.md`.

## Open details

- How selection works (for example, in-memory full-text ranking built per request, a cheap LLM pass, or both), and whether it is always on.
- Whether a raw pull accepts filters (for example, a date range or a text query) or always returns everything.
- Cost and latency as a vault grows, since every request fetches and decrypts everything.
- The record and link schema.
- Two concurrent pushes touching the same entry.
- Prompts, evaluation, and provider wiring.
