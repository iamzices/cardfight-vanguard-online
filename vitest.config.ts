import { defineConfig } from 'vitest/config';

export default defineConfig({
  // Some tests play whole matches, which takes a while on a busy machine.
  test: { include: ['tests/**/*.test.ts'], testTimeout: 20_000 },
});
