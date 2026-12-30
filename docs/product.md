---
description: What BragDepot is, the capture-first model with framing on pull, outputs, the web UI, data ownership and v1 pricing
---

# Product

BragDepot stores work achievements ("brags") as encrypted entries, one entry per brag. An agent pushes entries over MCP at any time, and you pull them when you need them.

## Why it exists

Filling in a brag document means leaving the editor, so it gets skipped. Months later, at review time or when the CV needs an update, the details are gone, dashboard links have expired and everything becomes a vague summary. Existing tools focus on the output (generating reviews) and ignore the input bottleneck.

## The model

- **Capture-first.** You log work from your agent over MCP instead of through a dashboard. Each user gets an access token and setup instructions to give to their agent.
- **Agent instructions.** The MCP instructions tell the agent to push unrelated achievements separately, and to take scale and metrics from the current PR or diff where possible, so the user is not interrupted. An entry has no separate field for context, so the problem carries what is needed to understand it later, including the employer or project where that matters.
- **Append-only for agents.** A push adds entries and never edits them; pulls resolve duplicates and corrections. You can edit and delete entries in the web app. An edit keeps the entry's date, and a pull can ask when it was edited. Nothing checks that an edit agrees with the other entries: good edits make the record better, and bad ones make it worse.
- **One access token per user.** Replacing it disconnects every client.
- **Neutral facts at rest.** Entries are stored concisely, without corporate fluff and without invented metrics.
- **Framing on pull.** The same facts become different outputs depending on what you ask for.
- **Processed on the fly.** Nothing is indexed. See `entry-processing.md`.

## Outputs

Framed pulls, produced by the server on request:

- Performance review summaries (STAR, XYZ).
- Custom CVs for different companies.
- Anything else tailored to the user's own need.

An agent can also take the raw entries and do the framing itself.

## Web UI

The web UI covers what MCP does not: onboarding, creating and replacing the key and the access token, viewing, editing and deleting entries, export and restore, and deleting the account.

The Entries page shows nothing until it has the key, which is typed once per tab. It loads every entry and searches, filters and pages them in the browser, since the server would have to decrypt them all to do the same. Entries are listed newest first, by the date they were added: `occurred` stays free text. An entry says when it lacks a problem, a result or a date that can be read from `occurred` (see `database.md`), and can be filtered by that. An edit keeps the entry's date.

## Data ownership

Users can download a complete backup of their entries as a single JSON file and restore it at any time, so there is no lock-in. Exporting needs the key, like any other read, and the file is decrypted, so it needs no decryption tool. Restoring replaces all of the user's entries, like a classic backup.

- **Where:** the Backup page does both, and the dialog that replaces the key advises a backup first, with a link there. An agent can only export: its `backup` tool says how to request the file over HTTP, so that the entries need not pass through the model.
- **Key:** a restore encrypts with the current key, which the user sends and the server checks, so a mistyped key cannot replace readable entries. Whoever lost the key sets a new one first, then restores.
- **File:** `format` (`bragdepot-backup`), `version` (1), `exportedAt`, and `entries`, each with `action`, optionally `problem`, `result` and `occurred`, `createdAt`, and for an edited entry `editedAt`. A restored entry keeps both times, and gets a new id.
- **Size:** a restore takes the file in one request of at most 4 MB, under the 4.5 MB at which Vercel stops request and unstreamed response bodies. The storage limit keeps exports below that, short of tens of thousands of tiny entries that have all been edited.

## Pricing (v1)

Storing entries, the MCP interface and encryption are free. Server-side LLM usage is limited to keep hosting sustainable, per week, resetting on Monday at 00:00 UTC. There is no bring-your-own LLM API key in v1.

To keep the service sustainable, a push takes at most 1,000 characters, which is also the most an entry holds, an account can push 200 times a week, and pushes, pulls and the web app's reads and changes of entries are limited to bursts of 10 calls, one more every 6 seconds. An account stores at most 3 MB, counted as the bytes of its encrypted entries, which keeps every export small enough to restore (see [Data ownership](#data-ownership)). A push or restore that would go past it saves nothing and says so. Deleting the account and signing up again does not reset the weekly count.

## Open details

- Whether to help find entries that overlap or disagree, such as a scan for issues.
- The LLM usage limit. Until there is an LLM, only pushes and storage are limited.
- Showing the limits and how much of them is used on the Usage page.
- The MCP tool set beyond `push` (free-text notes), the raw `pull` and `backup`: how framed pulls are asked for.
- Whether erasing analytics events on request is needed beyond marking the person as deleted.
