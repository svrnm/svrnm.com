---
date: '2026-10-30T00:00:00+00:00'
draft: false
title: 'Why every answer was slow: tracing an agent on Vercel across AWS'
author:
  - Severin Neumann
tags:
  - observability
  - opentelemetry
  - ai
params:
    publicationsPrefix: via
    publications:
        - url: https://www.youtube.com/watch?v=SugmT7hxpdI
          title: Bronto
          logo: /icons/bronto.webp
---

Requests that go from Vercel to AWS and back are a common pattern, and plenty can go wrong along the way. In this video I show what such a problem can look like and how to uncover it quickly with traces in Bronto, using a demo app that combines eve with the Spring PetClinic.

The demo app is available at [bronto-community/petclinic-agent](https://github.com/bronto-community/petclinic-agent).

{{< youtube SugmT7hxpdI >}}
