// 사이트의 라이트/다크 모드를 따라간다.
// 사이트마다 표시 방식이 달라서(클래스, data 속성) 실제 배경색 밝기로 판단한다.

function parseRgb(color: string): [number, number, number, number] | null {
  const m = color.match(/rgba?\(([^)]+)\)/);
  if (!m) return null;
  const [r = 0, g = 0, b = 0, a = 1] = m[1]!.split(/[\s,/]+/).filter(Boolean).map(Number);
  return [r, g, b, a];
}

export function isPageDark(): boolean {
  for (const el of [document.body, document.documentElement]) {
    if (!el) continue;
    const rgb = parseRgb(getComputedStyle(el).backgroundColor);
    if (rgb && rgb[3] > 0) {
      const [r, g, b] = rgb;
      return 0.2126 * r + 0.7152 * g + 0.0722 * b < 128;
    }
  }
  return window.matchMedia('(prefers-color-scheme: dark)').matches;
}

export function watchTheme(cb: (dark: boolean) => void): () => void {
  let last = isPageDark();
  cb(last);
  const check = () => {
    const now = isPageDark();
    if (now !== last) cb((last = now));
  };
  const mo = new MutationObserver(check);
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ['class', 'data-mode', 'data-theme', 'style'] });
  if (document.body) mo.observe(document.body, { attributes: true, attributeFilter: ['class', 'style'] });
  const mq = window.matchMedia('(prefers-color-scheme: dark)');
  mq.addEventListener('change', check);
  return () => {
    mo.disconnect();
    mq.removeEventListener('change', check);
  };
}
