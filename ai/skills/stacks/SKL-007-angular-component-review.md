---
id: SKL-007
name: angular-component-review
description: Reviews Angular 21/22 and TypeScript code across standalone-by-default OnPush discipline, SignalStore state, Typed Forms, routing/XSS security, testing, and npm lockfiles.
layer: stack
stacks:
  - angular
status: active
version: 1.1.0
standards_referenced:
  - STD-ANG-001
  - STD-ANG-002
  - STD-ANG-003
  - STD-SEC-001
  - STD-SEC-002
  - STD-TEST-002
inputs:
  - Angular components, stores, forms, interceptors, route guards, templates, tests, package.json/package-lock.json, or PR diff
outputs:
  - Prioritized Angular review findings tagged [blocking] / [suggestion] / [nit] citing STD-ANG-001..003
triggers:
  - review angular code
  - audit angular component
  - check angular state, security, and tests
owner: frontend-guild
---

# SKL-007: Angular & Strict TypeScript Review

## 1. Objective

Inspect Angular components, state stores, reactive forms, route guards, HTTP interceptors, tests, and npm builds against `STD-ANG-001`, `STD-ANG-002`, and `STD-ANG-003`.

## 2. Applicability & Prerequisites

- **Primary Agents:** `AGT-008` (`code-reviewer`), `AGT-006` (`security-reviewer` for `STD-ANG-003`); self-check by `AGT-004` (`frontend-developer`).
- **Version Context:** Reference `standards/stacks/VERSION-POLICY.md` (**Angular 21 LTS** / **Angular 22 Active**; Angular 20 and earlier EOL). Components are **standalone by default since Angular 19+**—do NOT flag omitted `standalone: true`; flag explicit `standalone: false` or new feature `NgModule`s.

## 3. Procedure

1. **Strict TypeScript & Component Architecture (`STD-ANG-001 R1–R3`):** Flag `any`, explicit `standalone: false`, missing `ChangeDetectionStrategy.OnPush`, smart/dumb mixing, and cross-feature internal imports.
2. **Reactivity & Control Flow (`STD-ANG-001 R4, R7`, `STD-ANG-002 R5`):** Flag unmanaged `.subscribe()` calls missing `takeUntilDestroyed()`, verify Signals/`computed()`/`async` pipe usage, and confirm `@for` tracks mutable collections by stable unique ID (not `$index`).
3. **State, Typed Forms & Routing Security (`STD-ANG-003 R1–R5`, `STD-ANG-001 R5–R6`):**
   - Check shared feature state exposes read-only signals via SignalStore/facades (no leaked `WritableSignal`).
   - Verify Typed Reactive Forms (`FormGroup<T>`) with RFC 9457 `422` field error mapping and functional `CanMatchFn`/`CanActivateFn` guards.
   - Flag refresh tokens or `Restricted` PII in `localStorage`/`sessionStorage`/URLs and secrets in `environment*.ts`.
   - Flag ad-hoc `DomSanitizer.bypassSecurityTrust*` outside a centrally reviewed, allowlisted sanitization wrapper (never blindly prohibit vetted allowlist wrappers per `STD-ANG-003 R5`).
4. **Testing, Performance & Build Reproducibility (`STD-ANG-002`, `STD-ANG-003 R6`):** Confirm accessible DOM queries (no private field assertions), `HttpTestingController` + `verify()`, fake timers (no real `setTimeout`), lazy routes + bundle budgets, committed `package-lock.json` + `npm ci`, and official Node/TS/RxJS matrix compatibility.

## 4. Output Contract

List findings by severity (`[blocking]`, `[suggestion]`, `[nit]`) with `file:line`, exact `STD-ANG-00X (Rn)` citation, runtime/security impact, and concrete fix.

## 5. Verification & Golden Test Scenarios

- **Positive scenario:** Angular 21 component omitting redundant `standalone: true` with `OnPush`, SignalStore readonly state, `CanMatchFn` guard, and `HttpTestingController.verify()` -> `APPROVE`.
- **Negative scenario:** `standalone: false` component + `localStorage.setItem('refresh_token', ...)` + direct `bypassSecurityTrustHtml(userInput)` -> `[blocking]` citing `STD-ANG-001 R2`, `STD-ANG-003 R4`, `STD-ANG-003 R5`.
