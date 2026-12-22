# Architecture Decision Records (ADRs)

This directory stores Architecture Decision Records documenting durable structural and governance decisions for `AI-Standards`.

## ADR Lifecycle States

ADRs use the following lowercase status values in `governance/standard-id-registry.yaml` (Title Case in document metadata):

`Proposed` | `Accepted` | `Deprecated` | `Superseded`

## How to Author a New ADR

1. Copy [templates/adr-template.md](../../templates/adr-template.md) to `governance/adrs/ADR-XXXX-<kebab-slug>.md` using the next 4-digit sequential number.
2. Register the ADR under `allocated.adrs` in [governance/standard-id-registry.yaml](../standard-id-registry.yaml) using matching status terminology.
3. Update the ADR Index table below and open a Pull Request per [governance/contribution-and-approval.md](../contribution-and-approval.md).

## ADR Index

| ID | Title | Status | Date | File |
|---|---|---|---|---|
| `ADR-0001` | Five-Layer Architecture and Three-Tier Standards Inheritance Model | Accepted | 2026-12-22 | [ADR-0001-architecture-and-three-tier-standards.md](ADR-0001-architecture-and-three-tier-standards.md) |
