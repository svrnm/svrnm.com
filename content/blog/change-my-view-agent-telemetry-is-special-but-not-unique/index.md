---
title: "Change my view: Agent telemetry is special, but not unique"
date: 2026-12-15
cover:
  image: "falling-snow.png"
  alt: "Hand-drawn snowflakes falling"
  caption: ""
  relative: true
  hiddenInSingle: true
categories:
  - blog
tags: [observability, opentelemetry, agents]
social:
  skip: true
---

{{< animation name="falling-snow" height="320" alt="Hand-drawn snowflakes falling" >}}

Like most people in the observability space, I am currently reading, thinking and exploring how telemetry for AI agents is shaped, how we collect it and what we need so we can ask questions about them and keep them running reliably.

A lot has been said on this topic, and there is some agreement on what makes agent telemetry _special_:

- Telemetry cost explosion
- Token usage and cost as a signal
- Model and prompt changes are deployments
- Conversations are large and heterogeneous multi-trace sessions
- Prompts and tool outputs must be collected
- AI fails silently and in new, unexpected ways

However, I'd argue that none of this is _unique_. Our tech stacks were heterogeneous before, and different pieces of the stack required special considerations as well. A backend service differs from a mobile frontend and a database, and they all differ from a desktop application, a long-running background job or an edge workload.

What AI workloads do, through hype and in reality, is amplify many problems that _traditional_ environments already had:

- Telemetry costs were growing exponentially before AI. AI just speeds this up.
- Tracking the cost and usage of third-party resources alongside other telemetry is already a requirement in cloud and mainframe observability.
- A model or prompt change is like a change made by any other third party you depend on.
- We had unusual, long and heterogeneous telemetry before: background jobs and client-side applications produce it as well. They also require a representation of sessions and ways to capture lots of telemetry over long time windows.
- For as long as I can remember, people have asked to keep request and response bodies in telemetry. There has always been some data that _might_ explain the incident better, if it were available, but security and privacy considerations kept us from storing it. The same arguments apply to prompts and tool outputs.
- AI can fail in strange ways, especially when it hallucinates (or confabulates). This is the one point where I might be wrong and agents might be _unique_. However, in many of the examples I've seen, the system could have responded with a non-OK code because a tool call failed, or the agent's output indicated a failure that the surrounding system could have turned into an error.

So, yes, we as the observability community need to think about the _special_ telemetry required to observe agents properly, but we should not ignore that many of the answers we are looking for are already out there. Instead of building one-off solutions, we should take a step back and solve new and old problems alike.

What do you think? Is agent telemetry _special_ or _unique_? 

Change my view and happy holidays! 