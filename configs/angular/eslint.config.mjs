// AI-Standards Baseline Angular ESLint Flat Config
// Enforces STD-CODE-001, STD-CODE-002, STD-ANG-001, and STD-ANG-002.
// Consumer projects import/extend this config with @eslint/js, typescript-eslint, and angular-eslint.

export const aiStandardsAngularRules = {
  typescript: {
    '@typescript-eslint/no-explicit-any': 'error',
    '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
    '@typescript-eslint/explicit-function-return-type': ['warn', { allowExpressions: true }],
    '@typescript-eslint/no-floating-promises': 'error',
    '@angular-eslint/prefer-on-push-component-change-detection': 'error',
    '@angular-eslint/prefer-standalone': 'error',
    'no-console': ['error', { allow: ['warn', 'error'] }],
    'no-empty': ['error', { allowEmptyCatch: false }],
    'max-depth': ['warn', 3],
    'complexity': ['warn', 12],
  },
  template: {
    '@angular-eslint/template/prefer-control-flow': 'error',
    '@angular-eslint/template/use-track-by-function': 'error',
    '@angular-eslint/template/no-call-expression': 'warn',
    '@angular-eslint/template/no-negated-async': 'error',
  },
};

export default aiStandardsAngularRules;
