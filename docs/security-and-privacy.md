---
description: How brag content is protected (encryption at rest with a user-held key, not E2EE), the optional key storage opt-ins, what it does and does not defend against, data-flow rules and open details
---

# Security and privacy

## What we call it

**Encryption at rest with a user-held key** (AES-256-GCM, ciphertext stored as binary `bytea`). Not end-to-end encryption: the server receives the key with every request and sees the key and the plaintext in memory while it handles that request. Use these words, not "E2EE", in code, docs and UI.

## How the key works

- The key is generated in the browser on the Connect page, which shows it when it is made and never again. By default the server does not keep it and MCP clients keep it in their own configuration. The browser holds a new key in session storage, unencrypted, from before it is sent until the page shows it as confirmed, so that a lost answer or a reload cannot take the only copy of a key that entries already need. Closing the tab drops it; logging out does not, and a browser that restores a closed tab may bring it back.
- So that it is typed once, the browser also keeps a key the user typed, once the server accepts it for a request, in session storage, unencrypted, and fills it into the key fields. A generated key is not kept this way, and replacing the key drops the old one from the tab that replaces it; another tab keeps it until a request with it is refused. Closing the tab or logging out drops it, with the same restored-tab exception for closing. Another open tab of the same browser reloads on the logout and drops its copy then.
- A password manager may save a typed key and fill it in later: the key field is marked as a password, filed under the account's name. Whether to let it is the user's choice.
- A key is 256 random bits with a `bdk_` prefix, which makes a leaked one recognizable.
- The server stores a SHA-256 hash of the key, which says whether one is set up and whether a request carries the right one, also while there are no entries. A random key of that size cannot be guessed from its hash. Registering a key never replaces one.
- Every request that reads or writes content carries the key in the `BragDepot-Key` header: the web UI, where the user types it to see and change entries, export or restore, and MCP clients. A header from the client configuration keeps the key out of the agent's model context on every call, which a tool argument would not. Setting up with the suggested prompt still puts the key into that context once, which the Connect page says; setting the header by hand avoids it.
- Two optional capabilities, both off by default and each shown with a warning:
  - **Save on this device**, so the web UI can show content without asking for the key again.
  - **Save on the server**, so a lost key can be recovered. This is for users who trust the service. The stored key is itself encrypted with a master key kept as a deployment secret, never in the database.
- Without either option, a lost key means the content cannot be recovered.
- Replacing the key needs the current one and re-encrypts every entry, all or nothing. A user who has lost it can still set a new one, which deletes every entry, after confirming.
- Replacing the key does not protect copies made before it, such as a database backup: the old key still opens those.

## Stored format

An entry's payload is a version byte, a random 96-bit nonce, the ciphertext and the 128-bit GCM tag. The version, user id and entry id are authenticated with it (AAD), so a payload copied to another row or user does not decrypt.

## What it protects against

- Leaked database dumps, backups and snapshots.
- The database host's staff, and the operator reading data at rest, for users who have not chosen to save the key on the server.

## What it does not protect against

- A compromised server or a malicious operator: both see the key and plaintext while a request is processed.
- The operator, or anyone who obtains both the database and the master key, for users who chose to save the key on the server.
- Anyone with access to the device or browser, for users who chose to save the key on that device, or while a tab that holds the key in session storage is open. Scripts on the app's own pages can read it there.
- Anyone with access to an MCP client's configuration or the machine that runs the agent, where the key is kept for MCP use.
- The LLM provider: every push and framed pull is processed by an LLM (see `entry-processing.md`), so a push's notes, and for a framed pull the selected entries, possibly all of them, reach the provider in plaintext, by design. They go through the Vercel AI Gateway, which says it keeps no prompts or responses, only metadata such as model, tokens and cost. Every request is limited to providers that do not train on prompts. Zero data retention is not required, as the gateway does not offer it on free credit, so a provider may keep what it receives for a time under its own terms.
- The user's own agent: whatever a raw pull returns enters that agent's context and transcripts. So do the access token and the key when the user sets up the connection with the suggested prompt.
- An exported backup: it is decrypted plaintext (see `product.md`), so protecting the file is up to the user.

## Data-flow rules

- Entry content is encrypted as a whole, `occurred` included. Ids, timestamps and the record of pushes and pulls (with the model, tokens and cost where an LLM ran) stay in plaintext, and payload sizes follow the length of the content. Someone with the database can therefore see how long each entry is and when it was pushed and edited, which is often close to when the work happened.
- A request with a missing or wrong key neither reads nor writes entries. It still counts toward the burst limit.
- Plaintext and keys exist only in memory for the duration of a request. They are never kept in module-level or other cross-request state, because server instances are reused across requests.
- Plaintext and keys are never logged, never in error reports, never in analytics. Keys travel in headers or request bodies, never in URLs.
- Supabase Auth holds what GitHub shares at sign-in (email, user name, avatar) and the sessions. The session cookie, which page scripts cannot read, also carries the GitHub tokens that Supabase's library saves with a session. The app does not use them. It receives no content or keys. It also gets the visitor's IP address with the server's Auth calls, to rate limit per visitor.
- Deleting an account removes it and everything it owns from the database, except what remains in the host's backups until they expire, and in Supabase Auth's audit log, which keeps the email address. Analytics events already sent stay in PostHog, and the person is marked as deleted. The record below also stays.
- To enforce limits, and later for fraud prevention and moderation, the database keeps one record per GitHub account that has pushed: an HMAC-SHA-256 of the GitHub user id, the week, its push count and when the record was made. It outlives the account, so that signing up again resumes the count. The HMAC key is a deployment secret, so the database alone does not tell whose record it is; whoever has both can check a given GitHub id.
- Third parties receive no content, except the AI Gateway and the LLM provider for a push or framed pull. Any new third-party data flow needs an update to this doc first.
- PostHog (EU cloud), when configured, receives a visitor id (the account id once logged in), usage events (for a model request its model, provider, tokens, cost, duration and failure type, never its content), page paths, device and browser details, approximate location derived from the IP address, and error types with stack traces, never error messages. See `observability.md`.
- MCP access tokens are stored as SHA-256 hashes, never in plaintext, so a token is shown only when it is generated. The time it was last used is kept in plaintext. A token is 256 random bits with a `bd_` prefix, which makes a leaked one recognizable. It does not expire and has no scopes; the user replaces it, which takes effect at once.
- MCP clients send the token in the `Authorization: Bearer` header, never in the URL, since URLs end up in logs.
- The token and key also download a backup from `/api/backup`, which is how an agent saves one without the entries entering its context. The command needs both, so an agent that fills it in itself reads them from its client's configuration into that context. The `backup` tool only describes the request: how the secrets are handled follows the user's own rules for their agent.

## Open details

Not decided yet; do not treat the lines below as design:

- Master key specifics (where the secret lives, rotation), and where a device-saved key lives.
- Whether to require zero data retention once the gateway has paid credit.
