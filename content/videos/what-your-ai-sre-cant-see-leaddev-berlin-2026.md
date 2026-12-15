---
date: '2026-11-18T00:00:00+00:00'
draft: false
title: "What your AI SRE can't see: same agent, same question, different answer | LeadDev Berlin 2026"
author:
  - Severin Neumann
tags:
  - observability
  - ai
  - talk
params:
    publicationsPrefix: via
    publications:
        - url: https://www.youtube.com/watch?v=rh89sLVSYmM
          title: Bronto
          logo: /icons/bronto.webp
---

The same AI agent, asked the same question about the same incident, gave a confidently wrong answer with 15 days of logs and the right one with 12 months of data. Recorded live on the demo stage at LeadDev Berlin on 9 November 2026, this talk uses Claude Code, the Bronto MCP server and a real incident pattern: a creeping memory leak that every restart and rollback seemed to fix.

The takeaways: give your agent enough history to see slow patterns, make it look for slowness and not only errors, and after the fix leave something behind, such as an alert on the trend and a playbook for the next investigation.

{{< youtube rh89sLVSYmM >}}
