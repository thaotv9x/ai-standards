# Multi-Agent Execution and Handoff Model

This specification defines how `AGT-001` (`ai-orchestrator`) coordinates specialized Agents (`AGT-002`..`AGT-008`) across `WF-001`..`WF-007` using `AI-Standards` as the authoritative rulebase.

## 1. Execution Topologies (Sequential vs. Parallel)

- **Sequential Stages (Hard Dependencies):** Used whenever downstream work depends on an approved contract or artifact (e.g., Requirement Intake `WF-006` -> Tech Spec/ADR `AGT-002` -> HITL Spec Sign-Off -> Implementation -> Verification).
- **Parallel Stages (Independent Scopes / Read-Only Reviews):**
  - *Scoped Parallel Build:* Once OpenAPI and schema contracts are frozen, `AGT-003` (Backend), `AGT-004` (Frontend), and `AGT-005` (Database) MAY execute in parallel **only** when their `allowed_write_paths` are strictly disjoint or isolated in separate Git branches/worktrees.
  - *Parallel Read-Only Review (`WF-007`):* `AGT-008` (Code Reviewer) and `AGT-006` (Security Reviewer) execute concurrently on the exact same `commit_sha` with strictly read-only tool permissions.

## 2. Pre- and Post-Handoff Envelope Validation

Every delegation between `AGT-001` and any specialist Agent MUST exchange machine-verifiable JSON/YAML envelopes conforming to [schemas/task-envelope.schema.json](../../schemas/task-envelope.schema.json):

1. **Pre-Handoff (`envelope_type: "task"`):** `AGT-001` builds and validates `task_id`, `workflow_id`, `agent_id`, `stage`, `commit_sha`, `branch`, `context_manifest` (exact `STD-*` and `SKL-*` IDs + local overrides path), `allowed_write_paths`, `permission_tier`, `inputs`, `expected_outputs`, and `exit_criteria`.
2. **Post-Handoff (`envelope_type: "result"`):** The receiving Agent returns `result_status` (`PASS` | `BLOCKED` | `FAILED` | `NEEDS_HUMAN_APPROVAL`), `verification_evidence` (raw observed command + exit code + summary), `findings` (each with `severity`, `STD-* Rn`, `location`, `summary`), and `open_questions`.
3. **Rejection Rule:** `AGT-001` MUST reject any Result Envelope missing `verification_evidence` for claimed checks, citing nonexistent Standard IDs, or modifying files outside `allowed_write_paths`.

## 3. Conflict Resolution & Precedence

When two Agents disagree (e.g., builder vs. reviewer), resolve using strict precedence:
1. Platform safety & security vetoes (`AGT-006` citing `STD-SEC-*` `MUST` or `STD-DB-002` data-safety `MUST`) take immediate precedence over feature convenience.
2. Core `MUST` rules take precedence over Stack `SHOULD` preferences.
3. Approved project exceptions in `.ai-standards-local/overrides.md` override `SHOULD`/`MAY` rules (and `MUST` rules only with a valid, unexpired ADR sign-off).
4. Any unresolved dispute after **2 revision rounds** halts autonomous execution and escalates both cited positions to a **Human Decision Gate**.

## 4. Retry, Failure Handling & Circuit Breakers

- **Maximum Repair Attempts:** **2** automated repair iterations per stage (`max_repair_attempts <= 2` in `schemas/workflow.schema.json`).
- **On 3rd Failure / Unresolvable Blocker:** Immediately transition the envelope to `BLOCKED`, attach complete observed logs/exit codes, and escalate to a human owner—never enter unbounded retry loops.
- **No Silent Security Downgrade:** If the configured `tier-reasoning-high` model is unavailable for `AGT-006` (`security-reviewer`), halt and notify the human rather than falling back to a lower-capability model.

## 5. Mandatory Human-in-the-Loop (HITL) Approval Gates

Autonomous execution MUST pause (`result_status: "NEEDS_HUMAN_APPROVAL"`) before any of the following:
- Approving Technical Specifications, ADRs, or architectural boundary changes (`WF-003`, `WF-006`).
- Executing production-impacting database operations or destructive/breaking migrations (`WF-004`).
- Approving security waivers, `DomSanitizer` allowlist additions, or AuthN/RBAC relaxations.
- Adding new external third-party dependencies (`STD-SEC-002 R6`).
- Executing `git push`, merging into `main`, creating Git tags/releases, or deploying to production (`WF-005`).

## 6. Execution Audit Trail

Every orchestration run records a redacted, append-only execution log capturing `task_id`, `workflow_id`, `stage`, `agent_id`, `model_id`, `timestamp_utc`, `commit_sha`, invoked tools, cited `STD-*` IDs, `result_status`, and human approval decision IDs (aligned with [STD-SEC-003](../../standards/core/security/STD-SEC-003-data-privacy-pii-and-audit-logging.md) R4, R6–R7).
