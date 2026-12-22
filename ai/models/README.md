# Model Independence & Capability Governance

Defines abstract model capability tiers (`tier-reasoning-high`, `tier-coding-balanced`, `tier-fast-utility`), fallback rules, and quota guardrails so `AI-Standards` Agents never hardcode Gemini, Claude, GPT, or any single vendor model.

- [model-capability-policy.yaml](model-capability-policy.yaml) — Declarative capability tiers, minimum context/tool traits, fallback safety rules, and provider-adapter separation.
- Provider projection adapters live strictly under [adapters/](../../adapters/README.md).
