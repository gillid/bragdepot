# BragDepot

BragDepot is remote, encrypted storage for your brags (work achievements). Your agent pushes entries over MCP, quickly and at any time. You pull them when you need them: as raw entries, or as a review summary, a CV or another tailored write-up. More in [docs/product.md](docs/product.md); the architecture is in [docs/system-design.md](docs/system-design.md).

> Status: early development. The current build is deployed at [bragdepot.gillid.pro](https://bragdepot.gillid.pro).

## Privacy, honestly

Your entries are encrypted at rest with a key that only you hold, unless you choose to save it on this device or on the server. It is **not end-to-end**: the server sees your key and content while it handles a request, and the AI model that processes your entries sees them too. [docs/security-and-privacy.md](docs/security-and-privacy.md) explains what that does and does not protect against.

## Feedback and security

Issues are welcome; see [CONTRIBUTING.md](CONTRIBUTING.md). To report a vulnerability, see [SECURITY.md](SECURITY.md).

## License

[AGPL-3.0](LICENSE)
