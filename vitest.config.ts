import { configDefaults, defineConfig } from 'vitest/config';

export default defineConfig({
  // The browser tests in tests/e2e/ run with Playwright (npm run test:e2e), not Vitest.
  test: { exclude: [...configDefaults.exclude, 'tests/e2e/**'] },
});
