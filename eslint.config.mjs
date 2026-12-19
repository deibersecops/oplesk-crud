import js from '@eslint/js'
import tseslint from 'typescript-eslint'

export default tseslint.config(
  {
    ignores: ['node_modules/**', 'dist/**', 'coverage/**', '.vercel/**'],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ['**/*.ts'],
    rules: {
      // Soft delete: la regla del proyecto se aplica también en el editor y en CI.
      'no-restricted-syntax': [
        'error',
        {
          selector: "CallExpression[callee.property.name='delete']",
          message:
            'Soft delete: prohibido .delete(). Marca eliminado_en en lugar de borrar la fila.',
        },
        {
          selector: "CallExpression[callee.property.name='deleteMany']",
          message: 'Soft delete: prohibido deleteMany sobre usuarios.',
        },
      ],
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_' },
      ],
    },
  },
  {
    files: ['public/**/*.js'],
    languageOptions: {
      // La vista corre en el navegador: sin estas globals, no-undef la marcaría.
      globals: {
        confirm: 'readonly',
        document: 'readonly',
        fetch: 'readonly',
        URL: 'readonly',
        window: 'readonly',
      },
    },
  },
  {
    files: ['tests/**/*.ts'],
    rules: {
      // Los tests pueden preparar dobles de prueba sin ruido.
      '@typescript-eslint/no-non-null-assertion': 'off',
    },
  },
)
