// AI-Standards Baseline Angular ESLint Flat Config Preset
// Targets supported Angular 21 LTS / 22 Active (standalone is default since Angular 19+).
// Enforces STD-CODE-001, STD-CODE-002, STD-ANG-001, STD-ANG-002, and STD-ANG-003.
// Consumer projects import and merge these rules with @eslint/js, typescript-eslint, and angular-eslint.

export const aiStandardsAngularRules = {
  typescript: {
    '@typescript-eslint/no-explicit-any': 'error',
    '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
    '@typescript-eslint/explicit-function-return-type': ['warn', { allowExpressions: true }],
    '@typescript-eslint/no-floating-promises': 'error',
    '@angular-eslint/prefer-on-push-component-change-detection': 'error',
    // Angular 19+/21/22: components are standalone by default; flags explicit `standalone: false`
    '@angular-eslint/prefer-standalone': 'error',
    'no-console': ['error', { allow: ['warn', 'error'] }],
    'no-empty': ['error', { allowEmptyCatch: false }],
    'no-eval': 'error',
    'no-implied-eval': 'error',
    'max-depth': ['warn', 3],
    'complexity': ['warn', 12],
    // Controlled DomSanitizer bypass governance (STD-ANG-003 R5):
    // Disallow ad-hoc bypassSecurityTrust* calls in general components/services;
    // disable this rule ONLY on the centrally reviewed sanitization allowlist module.
    'no-restricted-properties': [
      'error',
      {
        property: 'bypassSecurityTrustHtml',
        message: 'STD-ANG-003 R5: Route HTML sanitization through the reviewed centralized sanitizer allowlist.',
      },
      {
        property: 'bypassSecurityTrustScript',
        message: 'STD-ANG-003 R5: Direct script trust bypass requires explicit Security Guild allowlist approval.',
      },
      {
        property: 'bypassSecurityTrustUrl',
        message: 'STD-ANG-003 R5: Route URL trust bypass through the reviewed centralized sanitizer allowlist.',
      },
      {
        property: 'bypassSecurityTrustResourceUrl',
        message: 'STD-ANG-003 R5: Route resource URL bypass through the reviewed centralized sanitizer allowlist.',
      },
    ],
  },
  template: {
    '@angular-eslint/template/prefer-control-flow': 'error',
    '@angular-eslint/template/use-track-by-function': 'error',
    '@angular-eslint/template/no-call-expression': 'warn',
    '@angular-eslint/template/no-negated-async': 'error',
  },
};

export default aiStandardsAngularRules;
