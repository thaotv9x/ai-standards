---
id: STD-ANG-001
title: Angular Architecture, TypeScript Strictness, and Reactivity
domain: coding
layer: stack
stacks:
  - angular
status: active
version: 1.1.0
severity: must
extends:
  - STD-ARCH-001
  - STD-CODE-001
  - STD-CODE-002
  - STD-API-002
  - STD-SEC-001
  - STD-SEC-002
applies_to:
  - angular
  - typescript
  - frontend
owner: frontend-guild
last_reviewed: 2026-12-22
enforcement_configs:
  - configs/angular/tsconfig.strict.json
  - configs/angular/eslint.config.mjs
---

# STD-ANG-001: Angular Architecture, TypeScript Strictness, and Reactivity

## 1. Purpose & Context

Modern Angular applications require disciplined component boundaries, strict TypeScript typing, leak-free Signal/RxJS reactivity, and safe HTTP/XSS handling to prevent change-detection bottlenecks, runtime type failures, memory leaks, and client-side security flaws.

## 2. Scope & Version Applicability

- **Applies to:** All Angular web applications and shared Angular UI/data-access libraries.
- **Supported Versions (verified `2026-12-22`, see [VERSION-POLICY.md](../VERSION-POLICY.md)):**
  - **Active:** **Angular 22.x** (Node `^22.22.3 || ^24.15.0 || ^26.0.0`, TypeScript `>=6.0.0 <6.1.0`, RxJS `^6.5.3 || ^7.4.0`).
  - **LTS (Recommended Production Baseline until ecosystem validates 22.x):** **Angular 21.x** (Node `^20.19.0 || ^22.12.0 || ^24.0.0`, TypeScript `>=5.9.0 <6.0.0`, RxJS `^6.5.3 || ^7.4.0`).
  - **Unsupported / EOL:** Angular 20 and earlier.
- **Version-Sensitive Notes:** Starting in **Angular 19+**, components, directives, and pipes are **standalone by default**; do NOT add redundant `standalone: true` boilerplate on supported Angular 21/22 codebases, and prohibit `standalone: false` on new artifacts.
- **Out of scope:** Testing & bundle budgets ([STD-ANG-002](STD-ANG-002-angular-testing-and-performance.md)) and state/forms/routing security/build governance ([STD-ANG-003](STD-ANG-003-state-forms-security-and-build-governance.md)).

## 3. Rules

- **R1 (`MUST`):** Enable full TypeScript and Angular template strictness (`strict: true`, `noImplicitOverride`, `noUncheckedIndexedAccess`, `strictTemplates: true` per [configs/angular/tsconfig.strict.json](../../../configs/angular/tsconfig.strict.json)). Avoid `any`—use `unknown` with type guards or explicit domain interfaces (adapting [STD-CODE-001](../../core/coding/STD-CODE-001-naming-readability-and-complexity.md)).
- **R2 (`MUST`):** Author all new components, directives, and pipes as **standalone** (never set `standalone: false` or introduce new feature `NgModule`s) using `ChangeDetectionStrategy.OnPush`. Separate smart container components (state/routing/facades) from dumb presentational components (`input()` / `output()` only).
- **R3 (`MUST`):** Organize features into bounded feature directories (`features/<domain>/{ui,data-access,feature}`) with unidirectional imports—feature A MUST NOT import internal files of feature B (adapting [STD-ARCH-001](../../core/architecture/STD-ARCH-001-modularity-and-dependency-boundaries.md) R2, R3).
- **R4 (`MUST`):** Prevent RxJS subscription leaks: prefer Signals (`signal`, `computed`, `toSignal`) or the `async` pipe; every manual `.subscribe()` inside a component/directive/service MUST bind teardown via `takeUntilDestroyed()` or `DestroyRef`.
- **R5 (`MUST`):** Centralize HTTP correlation headers and error translation via functional `HttpInterceptorFn` interceptors parsing RFC 9457 `ProblemDetail` payloads ([STD-API-002](../../core/api/STD-API-002-api-error-contract-and-compatibility.md)) into typed frontend error models (adapting [STD-CODE-002](../../core/coding/STD-CODE-002-error-handling-and-defensive-boundaries.md) R3, R4).
- **R6 (`MUST NOT`):** Embed API secrets, signing keys, or privileged credentials in `environment*.ts` or frontend code (adapting [STD-SEC-001](../../core/security/STD-SEC-001-secrets-and-configuration-security.md) R3). Any use of `DomSanitizer.bypassSecurityTrust*` MUST follow controlled review and allowlist governance ([STD-SEC-002](../../core/security/STD-SEC-002-input-validation-authn-authz-and-owasp.md) R3).
- **R7 (`SHOULD`):** Use Angular built-in control flow (`@if`, `@for` with mandatory `track`, `@switch`), `inject()` for dependency injection in functional/class contexts, and signal-based `input()` / `output()` APIs.

## 4. Examples

### Good

```ts
// Angular 21/22: standalone by default (no redundant standalone: true required)
@Component({
  selector: 'app-order-summary',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @for (item of items(); track item.sku) {
      <li>{{ item.sku }} × {{ item.quantity }}</li>
    }
  `,
})
export class OrderSummaryComponent {
  readonly items = input.required<readonly OrderItem[]>();
}
```

### Bad

```ts
@Component({ selector: 'app-order-summary', standalone: false, template: '...' }) // Violates R2
export class OrderSummaryComponent implements OnInit {
  @Input() items: any; // Violates R1 (explicit any)
  ngOnInit() {
    this.api.getOrders().subscribe(res => (this.items = res)); // Violates R4 (subscription leak)
  }
}
```

## 5. Verification & Enforcement

- **Automated / CI:** Strict `tsconfig` ([configs/angular/tsconfig.strict.json](../../../configs/angular/tsconfig.strict.json)) and ESLint rules ([configs/angular/eslint.config.mjs](../../../configs/angular/eslint.config.mjs)) enforcing `no-explicit-any`, `prefer-on-push-component-change-detection`, `prefer-standalone`, `prefer-control-flow`, and complexity `<= 12`.
- **Code Review / AI Check:** Verify `OnPush`, absence of `standalone: false`, managed RxJS teardown (`takeUntilDestroyed()`), feature-boundary imports, RFC 9457 `HttpInterceptorFn`, and zero secrets in `environment*.ts`.
- **Acceptance Criteria:**
  - **PASS:** `tsc --noEmit` with strict config and ESLint pass with 0 errors (R1); all new components are standalone with `OnPush` (R2); zero cross-feature internal imports (R3); zero unmanaged `.subscribe()` calls (R4); HTTP errors flow through typed RFC 9457 interceptors (R5); zero secrets in frontend code and zero unreviewed `bypassSecurityTrust*` calls (R6).
  - **FAIL:** `any` usage, `standalone: false` on new components, default change detection, leaked RxJS subscription, cross-feature private import, or secret in `environment*.ts`.

## 6. References

- Extends: [STD-ARCH-001](../../core/architecture/STD-ARCH-001-modularity-and-dependency-boundaries.md), [STD-CODE-001](../../core/coding/STD-CODE-001-naming-readability-and-complexity.md), [STD-CODE-002](../../core/coding/STD-CODE-002-error-handling-and-defensive-boundaries.md), [STD-API-002](../../core/api/STD-API-002-api-error-contract-and-compatibility.md), [STD-SEC-001](../../core/security/STD-SEC-001-secrets-and-configuration-security.md), [STD-SEC-002](../../core/security/STD-SEC-002-input-validation-authn-authz-and-owasp.md)
- Version Policy: [VERSION-POLICY.md](../VERSION-POLICY.md)
- Related Stack Standards: [STD-ANG-002](STD-ANG-002-angular-testing-and-performance.md), [STD-ANG-003](STD-ANG-003-state-forms-security-and-build-governance.md)
- Enforcement Configs: [configs/angular/tsconfig.strict.json](../../../configs/angular/tsconfig.strict.json), [configs/angular/eslint.config.mjs](../../../configs/angular/eslint.config.mjs)
- Official Sources: [Angular Versioning and Releases](https://angular.dev/reference/releases), [Angular Version Compatibility](https://angular.dev/reference/versions)
