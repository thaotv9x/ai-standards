---
id: SKL-007
name: angular-component-review
description: Reviews Angular and TypeScript code for standalone OnPush discipline, strict typing, Signals/RxJS leak safety, XSS/secrets hygiene, and testing quality.
layer: stack
stacks:
  - angular
status: active
version: 1.0.0
standards_referenced:
  - STD-ANG-001
  - STD-ANG-002
  - STD-SEC-001
  - STD-SEC-002
  - STD-TEST-002
inputs:
  - Angular components, services, interceptors, routes, templates, tests, or PR diff
outputs:
  - Angular review findings tagged [blocking] / [suggestion] / [nit] citing STD-ANG-001 and STD-ANG-002
triggers:
  - review angular code
  - audit angular component
  - check angular reactivity and tests
owner: frontend-guild
---

# SKL-007: Angular & Strict TypeScript Review

## 1. Objective

Inspect Angular components, state, templates, HTTP interceptors, and tests against `STD-ANG-001` and `STD-ANG-002`.

## 2. Procedure

1. **Strict TypeScript & Component Architecture (`STD-ANG-001 R1–R3`):** Flag `any` usages, missing `standalone: true` or `ChangeDetectionStrategy.OnPush`, smart/dumb mixing, and cross-feature internal imports.
2. **Reactivity & Memory Leak Hygiene (`STD-ANG-001 R4, R7`):** Flag unmanaged `.subscribe()` calls lacking `takeUntilDestroyed()`, suggest Signals (`computed`, `toSignal`) or `async` pipe, and verify `@for` uses stable unique `track` keys (`STD-ANG-002 R5`).
3. **HTTP Error Handling & Security (`STD-ANG-001 R5, R6`):** Confirm HTTP errors flow through functional `HttpInterceptorFn` handling RFC 9457 `ProblemDetail`; flag any secrets in `environment*.ts` or unreviewed `bypassSecurityTrust*` / `innerHTML` bindings.
4. **Performance & Bundle Hygiene (`STD-ANG-002 R4, R6`):** Check feature routes are lazy-loaded, heavy widgets consider `@defer`, and templates avoid impure method calls during change detection.
5. **Testing Discipline (`STD-ANG-002 R1–R3`):** Confirm tests assert accessible DOM behavior rather than private fields, mock HTTP via `HttpTestingController` with `httpTesting.verify()`, and use fake timers instead of real `setTimeout` delays.

## 3. Output Format

List findings by severity (`[blocking]`, `[suggestion]`, `[nit]`) with `file:line`, cited rule (e.g., `STD-ANG-001 R4`), runtime impact, and recommended code change.
