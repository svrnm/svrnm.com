# svrnm.com

This repository contains the sources and content for <https://svrnm.com>

Blog announcements are created as Buffer drafts after deployment. See
[Buffer workflow setup and operation](docs/buffer.md).

For AI agents, the build also emits `/llms.txt` and a Markdown copy of every
page at `<page>/index.md` (linked with `rel="alternate" type="text/markdown"`).
Check them after a build with `node --test tests/agent-readiness.test.mjs`.
