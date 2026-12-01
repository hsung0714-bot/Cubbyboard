import { useEffect, type RefObject } from 'react';

/** ref 바깥을 누르면 닫기. Shadow DOM 안이라 document가 아니라 루트 노드에서 듣는다 */
export function useOutsideClose(ref: RefObject<HTMLElement | null>, active: boolean, close: () => void) {
  useEffect(() => {
    if (!active) return;
    const root = ref.current?.getRootNode() as Document | ShadowRoot | undefined;
    const onDown = (e: Event) => {
      if (!ref.current?.contains(e.target as Node)) close();
    };
    root?.addEventListener('pointerdown', onDown);
    return () => root?.removeEventListener('pointerdown', onDown);
  }, [active]);
}
