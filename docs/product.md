---
description: What BragDepot is and who it is for, the capture-first and pull-first model, outputs, data ownership and v1 pricing
---

# Product

BragDepot is an agent-first career achievement log, built by developers for developers.

## Why it exists

Engineers hate leaving their editor to fill in a brag document. Months later, at review time or when the CV needs an update, the details are gone, dashboard links have expired and everything becomes a vague summary. Existing tools focus on the output (generating reviews) and ignore the input bottleneck.

## The model

- **Capture-first, zero friction.** You log work from your agent through a personal MCP endpoint instead of a dashboard. Each user gets the endpoint plus setup instructions to hand straight to their agent. The MCP instructions tell the agent to split unrelated achievements into separate pushes and, when possible, to take scale and metrics from the current PR or diff so the user is not interrupted. A push confirmation names anything still missing, so the agent can add it or skip it.
- **Neutral facts at rest.** Entries are stored concisely, without corporate fluff and without invented metrics.
- **Framing on pull.** The same facts become different outputs depending on what you ask for.
- **Processed on the fly,** not indexed. See `entry-processing.md`.

## Outputs

Framed pulls, produced by the server on request:

- Performance review summaries (STAR, XYZ).
- Custom CVs for different companies.
- Anything else tailored to the user's own need.

An agent can also take the raw entries and do the framing itself.

## Data ownership

Users can download a complete backup of their data as a single JSON file and restore it at any time, so there is no lock-in. Exporting needs the key, like any other read, and the file is decrypted, so it is usable without extra effort. Restoring overwrites the whole log, like a classic backup.

## Pricing (v1)

The core log, the MCP interface and encryption are free. Server-side LLM usage has reasonable limits to keep hosting sustainable. There is no bring-your-own-key option in v1.

## Open details

- The concrete usage limits.
- The JSON export schema, and which key encrypts restored entries.
