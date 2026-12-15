import js from '@eslint/js';
import boundaries from 'eslint-plugin-boundaries';
import reactHooks from 'eslint-plugin-react-hooks';
import globals from 'globals';
import tseslint from 'typescript-eslint';

export default tseslint.config(
  { ignores: ['dist', 'coverage', 'playwright-report', 'test-results'] },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ['**/*.{ts,tsx}'],
    languageOptions: { globals: { ...globals.browser, ...globals.node } },
    plugins: { 'react-hooks': reactHooks, boundaries },
    settings: {
      'import/resolver': { typescript: true },
      'boundaries/elements': [
        { type: 'core', pattern: 'src/core' },
        { type: 'module', pattern: 'src/modules/*', capture: ['name'] },
        { type: 'adapter', pattern: 'src/adapters/*', capture: ['name'] },
        { type: 'ui', pattern: 'src/ui' },
        { type: 'app', pattern: 'src/app' },
      ],
    },
    rules: {
      ...reactHooks.configs.recommended.rules,
      '@typescript-eslint/consistent-type-imports': 'error',
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_', destructuredArrayIgnorePattern: '^_' },
      ],
      // ui -> modules -> core. Never upward.
      'boundaries/dependencies': [
        'error',
        {
          default: 'disallow',
          policies: [
            { from: { element: { type: 'core' } }, allow: { to: { element: { type: 'core' } } } },
            {
              from: { element: { type: 'module' } },
              allow: { to: { element: { types: ['core', 'module'] } } },
            },
            // Adapters implement ports that core and modules declare (e.g. a range connector).
            {
              from: { element: { type: 'adapter' } },
              allow: { to: { element: { types: ['core', 'module', 'adapter'] } } },
            },
            {
              from: { element: { type: 'ui' } },
              allow: { to: { element: { types: ['core', 'module', 'ui'] } } },
            },
            {
              from: { element: { type: 'app' } },
              allow: { to: { element: { types: ['core', 'module', 'adapter', 'ui', 'app'] } } },
            },
          ],
        },
      ],
    },
  },
  {
    // core is framework free: it must run in Node and in any UI.
    files: ['src/core/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            { group: ['react', 'react-*', 'react/*'], message: 'core must stay framework free' },
          ],
        },
      ],
    },
  },
);
