import { defineConfig } from 'vitest/config';

// core/는 DOM·크롬 API가 없는 순수 함수라 WXT 없이 그대로 테스트한다.
export default defineConfig({
  test: {
    include: ['tests/**/*.test.ts'],
    environment: 'node',
  },
});
