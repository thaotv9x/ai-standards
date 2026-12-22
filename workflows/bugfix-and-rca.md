# WF-002: Bugfix and Root Cause Analysis (RCA) Workflow

- **ID:** `WF-002`
- **Status:** Active
- **Version:** `1.0.0`
- **Applies To:** Production incidents, QA defects, and regression fixes across all stacks.
- **Key Standards:** `STD-SE-001`, `STD-SE-002`, `STD-CODE-002`, `STD-ARCH-002`, `STD-TEST-001`, `STD-TEST-002`
- **Key Skills:** `SKL-005` (test-design-and-audit), `SKL-001` (code-review)

## Stages & Quality Gates

### Stage 1 — Reproduce Reliably
- **Inputs:** Bug report, logs/trace ID (`STD-ARCH-002`), environment details.
- **Activities:** Reproduce the defect deterministically with minimal inputs. Capture exact observed vs. expected behavior.
- **Exit Gate:** Defect is reproducibly demonstrated (or bounded with clear diagnostic telemetry if intermittent).

### Stage 2 — Root Cause Analysis (RCA)
- **Inputs:** Reproduction case, stack trace, recent commits/migrations.
- **Activities:** Trace the defect to its root cause (not just surface symptoms). Identify why existing tests or validation missed it and check for sibling occurrences in the codebase.
- **Exit Gate:** Root cause and blast radius clearly documented.

### Stage 3 — Write Failing Regression Test First
- **Inputs:** Confirmed root cause.
- **Activities:** Add a deterministic automated regression test (`STD-TEST-001 R2`, `STD-TEST-002`) that fails before the fix and asserts the intended contract.
- **Exit Gate:** New regression test fails for the exact defect reason.

### Stage 4 — Apply Minimal, Safe Fix
- **Inputs:** Failing regression test.
- **Activities:** Implement the cleanest minimal fix addressing the root cause without bundling unrelated refactors (`STD-SE-002 R5`). Improve boundary validation or structured logging if diagnostic visibility was lacking.
- **Exit Gate:** Regression test and full affected test suite pass cleanly.

### Stage 5 — Review, Merge & Follow-Up
- **Inputs:** Passing diff + RCA summary.
- **Activities:** Run self-review (`SKL-001`), open a `fix(<scope>): ...` PR explaining root cause and verification. For high-severity production incidents, capture preventive actions (new lint rule, monitor, or standard update) in follow-up tickets.
- **Exit Gate:** Approved PR merged and verified in target environment.
