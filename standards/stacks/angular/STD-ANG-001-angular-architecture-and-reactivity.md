---
id: STD-ANG-001
title: Angular Architecture, TypeScript Strictness, and Reactivity
domain: coding
layer: stack
stacks:
  - angular
status: active
version: 1.0.0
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

Modern Angular applications require disciplined component boundaries, strict TypeScript typing, leak-free reactivity, and frontend security hygiene to prevent change-detection bottlenecks, runtime `undefined` crashes, memory leaks, and XSS vulnerabilities.

## 2. Scope

- **Applies to:** All Angular (v17+) web applications and shared Angular UI/data-access libraries.
- **Out of scope:** Angular unit/E2E testing and bundle budgets (covered in `STD-ANG-002`).

## 3. Rules

- **R1 (`MUST`):** Enable full TypeScript and Angular template strictness (`strict: true`, `noImplicitOverride`, `strictTemplates: true` per `configs/angular/tsconfig.strict.json`). Avoid `any`—use `unknown` with type guards or explicit interfaces.
- **R2 (`MUST`):** Author all new components, directives, and pipes as **standalone** with `ChangeDetectionStrategy.OnPush`. Separate smart container components (state/routing/facades) from dumb presentational components (`input()` / `output()` only).
- **R3 (`MUST`):** Organize features into clear bounded directories (`features/<domain>/{ui,data-access,feature}`) with unidirectional imports—feature A MUST NOT import internals of feature B (`STD-ARCH-001 R3`).
- **R4 (`MUST`):** Prevent RxJS subscription leaks: prefer Signals (`signal`, `computed`, `toSignal`) or the `async` pipe; any manual `.subscribe()` MUST bind cleanup via `takeUntilDestroyed()`.
- **R5 (`MUST`):** Centralize HTTP error handling and correlation headers via functional `HttpInterceptorFn` interceptors that parse RFC 9457 `ProblemDetail` payloads (`STD-API-002`) into typed UI error models.
- **R6 (`MUST NOT`):** Place API secrets, private tokens, or admin keys in `environment*.ts` or frontend code (`STD-SEC-001 R3`), or call `DomSanitizer.bypassSecurityTrust*` without documented security review (`STD-SEC-002 R3`).
- **R7 (`SHOULD`):** Use Angular's modern built-in control flow (`@if`, `@for` with mandatory `track`, `@switch`) and typed reactive forms (`FormGroup<T>`) for non-trivial forms.

## 4. Examples

### Good

```ts
@Component({
  selector: 'app-order-summary',
  standalone: true,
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
@Component({ selector: 'app-order-summary', template: '...' }) // Default CD, non-standalone (violates R2)
export class OrderSummaryComponent implements OnInit {
  @Input() items: any; // Uses 'any' (violates R1)
  ngOnInit() {
    this.api.getOrders().subscribe(res => (this.items = res)); // Unmanaged subscription leak (violates R4)
  }
}
```

## 5. Verification & Enforcement

- **Automated / CI:** Strict `tsconfig` (`configs/angular/tsconfig.strict.json`) and ESLint (`configs/angular/eslint.config.mjs`) with `@angular-eslint` and `no-explicit-any` rules in GitHub Actions.
- **Code Review / AI Check:** Inspect components for `OnPush`, standalone usage, unmanaged `.subscribe()`, cross-feature imports, `bypassSecurityTrust*`, and hardcoded tokens in `environment*.ts`.

## 6. References

- Extends: `STD-ARCH-001`, `STD-CODE-001`, `STD-CODE-002`, `STD-API-002`, `STD-SEC-001`, `STD-SEC-002`
- Related Stack Standards: `STD-ANG-002`
- Enforcement Configs: [configs/angular/tsconfig.strict.json](../../../configs/angular/tsconfig.strict.json), [configs/angular/eslint.config.mjs](../../../configs/angular/eslint.config.mjs)
