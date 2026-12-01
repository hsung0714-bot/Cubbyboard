import type { RenderedQuestionEl } from '../adapters';

/**
 * 스크롤 스파이: 화면 중앙에 가장 가까운 질문을 알려준다.
 * 가상화로 요소가 사라졌다 다시 생기므로 동기화 때마다 track()으로 관찰 대상을 갱신한다.
 * IntersectionObserver는 질문이 화면에 들고 날 때 다시 계산하는 신호로 쓴다.
 */
export function createSpy(onChange: (blockId: string) => void) {
  const ids = new Map<Element, string>();
  const io = new IntersectionObserver(() => update());

  function track(rendered: RenderedQuestionEl[]) {
    for (const q of rendered) {
      if (ids.get(q.el) === q.id) continue;
      ids.set(q.el, q.id);
      io.observe(q.el);
    }
    for (const el of ids.keys()) {
      if (el.isConnected) continue;
      io.unobserve(el);
      ids.delete(el);
    }
  }

  function update() {
    const center = window.innerHeight / 2;
    let best: string | undefined;
    let bestDist = Infinity;
    for (const [el, id] of ids) {
      const r = el.getBoundingClientRect();
      if (r.height === 0) continue;
      // 긴 질문은 요소가 중앙을 덮고 있으면 거리 0
      const dist = center < r.top ? r.top - center : center > r.bottom ? center - r.bottom : 0;
      if (dist < bestDist) [best, bestDist] = [id, dist];
    }
    if (best) onChange(best);
  }

  return { track, update, stop: () => io.disconnect() };
}
