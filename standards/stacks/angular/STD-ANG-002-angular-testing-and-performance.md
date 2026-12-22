---
id: STD-ANG-002
title: Angular Testing, Performance, and Bundle Budgets
domain: testing
layer: stack
stacks:
  - angular
status: active
version: 1.1.0
severity: must
extends:
  - STD-TEST-001
  - STD-TEST-002
  - STD-API-001
applies_to:
  - angular
  - frontend
  - testing
  - performance
owner: frontend-guild
last_reviewed: 2026-12-22
enforcement_configs:
  - configs/angular/eslint.config.mjs
---

# STD-ANG-002: Angular Testing, Performance, and Bundle Budgets

## 1. Purpose & Context

Frontend regressions commonly arise from brittle DOM-structure tests, unhandled async HTTP/timer states, unoptimized list rendering, and unchecked JavaScript bundle bloat. This overlay defines objective testing and runtime performance rules for Angular apps.

## 2. Scope & Version Applicability

- **Applies to:** All Angular web applications, component libraries, and frontend CI pipelines.
- **Supported Versions (verified `2026-12-22`, see [VERSION-POLICY.md](../VERSION-POLICY.md)):**
  - **Active:** **Angular 22.x**; **LTS (Recommended Production Baseline):** **Angular 21.x**; **Unsupported / EOL:** Angular 20 and earlier.
- **Version-Sensitive Notes:** `@defer` and `@for (...; track ...)` are native built-in template syntax across all supported versions (Angular 21/22); Angular 21+ supports Vitest/Jest/Karma test runners—prefer modern headless runners with deterministic fake timers.
- **Out of scope:** Component architecture ([STD-ANG-001](STD-ANG-001-angular-architecture-and-reactivity.md)) and state/forms/security/build governance ([STD-ANG-003](STD-ANG-003-state-forms-security-and-build-governance.md)).

## 3. Rules

- **R1 (`MUST`):** Test components through observable user behavior and accessible DOM queries (role, label, visible text) rather than asserting private component fields or CSS implementation classes (adapting [STD-TEST-001](../../core/testing/STD-TEST-001-test-strategy-and-pyramid.md) R3).
- **R2 (`MUST`):** Intercept all HTTP calls in unit/component tests using `provideHttpClient()` + `provideHttpClientTesting()` + `HttpTestingController`, and invoke `httpTesting.verify()` in teardown to guarantee zero unexpected or leaked requests (adapting [STD-TEST-002](../../core/testing/STD-TEST-002-test-determinism-and-data-isolation.md) R6).
- **R3 (`MUST`):** Control asynchronous timers and clocks deterministically using virtual/fake timers (e.g., `vi.useFakeTimers()`, `jest.useFakeTimers()`, or `fakeAsync`/`tick`)—never use real `setTimeout` delays in unit tests (adapting [STD-TEST-002](../../core/testing/STD-TEST-002-test-determinism-and-data-isolation.md) R2, R3).
- **R4 (`MUST`):** Lazy-load feature routes via `loadChildren` / `loadComponent` and configure explicit initial and component-style **bundle budgets** in `angular.json` with error thresholds so CI fails on unintended bundle regressions.
- **R5 (`MUST`):** Provide stable unique keys in `@for (...; track item.id)`—never track mutable collections by `$index` when rows can be inserted, removed, or reordered.
- **R6 (`SHOULD`):** Use `@defer` for heavy below-the-fold widgets (charts, rich editors) and avoid calling impure methods inside templates during change detection (use `computed()` signals or pure pipes instead).
- **R7 (`SHOULD`):** Cover critical multi-page user journeys (authentication, submission, error recovery) with focused Playwright E2E tests backed by synthetic, deterministic fixtures.

## 4. Examples

### Good

```ts
it('renders validation error banner when API returns 422 Problem Details', () => {
  // Arrange: render component with provideHttpClientTesting()
  // Act: trigger submit, flush 422 application/problem+json via HttpTestingController
  // Assert: accessible role="alert" displays expected validation message
  // Teardown: httpTesting.verify()
});
```

### Bad

```ts
it('loads orders', async () => {
  await new Promise(r => setTimeout(r, 1500)); // Violates R3 (arbitrary real sleep)
  expect((component as any)._internalCache.length).toBe(2); // Violates R1 (private field assertion)
});
```

## 5. Verification & Enforcement

- **Automated / CI:** Headless unit/component tests in CI; `ng build --configuration=production` enforcing `angular.json` bundle budgets; ESLint template rules ([configs/angular/eslint.config.mjs](../../../configs/angular/eslint.config.mjs)) checking `@for` tracking and template call expressions; focused Playwright E2E smoke suite on PR/release.
- **Code Review / AI Check:** Verify `httpTesting.verify()`, absence of real `setTimeout` sleeps, lazy route definitions, stable `@for` `track` keys, and absence of private-field test assertions.
- **Acceptance Criteria:**
  - **PASS:** Component tests assert accessible DOM behavior (R1); HTTP tests use `HttpTestingController` + `verify()` (R2); async tests use deterministic fake timers (R3); feature routes are lazy-loaded and `angular.json` bundle budgets pass in CI (R4); all mutable `@for` loops track by stable unique ID (R5).
  - **FAIL:** Any real `setTimeout` sleep in unit tests, unverified HTTP test mocks, eager-loaded large feature bundles violating budget thresholds, or `@for` tracking a mutable list by `$index`.

## 6. References

- Extends: [STD-TEST-001](../../core/testing/STD-TEST-001-test-strategy-and-pyramid.md), [STD-TEST-002](../../core/testing/STD-TEST-002-test-determinism-and-data-isolation.md), [STD-API-001](../../core/api/STD-API-001-rest-design-and-versioning.md)
- Version Policy: [VERSION-POLICY.md](../VERSION-POLICY.md)
- Related Stack Standards: [STD-ANG-001](STD-ANG-001-angular-architecture-and-reactivity.md), [STD-ANG-003](STD-ANG-003-state-forms-security-and-build-governance.md)
- Enforcement Config: [configs/angular/eslint.config.mjs](../../../configs/angular/eslint.config.mjs)
- Official Sources: [Angular Testing Guide](https://angular.dev/guide/testing), [Angular Performance & Deferrable Views](https://angular.dev/guide/templates/defer), [Angular Version Compatibility](https://angular.dev/reference/versions)
