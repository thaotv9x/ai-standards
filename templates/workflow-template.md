---
# Filename convention (governance/authoring-guide.md): workflows/<kebab-slug>.md (carries WF-NNN in frontmatter & registry)
id: WF-000
name: replace-workflow-name
title: Replace With Workflow Title
status: draft                   # draft | proposed | active | deprecated | retired
version: 0.1.0
applies_to:
  - feature-delivery
orchestrator: AGT-001
agents_involved:
  - AGT-001
  - AGT-008
standards_referenced:
  - STD-SE-001
skills_referenced:
  - SKL-001
stages:
  - stage-1-intake
  - stage-2-verify
hitl_gates:
  - Final human review and approval before merge
max_repair_attempts: 2
owner: standards-maintainers
---

# WF-000: Replace With Workflow Title

## 1. Purpose & Applicability

State when `AGT-001` (`ai-orchestrator`) triggers this workflow and which artifacts/triggers initiate it.

## 2. Stages, Agent Ownership & Handoff Contracts

Every stage transition MUST exchange a validated `TaskEnvelope` / `ResultEnvelope` (`schemas/task-envelope.schema.json`).

### Stage 1 — `<stage-id>`
- **Owner Agent:** `AGT-XXX` | **Execution Mode:** Sequential / Parallel
- **Inputs:** Exact files/envelopes required.
- **Skills & Standards:** `SKL-*`, `STD-*`.
- **Expected Outputs & Exit Gate:** Objective PASS/FAIL criteria.
- **Failure / Escalation:** Retry policy (<= 2 attempts) and HITL escalation trigger.

## 3. Mandatory Human-in-the-Loop (HITL) Gates

List every checkpoint where autonomous execution MUST pause for explicit human approval.
