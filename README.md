# BragDepot

A private place to collect your work achievements ("brags"), and an MCP interface so your AI tools can read and extend them when you write a review, a CV or a promotion case.

> Status: early development. Nothing is deployed yet.

## Privacy, honestly

Brag content is encrypted at rest with a key that only you hold, unless you choose to save it on the server. It is **not end-to-end**: the server sees your key and content while it handles a request. [docs/security-and-privacy.md](docs/security-and-privacy.md) explains what that does and does not protect against. How the system is built is described in [docs/system-design.md](docs/system-design.md).

## Feedback and security

Issues are welcome; see [CONTRIBUTING.md](CONTRIBUTING.md). To report a vulnerability, see [SECURITY.md](SECURITY.md).

## License

[AGPL-3.0](LICENSE)
