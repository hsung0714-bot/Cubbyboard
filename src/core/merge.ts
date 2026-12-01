import {
  UNSORTED_ID,
  makePreview,
  type BlockMeta,
  type ConversationLayout,
  type RenderedQuestion,
} from './model';
import { orderBetween } from './order';

export interface MergeResult {
  layout: ConversationLayout;
  /** 새로 생긴 블록 ID */
  added: string[];
  /** 저장이 필요한 변경이 있었는지 */
  changed: boolean;
}

/**
 * 규칙 2: 지금 렌더링된 질문 스냅샷을 저장된 배치에 합친다.
 * - 모르는 질문 → 새 블록을 만들어 미분류에 끼워 넣음(기존 블록 순서는 절대 안 바꿈)
 * - 아는 질문 → 위치·미리보기만 갱신, missing 해제. 그룹·순서는 그대로
 *
 * 가상화된 화면은 항상 "연속된 구간"만 렌더링한다는 전제를 쓴다.
 */
export function mergeSnapshot(
  layout: ConversationLayout,
  snapshot: RenderedQuestion[],
  now: number,
): MergeResult {
  if (snapshot.length === 0) return { layout, added: [], changed: false };

  const items = [...snapshot].sort((a, b) => a.pos - b.pos);
  const existing = layout.blocks; // 병합 전 블록 (이웃 찾기 기준)
  const existingOrders = Object.values(existing)
    .map((b) => b.order)
    .sort((a, b) => a - b);

  const blocks: Record<string, BlockMeta> = { ...existing };
  const added: string[] = [];
  let changed = false;

  // 스냅샷 맨 앞이 새 질문일 때의 "앞 이웃" 구하기
  let prevOrder: number | undefined = initialPrevOrder(items, existing, existingOrders);

  for (let i = 0; i < items.length; i++) {
    const q = items[i]!;
    const known = existing[q.id];

    if (known) {
      const preview = makePreview(q.text) || known.preview;
      if (known.approxPos !== q.pos || known.preview !== preview || known.missing) {
        blocks[q.id] = { ...known, approxPos: q.pos, preview, missing: false };
        changed = true;
      }
      prevOrder = known.order;
      continue;
    }

    // 새 질문: 오른쪽에서 가장 가까운 "기존" 블록, 없으면 prevOrder보다 큰 가장 작은 기존 순서
    const nextOrder = nextKnownOrder(items, i, existing) ?? smallestAbove(existingOrders, prevOrder);
    const order = orderBetween(prevOrder, nextOrder);
    blocks[q.id] = {
      id: q.id,
      order,
      approxPos: q.pos,
      preview: makePreview(q.text),
      pinned: false,
    };
    added.push(q.id);
    prevOrder = order;
    changed = true;
  }

  if (!changed) return { layout, added, changed };

  const groups = added.length ? insertIntoUnsorted(layout, blocks, added) : layout.groups;
  return { layout: { ...layout, groups, blocks, updatedAt: now }, added, changed };
}

/**
 * 규칙 3: 연속 구간 규칙으로 사라진 질문을 찾는다.
 * 렌더링된 질문 중 가장 앞과 가장 뒤 사이에 있어야 할 블록이 렌더링돼 있지 않으면 missing.
 * 주의: renderedIds는 반드시 "하나의 연속 구간"이어야 한다 → splitRuns로 나눈 뒤 구간별로 호출.
 */
export function inferMissing(layout: ConversationLayout, renderedIds: string[]): MergeResultLike {
  const rendered = new Set(renderedIds);
  const orders = renderedIds.map((id) => layout.blocks[id]?.order).filter((o): o is number => o !== undefined);
  if (orders.length < 2) return { layout, changed: false };

  const min = Math.min(...orders);
  const max = Math.max(...orders);
  let blocks: Record<string, BlockMeta> | null = null;

  for (const b of Object.values(layout.blocks)) {
    if (b.missing || rendered.has(b.id)) continue;
    if (b.order > min && b.order < max) {
      blocks ??= { ...layout.blocks };
      blocks[b.id] = { ...b, missing: true };
    }
  }
  if (!blocks) return { layout, changed: false };
  return { layout: { ...layout, blocks }, changed: true };
}

/**
 * 렌더링된 질문을 연속 구간(run)별로 묶는다. 구간 판단은 어댑터가 DOM을 보고 한다.
 * 가상화된 사이트는 화면 근처 말고도 일부 메시지(예: 마지막 턴)를 항상 그려둘 수 있어서,
 * 연속 구간 규칙(missing 판정, 이웃 기반 순서)은 반드시 구간 안에서만 적용해야 한다.
 */
export function splitRuns(snapshot: RenderedQuestion[]): RenderedQuestion[][] {
  const byRun = new Map<number, RenderedQuestion[]>();
  for (const q of [...snapshot].sort((a, b) => a.pos - b.pos)) {
    const key = q.run ?? 0;
    const list = byRun.get(key);
    if (list) list.push(q);
    else byRun.set(key, [q]);
  }
  return [...byRun.values()];
}

/** 여러 구간을 차례로 병합하고, 구간마다 연속 구간 규칙으로 missing을 판정한다 */
export function mergeRuns(layout: ConversationLayout, runs: RenderedQuestion[][], now: number): MergeResult {
  let current = layout;
  const added: string[] = [];
  let changed = false;
  for (const run of runs) {
    const m = mergeSnapshot(current, run, now);
    added.push(...m.added);
    const miss = inferMissing(m.layout, run.map((q) => q.id));
    current = miss.layout;
    changed ||= m.changed || miss.changed;
  }
  return { layout: current, added, changed };
}

export interface MergeResultLike {
  layout: ConversationLayout;
  changed: boolean;
}

// ---------- 내부 도우미 ----------

function initialPrevOrder(
  items: RenderedQuestion[],
  existing: Record<string, BlockMeta>,
  existingOrders: number[],
): number | undefined {
  const first = items[0]!;
  if (existing[first.id]) return undefined; // 첫 항목이 기존이면 루프에서 처리

  // 스냅샷 안에 기존 블록이 있으면: 그 블록보다 작은 기존 순서 중 가장 큰 것
  const firstKnown = items.find((q) => existing[q.id]);
  if (firstKnown) return largestBelow(existingOrders, existing[firstKnown.id]!.order);

  // 스냅샷 전체가 처음 보는 구간: 저장된 대략 위치로 앞 이웃을 추정
  let best: BlockMeta | undefined;
  for (const b of Object.values(existing)) {
    if (b.approxPos === undefined || b.approxPos > first.pos) continue;
    if (!best || b.approxPos! > best.approxPos!) best = b;
  }
  if (best) return best.order;

  // 위치 정보가 있는 기존 블록이 전부 더 아래 → 그보다 앞(위쪽 지연 로딩, 맨 아래에서 열고 위로 간 경우)
  if (Object.values(existing).some((b) => b.approxPos !== undefined)) return undefined;

  // 위치 정보도 없으면: 기존 블록이 하나도 없을 때만 처음부터, 있으면 맨 뒤(새로 보낸 질문일 가능성)
  return existingOrders.length ? existingOrders[existingOrders.length - 1] : undefined;
}

function nextKnownOrder(
  items: RenderedQuestion[],
  from: number,
  existing: Record<string, BlockMeta>,
): number | undefined {
  for (let j = from + 1; j < items.length; j++) {
    const k = existing[items[j]!.id];
    if (k) return k.order;
  }
  return undefined;
}

function smallestAbove(sorted: number[], value: number | undefined): number | undefined {
  if (value === undefined) return sorted[0];
  return sorted.find((o) => o > value);
}

function largestBelow(sorted: number[], value: number): number | undefined {
  let result: number | undefined;
  for (const o of sorted) {
    if (o < value) result = o;
    else break;
  }
  return result;
}

/**
 * 새 블록을 미분류에 끼워 넣는다. 기존 미분류 블록 순서는 바꾸지 않고,
 * "미분류에서 자기보다 대화 순서가 앞선 블록 중 마지막 것" 바로 뒤에 넣는다(없으면 맨 앞).
 */
function insertIntoUnsorted(
  layout: ConversationLayout,
  blocks: Record<string, BlockMeta>,
  added: string[],
) {
  return layout.groups.map((g) => {
    if (g.id !== UNSORTED_ID) return g;
    const ids = [...g.blockIds];
    const sortedAdded = [...added].sort((a, b) => blocks[a]!.order - blocks[b]!.order);
    for (const id of sortedAdded) {
      const order = blocks[id]!.order;
      let insertAt = 0;
      for (let i = 0; i < ids.length; i++) {
        if ((blocks[ids[i]!]?.order ?? Infinity) < order) insertAt = i + 1;
      }
      ids.splice(insertAt, 0, id);
    }
    return { ...g, blockIds: ids };
  });
}
