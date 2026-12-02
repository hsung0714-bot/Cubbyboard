import { browser } from 'wxt/browser';

/**
 * Web3Forms 접근 키. 이 키에 연결된 이메일로 제보가 간다(이메일 주소는 코드에 넣지 않는다).
 * 저장소에 두지 않고 빌드할 때 `.env`의 WXT_REPORT_KEY로 넣는다(빌드 결과물에는 들어감).
 * 비어 있으면 제출이 실패로 표시된다.
 */
export const REPORT_ACCESS_KEY: string = import.meta.env.WXT_REPORT_KEY ?? '';
const ENDPOINT = 'https://api.web3forms.com/submit';

export interface Report {
  what: string;
  steps: string;
  reloadFixes: boolean;
  /** 답장 받을 이메일(선택) */
  contact: string;
  site: string;
}

/** 제보에 함께 붙는 정보 (폼에 그대로 보여준다) */
export function reportContext(site: string) {
  return { site, version: browser.runtime.getManifest().version, browser: navigator.userAgent };
}

/** 콘텐츠 스크립트 → 백그라운드. 사이트의 CSP를 피하려고 전송은 백그라운드가 한다 */
export async function sendReport(report: Report): Promise<boolean> {
  const res = await browser.runtime.sendMessage({ type: 'report', report }).catch(() => null);
  return res === true;
}

/** 백그라운드에서 실제 전송 */
export async function postReport(report: Report): Promise<boolean> {
  if (!REPORT_ACCESS_KEY) return false;
  const ctx = reportContext(report.site);
  const message = [
    `무슨 일이 있었나요?\n${report.what}`,
    `다시 일으키는 방법\n${report.steps || '(없음)'}`,
    `새로고침하면 괜찮아짐: ${report.reloadFixes ? '예' : '아니요'}`,
    `사이트: ${ctx.site}\nCubby 버전: ${ctx.version}\n브라우저: ${ctx.browser}`,
  ].join('\n\n');
  try {
    const res = await fetch(ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({
        access_key: REPORT_ACCESS_KEY,
        subject: `[Cubby 제보] ${report.what.slice(0, 40)}`,
        from_name: 'Cubby',
        ...(report.contact ? { replyto: report.contact } : {}),
        message,
      }),
    });
    const json = (await res.json().catch(() => null)) as { success?: boolean } | null;
    return res.ok && json?.success === true;
  } catch {
    return false;
  }
}
