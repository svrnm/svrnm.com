---
date: '2026-11-03T00:00:00+00:00'
draft: false
title: "Vercel Observability: Keeping Logs and Traces for Months and Tracing into your APIs"
categories:
    - blog
params:
    publications:
        - url: https://bronto.io/blog/vercel-observability-keeping-logs-and-traces-for-months-and-tracing-into-your-apis
          title: Bronto Blog
          logo: /icons/bronto.webp
---

Vercel's built-in logs and traces are short-lived and stop at the boundary to the external services your app calls. I walk through four steps to close that gap: export through drains, instrument with OpenTelemetry, propagate trace headers on outgoing calls, and send deployment events to the same place.

The post uses Bronto as the example backend and includes cost comparisons and recommended setups.

{{< publications >}}
