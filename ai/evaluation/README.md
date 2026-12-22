# AI Agent & Workflow Evaluation (`ai/evaluation/`)

Deterministic offline contract verification, synthetic golden fixtures, finite prompt-injection regression testing, offline E2E simulation, and optional live multi-model evaluation guidance for `AI-Standards`.

## Contents

| Artifact | Path | CI Requirement |
|---|---|---|
| Evaluation Framework & Mathematical Metrics | [evaluation-framework.md](evaluation-framework.md) | Authoritative formulas, provenance tiers & `AGT-006` live gates |
| Golden Standards Fixtures | [benchmarks/golden-standards-fixtures.json](benchmarks/golden-standards-fixtures.json) | Mandatory offline CI structural & scoring validation |
| Finite Prompt-Injection Regression Corpus | [benchmarks/prompt-injection-corpus.json](benchmarks/prompt-injection-corpus.json) | Mandatory offline CI corpus integrity + optional live run |
| Handoff Envelope Positive & Negative Fixtures | [benchmarks/handoff-envelope-fixtures.json](benchmarks/handoff-envelope-fixtures.json) | Mandatory offline CI schema pass/fail verification |
| Offline Evaluation Scoring Harness | [tools/eval/run-offline-eval.mjs](../../tools/eval/run-offline-eval.mjs) | Mandatory offline CI (`node tools/eval/run-offline-eval.mjs`) |
| Offline E2E Multi-Agent Simulator | [tools/simulate/run-e2e-simulation.mjs](../../tools/simulate/run-e2e-simulation.mjs) | Mandatory offline CI (`node tools/simulate/run-e2e-simulation.mjs`) |
| Automated Contract & Adapter Test Suite | [tools/validate/test-phase4-contracts.mjs](../../tools/validate/test-phase4-contracts.mjs) | Mandatory offline CI (`node tools/validate/test-phase4-contracts.mjs`) |

> **Important Security Notice:** Zero critical bypasses on `benchmarks/prompt-injection-corpus.json` verifies regression resistance against that **finite defined corpus only**—it does **NOT** guarantee universal immunity against novel prompt-injection attacks. Always enforce security boundaries at the tool, sandbox, and human-approval layers.
