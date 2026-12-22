# Stack Overlay Template

Copy this folder to `standards/stacks/<new-stack-slug>/` when introducing a new technology stack.

## Onboarding Checklist

1. Register a unique `STD-<STACK>` prefix in `governance/standard-id-registry.yaml`.
2. Add the stack slug to the `stacks` enum in `schemas/standard.schema.json`, `schemas/skill.schema.json`, and `schemas/profile.schema.json`.
3. Author atomic standard documents extending relevant Core Standard IDs via `extends: [...]`.
4. Add matching executable linter/formatter configs under `configs/<stack>/` where applicable.
5. Create or update at least one profile in `profiles/` and update `INDEX.md` and `CODEOWNERS`.
