## Summary

<!-- Describe what this change adds, modifies, or deprecates, and why. -->

## Change Classification

- [ ] `PATCH` — Typos, clarifications, examples, or broken links (no normative rule change)
- [ ] `MINOR` — New standard, tech stack overlay, skill, workflow, template, or backward-compatible expansion
- [ ] `MAJOR` — Breaking rule change (e.g., `SHOULD` -> `MUST`, mandatory convention change, or deprecation removal)

## Linked Artifacts

- **Standard ID(s) affected:** <!-- e.g., STD-API-002, STD-JAVA-001 -->
- **RFC (required for `MAJOR` / cross-cutting changes):** <!-- link or N/A -->
- **ADR (if architectural decision recorded):** <!-- link or N/A -->

## Author Checklist

- [ ] Document frontmatter conforms to `schemas/standard.schema.json` (or applicable schema)
- [ ] Any new Standard ID is registered in `governance/standard-id-registry.yaml`
- [ ] Normative keywords (`MUST`, `SHOULD`, `MAY`) follow `governance/authoring-guide.md`
- [ ] Stack overlays extend Core via `extends` and do not duplicate Core rules
- [ ] `INDEX.md` and `CHANGELOG.md` updated where applicable
- [ ] Migration notes included if this is a `MAJOR` or `deprecated` change
- [ ] No vendor/model lock-in introduced into core standards or skills
