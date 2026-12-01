// 어댑터들이 같이 쓰는 DOM 도우미

export function findScrollParent(el: Element): HTMLElement {
  for (let c = el.parentElement; c; c = c.parentElement) {
    const { overflowY } = getComputedStyle(c);
    if (/(auto|scroll|overlay)/.test(overflowY) && c.scrollHeight > c.clientHeight) return c;
  }
  return (document.scrollingElement as HTMLElement) ?? document.documentElement;
}

/**
 * 레이아웃에 실제로 잡혀 있는 요소인지.
 * ChatGPT처럼 전에 연 대화 화면을 숨긴 채 DOM에 남겨두는 사이트가 있어서,
 * 숨겨진 화면(display:none 조상 등)의 질문·스크롤 컨테이너를 걸러낼 때 쓴다.
 */
export function isShown(el: Element): boolean {
  if (el.getClientRects().length === 0) return false;
  return el.checkVisibility?.() ?? true;
}

/** 셀렉터에 맞는 요소 중 화면에 보이는 첫 번째 */
export function firstShown<T extends Element = HTMLElement>(selector: string, root: ParentNode = document): T | null {
  for (const el of root.querySelectorAll<T>(selector)) if (isShown(el)) return el;
  return null;
}

/** 셀렉터에 맞는 요소 중 화면에 보이는 것만 */
export function allShown<T extends Element = HTMLElement>(selector: string, root: ParentNode = document): T[] {
  return [...root.querySelectorAll<T>(selector)].filter(isShown);
}

export function isDocumentScroller(el: HTMLElement): boolean {
  return el === document.scrollingElement || el === document.documentElement || el === document.body;
}

/** 스크롤 콘텐츠 기준 위치(px). 스크롤 위치와 무관하게 같은 요소면 같은 값 */
export function contentPos(el: Element, container: HTMLElement): number {
  const top = el.getBoundingClientRect().top;
  if (isDocumentScroller(container)) return Math.round(top + window.scrollY);
  return Math.round(top - container.getBoundingClientRect().top + container.scrollTop);
}

/** 지금 화면 한가운데의 콘텐츠 기준 위치(px) */
export function viewportCenterPos(container: HTMLElement): number {
  if (isDocumentScroller(container)) return window.scrollY + window.innerHeight / 2;
  return container.scrollTop + container.clientHeight / 2;
}

/** 이 이상 벌어져 있으면 사이에 안 그려진 메시지가 있다고 본다(px) */
export const CONTIGUOUS_GAP_PX = 80;

/** 다른 후보의 자손인 요소를 빼고 가장 바깥 요소만 남긴다 */
export function outermost<T extends Element>(els: T[]): T[] {
  const set = new Set<Element>(els);
  return els.filter((el) => {
    for (let p = el.parentElement; p; p = p.parentElement) if (set.has(p)) return false;
    return true;
  });
}

/**
 * 그려진 메시지 요소들을 화면 위치로 이어 붙여 연속 구간 번호를 매긴다.
 * 가상화 목록에서 안 그려진 메시지 자리는 빈 공간으로 남으므로, 빈틈이 크면 새 구간이다.
 */
export function turnRuns(turnEls: Element[]): Map<Element, number> {
  const items = turnEls
    .map((el) => ({ el, r: el.getBoundingClientRect() }))
    .filter((x) => x.r.height > 0)
    .sort((a, b) => a.r.top - b.r.top);
  const runs = new Map<Element, number>();
  let run = 0;
  let prevBottom: number | null = null;
  for (const { el, r } of items) {
    if (prevBottom !== null && r.top - prevBottom > CONTIGUOUS_GAP_PX) run++;
    runs.set(el, run);
    prevBottom = prevBottom === null ? r.bottom : Math.max(prevBottom, r.bottom);
  }
  return runs;
}

export function textOf(el: Element | null | undefined): string {
  return ((el as HTMLElement | null)?.innerText ?? el?.textContent ?? '').trim();
}
