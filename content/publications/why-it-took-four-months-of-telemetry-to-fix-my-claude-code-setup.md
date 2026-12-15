---
date: '2026-12-07T00:00:00+00:00'
draft: false
title: "Why It Took Four Months of Telemetry to Fix My Claude Code Setup"
categories:
    - blog
params:
    publications:
        - url: https://bronto.io/blog/why-it-took-four-months-of-telemetry-to-fix-my-claude-code-setup
          title: Bronto Blog
          logo: /icons/bronto.webp
---

I analyzed four months of my own Claude Code telemetry stored in Bronto and found inefficiencies that a short retention window would have hidden. After changing hooks, the status line, delegation rules and custom subagents, the main-thread context per request roughly halved and the hook wait per tool call dropped by about 92%.

The analysis itself is available as a Claude Code skill, so you can run it against your own sessions.

{{< publications >}}
