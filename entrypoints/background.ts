import { browser } from 'wxt/browser';
import { defineBackground } from 'wxt/utils/define-background';
import { postReport, type Report } from '../src/runtime/report';

// 백그라운드는 "창 열기/닫기" 신호 전달과, 사용자가 제출한 버그 제보 전송만 한다.
export default defineBackground(() => {
  const toggle = (tabId?: number) => {
    if (tabId === undefined) return;
    // 지원하지 않는 페이지에선 content script가 없어서 실패하는데, 무시해도 된다
    browser.tabs.sendMessage(tabId, { type: 'toggle-board' }).catch(() => {});
  };

  browser.action.onClicked.addListener((tab) => toggle(tab.id));

  browser.runtime.onMessage.addListener((msg: { type?: string; report?: Report }, _sender, sendResponse) => {
    if (msg?.type !== 'report' || !msg.report) return;
    void postReport(msg.report).then(sendResponse);
    return true; // 비동기 응답
  });

  browser.commands.onCommand.addListener(async (command) => {
    if (command !== 'toggle-board') return;
    const [tab] = await browser.tabs.query({ active: true, currentWindow: true });
    toggle(tab?.id);
  });
});
