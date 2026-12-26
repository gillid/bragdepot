---
description: What BragDepot is, the capture-first model with framing on pull, outputs, the web UI, data ownership and v1 pricing
---

# Product

BragDepot stores work achievements ("brags") as encrypted entries, one entry per brag. An agent pushes entries over MCP at any time, and you pull them when you need them.

## Why it exists

Filling in a brag document means leaving the editor, so it gets skipped. Months later, at review time or when the CV needs an update, the details are gone, dashboard links have expired and everything becomes a vague summary. Existing tools focus on the output (generating reviews) and ignore the input bottleneck.

## The model

- **Capture-first.** You log work from your agent through a personal MCP endpoint instead of a dashboard. Each user gets the endpoint and setup instructions to give to their agent.
- **Agent instructions.** The MCP instructions tell the agent to push unrelated achievements separately, and to take scale and metrics from the current PR or diff where possible, so the user is not interrupted. An entry has no separate field for context, so the problem carries what is needed to understand it later, including the employer or project where that matters.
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

The web UI covers what MCP does not: onboarding and key generation, viewing entries, and export and restore.

## Data ownership

Users can download a complete backup of their data as a single JSON file and restore it at any time, so there is no lock-in. Exporting needs the key, like any other read, and the file is decrypted, so it needs no decryption tool. Restoring replaces all of the user's entries, like a classic backup.

## Pricing (v1)

Storing entries, the MCP interface and encryption are free. Server-side LLM usage is limited to keep hosting sustainable, per week, resetting on Monday at 00:00 UTC. There is no bring-your-own LLM API key in v1.

## Open details

- The concrete usage limits.
- The JSON export schema, which key encrypts restored entries, and how a mistyped one is caught before it replaces readable entries.
- The MCP tool set: names, arguments, and whether pull is one tool or several.
- Account and data deletion, including the user's analytics events, and how to stop deleting and signing in again from resetting the weekly limit.
