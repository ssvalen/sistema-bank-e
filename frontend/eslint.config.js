import js from '@eslint/js';
import reactHooks from 'eslint-plugin-react-hooks';
import reactRefresh from 'eslint-plugin-react-refresh';
import { defineConfig, globalIgnores } from 'eslint/config';
import globals from 'globals';
import tseslint from 'typescript-eslint';

export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      js.configs.recommended,
      tseslint.configs.recommended,
      reactHooks.configs.flat.recommended,
      reactRefresh.configs.vite,
    ],
    languageOptions: { globals: globals.browser },
    rules: {
      'no-restricted-globals': ['error', 'localStorage'],
      'no-restricted-properties': ['error', { object: 'window', property: 'localStorage' }],
      'no-restricted-syntax': [
        'error',
        {
          selector: "JSXAttribute[name.name='dangerouslySetInnerHTML']",
          message: 'Prohibido porque permite inyectar HTML en la página.',
        },
      ],
    },
  },
  {
    // Único archivo que limpia lo que keycloak-js deja en localStorage.
    files: ['src/auth/loginState.ts'],
    rules: { 'no-restricted-globals': 'off' },
  },
]);
