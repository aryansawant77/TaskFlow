import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    // Download MongoDB Memory Server binary once before workers spawn
    globalSetup: ['./tests/globalSetup.js'],
    // Allow sufficient time for mongodb-memory-server binary startup/first-run setup
    hookTimeout: 180000,
    testTimeout: 30000,
  },
});
