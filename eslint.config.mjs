import js from '@eslint/js';
import tseslint from 'typescript-eslint';
import prettier from 'eslint-config-prettier';

export default tseslint.config(
  {
    ignores: ['**/node_modules/**', '**/dist/**', '**/.next/**', '**/.turbo/**', '**/coverage/**'],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    rules: {
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_' },
      ],
      '@typescript-eslint/consistent-type-imports': 'error',

      // Project.md §0.3: PII must never leak into stdout/stderr. Structured
      // logging goes through the redacting logger; console does not redact.
      'no-console': ['error', { allow: ['warn', 'error'] }],
    },
  },
  {
    // Config files and scripts run outside the app boundary.
    files: ['**/*.config.{js,mjs,ts}', '**/scripts/**'],
    rules: {
      'no-console': 'off',
    },
  },
  prettier,
);
