import ReactDOM from 'react-dom/client';
import { defineContentScript } from 'wxt/utils/define-content-script';
import { createShadowRootUi } from 'wxt/utils/content-script-ui/shadow-root';
import { createController } from '../../src/runtime/controller';
import { App } from '../../src/ui/App';
import './style.css';

export default defineContentScript({
  matches: ['https://claude.ai/*', 'https://chatgpt.com/*', 'https://chat.openai.com/*', 'https://gemini.google.com/*'],
  cssInjectionMode: 'ui',

  async main(ctx) {
    const controller = createController(ctx);

    // Shadow DOM 안에 띄워서 사이트 CSS와 섞이지 않게 한다
    const ui = await createShadowRootUi(ctx, {
      name: 'cubby-board',
      position: 'inline',
      anchor: 'body',
      append: 'last',
      // 보드 안에서 타이핑할 때 사이트 단축키가 반응하지 않도록 키 이벤트를 막는다
      isolateEvents: true,
      onMount(container) {
        const root = ReactDOM.createRoot(container);
        root.render(<App controller={controller} />);
        return root;
      },
      onRemove(root) {
        root?.unmount();
      },
    });
    ui.mount();

    await controller.start();
  },
});
