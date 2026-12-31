import eslint from '@eslint/js';
import globals from 'globals';
import hooks from 'eslint-plugin-react-hooks';
import tseslint from 'typescript-eslint';

export default [
  { ignores: ['**/dist/**', '**/build/**', '**/generated/**', '**/coverage/**', '.ara-local/**', '.pnpm-store/**', 'docs/referensi/**'] },
  eslint.configs.recommended,
  ...tseslint.configs.recommended,
  { languageOptions: { globals: globals.node } },
  {
    files: ['api/**/*.js'],
    rules: { '@typescript-eslint/no-require-imports': 'off' },
  },
  // Pemeriksa membawa potongan kode yang dijalankan di dalam halaman.
  { files: ['tests/audit/**/*.mjs'], languageOptions: { globals: globals.browser } },
  {
    files: ['apps/web/src/**/*.{ts,tsx}'],
    languageOptions: { globals: globals.browser },
    plugins: { 'react-hooks': hooks },
    rules: {
      'react-hooks/rules-of-hooks': 'error',
      'react-hooks/exhaustive-deps': 'error',
    },
  },
];
