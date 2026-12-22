## Summary

<!-- What does this PR change and why? Link the issue/ticket and tech spec if applicable. -->
- **Issue / Ticket:** `<ISSUE-ID or N/A>`
- **Tech Spec / ADR:** `<link or N/A>`

## Type of Change (`STD-SE-001 R3` Approved Commit Types)

- [ ] `feat` — New feature (use `feat(db): ...` for schema additions)
- [ ] `fix` — Bug fix (includes reproducing regression test per `STD-TEST-001 R2`)
- [ ] `refactor` — Code restructuring without behavior change
- [ ] `perf` — Performance improvement
- [ ] `test` — Adding or improving automated tests
- [ ] `docs` — Documentation only
- [ ] `build` — Build system or dependency changes
- [ ] `ci` — CI/CD pipeline or automation changes
- [ ] `chore` — Maintenance tasks
- [ ] `revert` — Reverts a previous commit

## Special Impact Flags

- [ ] **Database migration included** — Expand-and-contract, lock safety, and rollback/forward-fix plan verified per `STD-DB-001` & `STD-DB-002`
- [ ] **API contract change included** — OpenAPI updated, RFC 9457 error contract & backward compatibility checked per `STD-API-001` & `STD-API-002`
- [ ] **Security / Privacy / Auth change included** — Reviewed per `STD-SEC-001`, `STD-SEC-002`, and `STD-SEC-003`

## Verification

<!-- List exact commands run and key verification evidence. -->
- [ ] Unit tests added/updated and passing
- [ ] Integration / contract tests passing
- [ ] Negative / authorization / edge cases covered

## Risk, Compatibility & Rollback

- **Breaking API / Schema / Contract Changes?** No / Yes *(describe migration & rollback plan)*
- **Security / Secrets / PII Impact?** No / Yes *(confirm compliance with `STD-SEC-001`, `STD-SEC-002`, `STD-SEC-003`)*

## Author Standards Checklist

- [ ] PR title follows approved Conventional Commits policy (`STD-SE-001 R3`)
- [ ] Diff is scoped, readable, and free of dead code, secrets, or unapproved > 5 MB binaries (`STD-SE-001 R4`, `STD-CODE-001`, `STD-SEC-001`)
- [ ] Build is reproducible and CI quality gates pass (`STD-SE-002 R4`, `STD-SE-003`)
- [ ] All AI-assisted changes have been reviewed, understood, and verified by the author (`STD-SE-002 R3`)
- [ ] Any project-level standard deviation is documented in `.ai-standards-local/overrides.md` / ADR
