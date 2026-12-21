---
description: Voice for tool output (push, pull, MCP responses) versus public-facing writing (landing page, README, emails)
---

# Tone and voice

## Inside the tool

Push, pull and MCP responses read like a good CLI utility: crisp, minimal, engineering-first. Short confirmations, clear error states, no fluff.

```
Saved ✓
Saved 1 entry (auth-worker timeout fix). Missing: scale/numbers. Reply to add or ignore.
Wrong key. Nothing was saved.
```

Say what happened, and when something is missing, name it and what the caller can do about it.

## Outside the tool

The landing page, README and emails are light, honest and slightly playful. They speak peer to peer to developers who are tired of corporate HR software. Honest also means plain about limits, especially around privacy:

> By default only you hold your key. The server still sees it on every request, so this is not end-to-end encryption.

In both registers, skip hype words and exclamation marks. Keep emoji close to zero; the ✓ in a confirmation is fine.

## In docs and policy files

The files under `docs/` and the policy files (`CONTRIBUTING.md`, `SECURITY.md`, `AGENTS.md`, `REVIEW.md`) are plain, direct and factual. Say what is decided and what is still open.
