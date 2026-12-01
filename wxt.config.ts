import { defineConfig } from 'wxt';

export default defineConfig({
  modules: ['@wxt-dev/module-react'],
  manifest: {
    // 이름·설명은 public/_locales/{ko,en}/messages.json. 설명은 스토어 요약으로도 쓰이니 132자 이내로 유지
    default_locale: 'en',
    name: '__MSG_extName__',
    description: '__MSG_extDescription__',
    // 권한은 최소로: 저장소만. 사이트 접근은 content script의 matches로 한정(claude.ai, chatgpt.com, gemini.google.com)
    permissions: ['storage'],
    action: {
      default_title: '__MSG_actionTitle__',
    },
    commands: {
      'toggle-board': {
        suggested_key: { default: 'Alt+B' },
        description: '__MSG_commandToggle__',
      },
    },
  },
});
