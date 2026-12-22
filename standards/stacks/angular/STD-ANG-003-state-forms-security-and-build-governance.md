---
id: STD-ANG-003
title: Angular State Management, Reactive Forms, Routing Security, and Build Governance
domain: security
layer: stack
stacks:
  - angular
status: active
version: 1.0.0
severity: must
extends:
  - STD-ARCH-001
  - STD-SEC-001
  - STD-SEC-002
  - STD-SEC-003
  - STD-SE-003
applies_to:
  - angular
  - typescript
  - state-management
  - forms
  - security
  - build
owner: frontend-guild
last_reviewed: 2026-12-22
enforcement_configs:
  - configs/angular/tsconfig.strict.json
  - configs/angular/eslint.config.mjs
---

# STD-ANG-003: Angular State Management, Reactive Forms, Routing Security, and Build Governance

## 1. Purpose & Context

Unstructured shared mutable state, untyped forms, insecure browser token storage, unreviewed HTML sanitizer bypasses, and unlocked npm installs cause brittle UIs, XSS compromises, and non-reproducible frontend builds. This overlay standardizes Angular state ownership, forms, routing security, and npm build governance.

## 2. Scope & Version Applicability

- **Applies to:** All Angular web applications and shared frontend libraries.
- **Supported Versions (verified `2026-12-22`, see [VERSION-POLICY.md](../VERSION-POLICY.md)):**
  - **Active:** **Angular 22.x** (Node `^22.22.3 || ^24.15.0 || ^26.0.0`, TypeScript `>=6.0.0 <6.1.0`, RxJS `^6.5.3 || ^7.4.0`).
  - **LTS (Recommended Production Baseline):** **Angular 21.x** (Node `^20.19.0 || ^22.12.0 || ^24.0.0`, TypeScript `>=5.9.0 <6.0.0`, RxJS `^6.5.3 || ^7.4.0`).
  - **Unsupported / EOL:** Angular 20 and earlier.
- **Out of scope:** Core component reactivity ([STD-ANG-001](STD-ANG-001-angular-architecture-and-reactivity.md)) and unit/E2E testing & bundle budgets ([STD-ANG-002](STD-ANG-002-angular-testing-and-performance.md)).

## 3. Rules

- **R1 (`MUST`):** Enforce explicit **state ownership** using Signals or NgRx SignalStore (adapting [STD-ARCH-001](../../core/architecture/STD-ARCH-001-modularity-and-dependency-boundaries.md)):
  - Keep ephemeral view state local to components (`signal()`, `computed()`, `linkedSignal()`).
  - Manage shared feature or cross-component state in dedicated feature stores (`signalStore` or signal-based facade services) exposing read-only signals (`Signal<T>`) and explicit mutation methods—never expose public `WritableSignal` instances for arbitrary external mutation.
- **R2 (`MUST`):** Build non-trivial forms with **Typed Reactive Forms** (`NonNullableFormBuilder` / `FormGroup<T>`), clear synchronous/asynchronous validators, and explicit mapping of backend RFC 9457 `422` field `errors` onto form controls (never trust frontend validation as a security boundary, per [STD-SEC-002](../../core/security/STD-SEC-002-input-validation-authn-authz-and-owasp.md) R2).
- **R3 (`MUST`):** Implement routing access checks using functional guards (`CanActivateFn` / `CanMatchFn`) for navigation UX while relying strictly on backend server-side authorization for security enforcement ([STD-SEC-002](../../core/security/STD-SEC-002-input-validation-authn-authz-and-owasp.md) R1). Use `CanMatchFn` to avoid loading unauthorized lazy feature bundles.
- **R4 (`MUST`):** Enforce **secure token and PII handling** in browser storage (adapting [STD-SEC-001](../../core/security/STD-SEC-001-secrets-and-configuration-security.md) R3, [STD-SEC-002](../../core/security/STD-SEC-002-input-validation-authn-authz-and-owasp.md) R4, and [STD-SEC-003](../../core/security/STD-SEC-003-data-privacy-pii-and-audit-logging.md) R2, R4):
  - Prefer a Backend-for-Frontend (BFF) issuing `HttpOnly; Secure; SameSite=Lax/Strict` cookies or OAuth2 Authorization Code + PKCE holding short-lived access tokens strictly in memory.
  - NEVER persist long-lived refresh tokens, privileged credentials, or unencrypted `Restricted` PII in `localStorage` or `sessionStorage`, and never place PII in Angular route query parameters (`STD-SEC-003 R8`).
- **R5 (`MUST`):** Enforce **CSP & controlled XSS governance** (adapting [STD-SEC-002](../../core/security/STD-SEC-002-input-validation-authn-authz-and-owasp.md) R3, R8):
  - Ship strict Content Security Policy (CSP) compatibility (no inline `<script>`, avoid `unsafe-eval`; support Angular `CSP_NONCE` where nonces are enforced).
  - Do NOT blindly ban all legitimate `DomSanitizer.bypassSecurityTrust*` usages; instead, **centralize any bypass** inside an audited security-sanitization utility (e.g., backed by DOMPurify or vetted allowlist), require explicit Security Guild review and documented justification for every allowlisted entry, and flag any direct unallowlisted `bypassSecurityTrust*` or raw `innerHTML` usage in ESLint/code review.
- **R6 (`MUST`):** Enforce **npm/Angular build reproducibility** (adapting [STD-SE-003](../../core/software-engineering/STD-SE-003-ci-cd-and-build-reproducibility.md) R2, R5):
  - Commit `package-lock.json` (or `pnpm-lock.yaml`) and run frozen installs (`npm ci` / `pnpm install --frozen-lockfile`) in CI.
  - Pin Node.js, Angular, TypeScript, and RxJS versions strictly within the official compatibility matrix ([VERSION-POLICY.md](../VERSION-POLICY.md)) via `engines` and `.nvmrc`/`.node-version`.
- **R7 (`SHOULD`):** Perform Angular major/minor upgrades via official `ng update` schematics and run `npm audit` / SCA gates continuously in CI ([STD-SEC-002](../../core/security/STD-SEC-002-input-validation-authn-authz-and-owasp.md) R6).

## 4. Examples

### Good

```ts
// Functional route guard preventing unauthorized lazy chunk loading (R3)
export const requireRoleGuard = (role: string): CanMatchFn => () => {
  const auth = inject(AuthStore);
  return auth.hasRole(role) ? true : inject(Router).createUrlTree(['/forbidden']);
};

// Centralized allowlisted sanitizer helper — never call bypassSecurityTrustHtml ad-hoc in components (R5)
export function renderSanitizedMarkdown(sanitizer: DomSanitizer, rawHtml: string): SafeHtml {
  const clean = DOMPurify.sanitize(rawHtml, { ALLOWED_TAGS: ['p', 'b', 'i', 'ul', 'li', 'a'] });
  // Reviewed allowlist wrapper (Security Ticket SEC-412)
  return sanitizer.bypassSecurityTrustHtml(clean);
}
```

### Bad

```ts
// Violates R4 (stores refresh token & PII in localStorage) & R5 (unreviewed direct XSS bypass)
localStorage.setItem('refresh_token', response.refreshToken);
this.trustedHtml = this.sanitizer.bypassSecurityTrustHtml(userSubmittedComment);
```

## 5. Verification & Enforcement

- **Automated / CI:** ESLint rules ([configs/angular/eslint.config.mjs](../../../configs/angular/eslint.config.mjs)) flagging direct `bypassSecurityTrust*` outside allowlisted sanitization modules and unsafe `innerHTML`; `npm ci` frozen lockfile check + Node/TS version check + `npm audit`/SCA in CI; unit tests verifying `CanMatchFn` guards and RFC 9457 form-error mapping.
- **Code Review / AI Check:** Verify readonly signal store boundaries, typed `FormGroup<T>`, absence of tokens/PII in `localStorage`/URLs, centralized allowlisted sanitizer usage, and committed lockfiles.
- **Acceptance Criteria:**
  - **PASS:** Shared feature state exposes read-only signals through a store/facade (R1); non-trivial forms use typed Reactive Forms with server error mapping (R2); protected routes use functional `CanMatchFn`/`CanActivateFn` guards (R3); zero refresh tokens or `Restricted` PII in `localStorage`/`sessionStorage`/URLs (R4); any `bypassSecurityTrust*` is centralized, sanitized, and documented on an explicit security allowlist (R5); `package-lock.json` is committed and CI runs `npm ci` within the official Angular 21/22 Node/TS/RxJS matrix (R6).
  - **FAIL:** Public mutable `WritableSignal` leaked globally, untyped forms on complex workflows, refresh token or PII in `localStorage`, unreviewed direct `bypassSecurityTrust*` in a component, or unlocked `npm install` in CI.

## 6. References

- Extends: [STD-ARCH-001](../../core/architecture/STD-ARCH-001-modularity-and-dependency-boundaries.md), [STD-SEC-001](../../core/security/STD-SEC-001-secrets-and-configuration-security.md), [STD-SEC-002](../../core/security/STD-SEC-002-input-validation-authn-authz-and-owasp.md), [STD-SEC-003](../../core/security/STD-SEC-003-data-privacy-pii-and-audit-logging.md), [STD-SE-003](../../core/software-engineering/STD-SE-003-ci-cd-and-build-reproducibility.md)
- Version Policy: [VERSION-POLICY.md](../VERSION-POLICY.md)
- Related Stack Standards: [STD-ANG-001](STD-ANG-001-angular-architecture-and-reactivity.md), [STD-ANG-002](STD-ANG-002-angular-testing-and-performance.md)
- Enforcement Configs: [configs/angular/tsconfig.strict.json](../../../configs/angular/tsconfig.strict.json), [configs/angular/eslint.config.mjs](../../../configs/angular/eslint.config.mjs)
- Official Sources: [Angular Security Guide](https://angular.dev/best-practices/security), [Angular Signals Guide](https://angular.dev/guide/signals), [Angular Typed Forms](https://angular.dev/guide/forms/typed-forms), [Angular Version Compatibility](https://angular.dev/reference/versions)
