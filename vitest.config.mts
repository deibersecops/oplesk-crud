import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    environment: 'node',
    include: ['tests/**/*.test.ts'],
    clearMocks: true,
    restoreMocks: true,
    // Los tests no usan la base de datos real ni hacen red.
    testTimeout: 5000,
  },
})
