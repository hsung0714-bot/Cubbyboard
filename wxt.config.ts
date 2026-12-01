import { defineConfig } from 'wxt';

export default defineConfig({
  modules: ['@wxt-dev/module-react'],
  manifest: {
    name: 'AI 대화 블록 네비게이터',
    description: 'AI 채팅의 질문들을 블록으로 정리하고, 클릭하면 해당 질문으로 이동합니다.',
    // 권한은 최소로: 저장소만. 사이트 접근은 content script의 matches로 한정(claude.ai, chatgpt.com)
    permissions: ['storage'],
    action: {
      default_title: '블록 보드 열기/닫기',
    },
    commands: {
      'toggle-board': {
        suggested_key: { default: 'Alt+B' },
        description: '블록 보드 열기/닫기',
      },
    },
  },
});
