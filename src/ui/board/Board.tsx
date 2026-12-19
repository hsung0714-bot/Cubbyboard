import { useEffect, useMemo, useRef, useState } from 'react';
import { useStore } from 'zustand';
import {
  closestCenter,
  DndContext,
  DragOverlay,
  PointerSensor,
  pointerWithin,
  useSensor,
  useSensors,
  type Active,
  type CollisionDetection,
  type DragEndEvent,
  type DragOverEvent,
  type Over,
} from '@dnd-kit/core';
import { appStore } from '../../runtime/state';
import { useMessages } from '../useMessages';
import type { Controller } from '../../runtime/controller';
import { displayNumbers } from '../../core/order';
import { UNSORTED_ID, type ConversationLayout } from '../../core/model';
import {
  createGroup,
  deleteGroup,
  moveBlock,
  renameBlock,
  renameGroup,
  setBlockColor,
  setGroupColor,
  sortGroupByConversation,
  togglePin,
} from '../../core/layout-ops';
import { pinnedIds } from '../../core/query';
import { groupMoves, placeGroup, type GroupTarget } from '../../core/lanes';
import { dropAt, type DropLine, type LaneBox } from './lane-drop';
import { BlockCard } from './BlockCard';
import { cardProps, Column, ColumnBody, ColumnHead, colId, columnColor, type BlockView } from './Column';

type DragData = { type: 'block' | 'column'; groupId: string };
const dataOf = (x: Active | Over | null) => x?.data.current as DragData | undefined;
const groupOf = (l: ConversationLayout, blockId: string) => l.groups.find((g) => g.blockIds.includes(blockId));

/**
 * 블록이면: 포인터 아래 열을 찾고, 그 열 안에서 가장 가까운 블록(빈 열이면 열 자체).
 * 그룹(열)이면: 충돌 없음. 놓일 자리는 포인터 위치로 따로 계산한다(dropAt).
 */
const collision: CollisionDetection = (args) => {
  const containers = args.droppableContainers;
  if (dataOf(args.active)?.type === 'column') return [];
  const columns = containers.filter((c) => (c.data.current as DragData | undefined)?.type === 'column');
  const [col] = pointerWithin({ ...args, droppableContainers: columns });
  if (!col) return [];
  const groupId = (containers.find((c) => c.id === col.id)?.data.current as DragData).groupId;
  const blocks = containers.filter((c) => {
    const d = c.data.current as DragData | undefined;
    return d?.type === 'block' && d.groupId === groupId;
  });
  return blocks.length ? closestCenter({ ...args, droppableContainers: blocks }) : [col];
};

/** 레인·그룹 사각형을 화면 좌표로 잰다 */
function measureLanes(root: HTMLElement): LaneBox[] {
  return [...root.querySelectorAll<HTMLElement>(':scope > .bn-lane')].map((lane) => ({
    box: lane.getBoundingClientRect(),
    groups: [...lane.querySelectorAll<HTMLElement>(':scope > .bn-column')].map((col) => ({
      id: col.dataset.groupId!,
      box: col.getBoundingClientRect(),
    })),
  }));
}

/** 보드 스크롤 영역 안으로 el이 보이게. start면 왼쪽 위에 맞춘다 */
function revealInBoard(board: HTMLElement, el: Element, start = false) {
  const b = board.getBoundingClientRect();
  const r = el.getBoundingClientRect();
  const pad = 8;
  const delta = (lo: number, hi: number, min: number, max: number) =>
    start ? lo - min - pad : lo < min + pad ? lo - min - pad : hi > max - pad ? Math.min(hi - max + pad, lo - min - pad) : 0;
  const top = delta(r.top, r.bottom, b.top, b.bottom);
  const left = delta(r.left, r.right, b.left, b.right);
  if (top || left) board.scrollBy({ top, left, behavior: 'smooth' });
}

const USER_SCROLL_GRACE_MS = 1500;

interface Props {
  controller: Controller;
  /** 검색 중이면 맞는 블록 ID, 아니면 null */
  matches: Set<string> | null;
  /** 접힌 창의 그룹 칩을 눌렀을 때 그 열로 스크롤 (nonce로 같은 그룹 재요청 구분) */
  focusGroup: { id: string; nonce: number } | null;
  onFocusGroupDone: () => void;
}

export function Board({ controller, matches, focusGroup, onFocusGroupDone }: Props) {
  const m = useMessages();
  const layout = useStore(appStore, (s) => s.layout);
  const renderedIds = useStore(appStore, (s) => s.renderedIds);
  const jumpingId = useStore(appStore, (s) => s.jumpingId);
  const spyId = useStore(appStore, (s) => s.spyId);
  const scanning = useStore(appStore, (s) => s.scanProgress !== null);
  const boardRef = useRef<HTMLDivElement>(null);
  const userScrollAt = useRef(0);

  // 드래그 중엔 로컬 미리보기만 바꾸고, 드롭할 때 한 번 커밋한다
  const [preview, setPreview] = useState<ConversationLayout | null>(null);
  const [active, setActive] = useState<{ id: string; type: DragData['type'] } | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  // 그룹을 끄는 중 놓일 자리와 미리보기 선(.bn-columns 기준 좌표)
  const [drop, setDrop] = useState<{ target: GroupTarget; line: DropLine } | null>(null);
  const lanesRef = useRef<HTMLDivElement>(null);

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 5 } }));
  const numbers = useMemo(() => (layout ? displayNumbers(layout.blocks) : new Map<string, number>()), [layout]);
  const rendered = useMemo(() => new Set(renderedIds), [renderedIds]);
  const shown = preview ?? layout;

  // 스크롤 스파이: 표시된 블록이 보드 밖이면 보이게 (사용자가 보드를 스크롤 중이거나 드래그 중이면 안 함)
  useEffect(() => {
    const board = boardRef.current;
    if (!spyId || !board || active || focusGroup || Date.now() - userScrollAt.current < USER_SCROLL_GRACE_MS) return;
    const el = board.querySelector(`[data-block-id="${CSS.escape(spyId)}"]`);
    if (el) revealInBoard(board, el);
  }, [spyId]);

  useEffect(() => {
    const board = boardRef.current;
    const el = focusGroup && board?.querySelector(`[data-group-id="${CSS.escape(focusGroup.id)}"]`);
    if (board && el) revealInBoard(board, el, true);
    if (focusGroup) onFocusGroupDone();
  }, [focusGroup]);

  useEffect(() => {
    const root = lanesRef.current;
    const groupId = active?.type === 'column' ? active.id.slice(colId('').length) : null;
    if (!root || !groupId) return;
    const onMove = (e: PointerEvent) => {
      const found = dropAt(measureLanes(root), e.clientX, e.clientY);
      // 놓아도 그대로인 자리면 선을 숨긴다 (드래그 중 동기화로 배치가 바뀌어도 최신 배치로 판단)
      const current = appStore.getState().layout;
      if (!found || !current || placeGroup(current, groupId, found.target) === current) return setDrop(null);
      const r = root.getBoundingClientRect();
      setDrop({ target: found.target, line: { ...found.line, x: found.line.x - r.left, y: found.line.y - r.top } });
    };
    document.addEventListener('pointermove', onMove, true);
    return () => document.removeEventListener('pointermove', onMove, true);
  }, [active]);

  if (!layout || !shown) return null;

  const update = controller.updateLayout;
  const view: BlockView = {
    blocks: shown.blocks,
    numbers,
    rendered,
    jumpingId,
    spyId,
    matches,
    onJump: controller.jump,
    actionsFor: (id) => ({
      rename: (title) => update((l) => renameBlock(l, id, title)),
      setColor: (color) => update((l) => setBlockColor(l, id, color)),
      togglePin: () => update((l) => togglePin(l, id)),
    }),
  };
  const pinned = pinnedIds(shown);
  const markUserScroll = () => (userScrollAt.current = Date.now());

  function onDragOver({ active, over }: DragOverEvent) {
    const overData = dataOf(over);
    if (dataOf(active)?.type !== 'block' || !over || !overData) return;
    const id = String(active.id);
    setPreview((p) => {
      if (!p) return p;
      const from = groupOf(p, id);
      const to = p.groups.find((g) => g.id === overData.groupId);
      if (!from || !to || from === to) return p;
      const index = overData.type === 'block' ? to.blockIds.indexOf(String(over.id)) : to.blockIds.length;
      return moveBlock(p, id, to.id, index, p.updatedAt);
    });
  }

  function onDragEnd({ active, over }: DragEndEvent) {
    const p = preview;
    const data = dataOf(active);
    const overData = dataOf(over);
    setPreview(null);
    setActive(null);
    setDrop(null);
    if (data?.type === 'column') {
      if (drop) update((l) => placeGroup(l, data.groupId, drop.target));
      return;
    }
    if (!p || !over || !data || !overData) return;
    const id = String(active.id);
    const to = groupOf(p, id);
    if (!to) return;
    const overIndex = overData.type === 'block' ? to.blockIds.indexOf(String(over.id)) : -1;
    const index = overIndex >= 0 ? overIndex : to.blockIds.indexOf(id);
    update((l) => moveBlock(l, id, to.id, index));
  }

  function addGroup() {
    const id = `g-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
    update((l) => createGroup(l, m.newGroup, id));
    setEditingId(id);
  }

  const activeGroup = active?.type === 'column' ? shown.groups.find((g) => colId(g.id) === active.id) : undefined;
  const activeBlock = active?.type === 'block' ? shown.blocks[active.id] : undefined;

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={collision}
      onDragStart={(e) => {
        setPreview(layout);
        setActive({ id: String(e.active.id), type: dataOf(e.active)!.type });
      }}
      onDragOver={onDragOver}
      onDragEnd={onDragEnd}
      onDragCancel={() => {
        setPreview(null);
        setActive(null);
        setDrop(null);
      }}
    >
      {pinned.length > 0 && (
        <div className="bn-pinned" aria-label={m.pinned}>
          <span className="bn-pinned-label">{m.pinned}</span>
          {pinned.map((id) => {
            const b = shown.blocks[id]!;
            return (
              <button
                key={id}
                className={`bn-chip${b.missing ? ' is-missing' : ''}`}
                style={b.color ? { ['--bn-block-color' as string]: b.color } : undefined}
                title={b.preview}
                disabled={scanning}
                onClick={() => controller.jump(id)}
              >
                <span className="bn-dot" />
                {numbers.get(id) && <span className="bn-num">{numbers.get(id)}</span>}
                <span className="bn-chip-title">{b.customTitle || b.preview || m.emptyQuestion}</span>
              </button>
            );
          })}
        </div>
      )}
      <div
        ref={boardRef}
        className={`bn-board${scanning ? ' is-scanning' : ''}${matches ? ' is-searching' : ''}`}
        onWheel={markUserScroll}
        onPointerDown={markUserScroll}
        onTouchMove={markUserScroll}
        onKeyDown={markUserScroll}
      >
        <div className="bn-columns" ref={lanesRef}>
          {shown.lanes.map((lane, li) => (
            // 레인 = 세로 줄. 그룹이 여럿이면 각 그룹에 최대 높이를 주고 그룹 안에서 스크롤
            <div key={li} className={`bn-lane${lane.length > 1 ? ' is-multi' : ''}`} data-lane={li}>
              {lane.map((groupId) => {
                const group = shown.groups.find((g) => g.id === groupId)!;
                return (
                  <Column
                    key={group.id}
                    group={group}
                    view={view}
                    editing={editingId === group.id}
                    onEdit={(on) => setEditingId(on ? group.id : null)}
                    onRename={(name) => {
                      update((l) => renameGroup(l, group.id, name));
                      setEditingId(null);
                    }}
                    onSort={() => update((l) => sortGroupByConversation(l, group.id))}
                    onDelete={() => update((l) => deleteGroup(l, group.id))}
                    moves={Object.fromEntries(
                      Object.entries(groupMoves(shown.lanes, group.id)).map(([move, target]) => [
                        move,
                        () => update((l) => placeGroup(l, group.id, target)),
                      ]),
                    )}
                    onColor={(color) => update((l) => setGroupColor(l, group.id, color))}
                  />
                );
              })}
            </div>
          ))}
          <button className="bn-column bn-add-column" onClick={addGroup}>
            + {m.newGroup}
          </button>
          {drop && (
            <div
              className={`bn-drop-line is-${drop.line.dir}`}
              style={
                drop.line.dir === 'h'
                  ? { left: drop.line.x, top: drop.line.y, width: drop.line.length }
                  : { left: drop.line.x, top: drop.line.y, height: drop.line.length }
              }
              aria-hidden="true"
            />
          )}
        </div>
      </div>
      {/* 보드(Shadow root) 안에 렌더링해야 스타일이 유지된다. .bn-board 밖에 둬서 container 격리에 갇히지 않게 */}
      <DragOverlay>
        {activeBlock && (
          <BlockCard className="is-overlay" {...cardProps(view, activeBlock.id)} jumping={false} />
        )}
        {activeGroup && (
          <section
            className={`bn-column is-overlay${activeGroup.id === UNSORTED_ID ? ' is-unsorted' : ''} ${columnColor(activeGroup).className}`}
            style={columnColor(activeGroup).style}
          >
            <ColumnHead group={activeGroup} />
            <ColumnBody group={activeGroup} view={view} sortable={false} />
          </section>
        )}
      </DragOverlay>
    </DndContext>
  );
}
