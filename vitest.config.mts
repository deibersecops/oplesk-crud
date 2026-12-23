import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    environment: 'node',
    include: ['tests/**/*.test.ts'],
    clearMocks: true,
    restoreMocks: true,
    // Los tests no usan la base de datos real ni hacen red.
    testTimeout: 5000,
    // `lib/http/report.ts` solo inicializa Sentry con NODE_ENV distinto de 'test':
    // se fija aquí para que la suite nunca envíe eventos, aunque la máquina tenga
    // NODE_ENV o SENTRY_DSN exportados en la shell.
    env: { NODE_ENV: 'test' },
  },
})
