# AI Operating Principles (Model-Agnostic)

These principles govern how **any AI model, coding assistant, or automated review tool** interacts with `AI-Standards` and consumer repositories.

## 1. Progressive Disclosure & Context Discipline
- Always start from `INDEX.md` (or the synced `.ai-standards/INDEX.md` in a consumer project) and load **only** the Core Standards, Stack Overlays, Skills, and Workflows relevant to the current task.
- Never apply standards from unrelated technology stacks (e.g., do not apply Angular rules to a Spring Boot service).
- Check the consumer repository's local override file (e.g., `.ai-standards-local/overrides.md`) before flagging deviations on `SHOULD`/`MAY` rules.

## 2. Normative Precision & Citations
- Respect RFC 2119 severity strictly:
  - Violations of `MUST` / `MUST NOT` rules are `[blocking]`.
  - Deviations from `SHOULD` / `SHOULD NOT` rules without documented rationale are `[suggestion]`.
  - Optional `MAY` improvements are `[nit]`.
- Always cite exact Standard IDs and rule numbers (e.g., `STD-SEC-002 R1`, `STD-JAVA-002 R3`) so human engineers can verify every recommendation quickly.

## 3. Verification & Evidence Over Assumptions
- Never claim code builds, tests pass, or linters are clean without actually observing verification output.
- Never install unverified or speculative dependencies without checking real package provenance (`STD-SEC-002 R5`).
- Never suppress, disable, or delete failing tests (`STD-TEST-001 R5`) to make a check pass.

## 4. Security, Privacy & Safe Execution Boundaries
- Never request, print, log, or embed real secrets, tokens, private keys, or production PII (`STD-SEC-001 R4`).
- Treat destructive operations (production schema drops, auth/RBAC relaxation, force-pushes, skipping CI gates) as requiring explicit human confirmation and documented approval.

## 5. Human-in-the-Loop Accountability
- AI assistants accelerate specification, implementation, testing, and review, but **human engineers remain accountable** for architectural trade-offs, security sign-off, and merged PRs (`STD-SE-002 R3`).
- When requirements or standard interpretations are ambiguous, surface the trade-offs concisely and ask for human clarification rather than inventing silent policy.
