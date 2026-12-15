---
date: '2026-10-15T00:00:00+00:00'
draft: false
title: "Sending Claude Platform Traces to Bronto with the Magic of OpenTelemetry"
categories:
    - blog
params:
    publications:
        - url: https://bronto.io/blog/sending-claude-platform-traces-to-bronto-with-the-magic-of-opentelemetry
          title: Bronto Blog
          logo: /icons/bronto.webp
---

Anthropic's Claude Platform can export OpenTelemetry traces, so no custom integration is needed: a custom destination pointing at Bronto's ingestion endpoint is enough. I walk through the setup and look at sample traces from a plain curl request and from an SDK-based on-call copilot.

The post also covers caveats of the beta, such as avoiding double-counted token usage and pinning span names.

{{< publications >}}
