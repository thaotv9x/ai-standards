---
id: STD-ANG-002
title: Angular Testing, Performance, and Bundle Budgets
domain: testing
layer: stack
stacks:
  - angular
status: active
version: 1.0.0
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
---

# STD-ANG-002: Angular Testing, Performance, and Bundle Budgets

## 1. Purpose & Context

Frontend regressions often arise from brittle DOM-structure tests, unhandled async HTTP/timer states, and unchecked JavaScript bundle bloat. This overlay establishes behavior-focused testing and runtime performance guardrails for Angular apps.

## 2. Scope

- **Applies to:** All Angular web applications, component libraries, and frontend CI pipelines.
- **Out of scope:** Core component coding and security conventions (`STD-ANG-001`).

## 3. Rules

- **R1 (`MUST`):** Test components through observable user behavior and accessible DOM queries (role, label, text) rather than asserting private component fields or CSS implementation classes (`STD-TEST-001 R3`).
- **R2 (`MUST`):** Intercept all HTTP requests in unit/component tests using Angular's `provideHttpClientTesting()` + `HttpTestingController` and call `httpTesting.verify()` after each test to ensure no unexpected or leaked requests occur (`STD-TEST-002 R6`).
- **R3 (`MUST`):** Control asynchronous timers and clocks deterministically (`fakeAsync`/`tick` or Jest/Vitest fake timers)—never use real `setTimeout` delays in unit tests (`STD-TEST-002 R2, R3`).
- **R4 (`MUST`):** Lazy-load feature routes via `loadChildren` / `loadComponent` and enforce initial & component-style **bundle budgets** in `angular.json` so CI fails on unintended bundle regressions.
- **R5 (`MUST`):** Provide stable unique keys in `@for (...; track item.id)`—never track mutable lists by `$index` when items can be reordered, inserted, or deleted.
- **R6 (`SHOULD`):** Use `@defer` for heavy below-the-fold widgets (charts, rich editors) and avoid calling impure functions inside templates that recalculate on every change detection cycle (use `computed()` signals or pure pipes instead).
- **R7 (`SHOULD`):** Cover critical multi-page user journeys (auth, checkout/submission, error recovery) with focused E2E tests (Playwright) backed by deterministic test fixtures.

## 4. Examples

### Good

```ts
it('displays validation message when API returns 422 Problem Details', () => {
  // Act: submit form, flush 422 application/problem+json via HttpTestingController
  // Assert: accessible alert element renders expected user message
  // Teardown: httpTesting.verify()
});
```

### Bad

```ts
it('loads orders', async () => {
  await new Promise(r => setTimeout(r, 1500)); // Flaky sleep (violates R3)
  expect((component as any)._internalCache.length).toBe(2); // Tests private internals (violates R1)
});
```

## 5. Verification & Enforcement

- **Automated / CI:** Run Angular unit/component tests headless in GitHub Actions; enforce `angular.json` production build budgets; run focused Playwright E2E smoke suite on PR/release.
- **Code Review / AI Check:** Verify `httpTesting.verify()`, absence of `setTimeout` sleeps, lazy route boundaries, valid `@for` `track` expressions, and absence of heavy template method calls.

## 6. References

- Extends: `STD-TEST-001`, `STD-TEST-002`, `STD-API-001`
- Related Stack Standards: `STD-ANG-001`
