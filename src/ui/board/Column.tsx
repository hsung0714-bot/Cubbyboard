import { useRef, useState } from 'react';
import { useDraggable, useDroppable } from '@dnd-kit/core';
import { SortableContext, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { UNSORTED_ID, type BlockMeta, type Group } from '../../core/model';
import { BlockCard, type BlockActions } from './BlockCard';
import { useOutsideClose } from '../useOutsideClose';
import { RenameInput } from '../RenameInput';
import { ColorSwatches } from '../ColorSwatches';
import { useMessages } from '../useMessages';
import { groupLabel } from '../../core/i18n';
import type { GroupMove } from '../../core/lanes';

export const colId = (groupId: string) => `col:${groupId}`;

export interface BlockView {
  blocks: Record<string, BlockMeta>;
  numbers: Map<string, number>;
  rendered: Set<string>;
  jumpingId: string | null;
  spyId: string | null;
  /** 검색 중이면 맞는 블록 ID, 아니면 null */
  matches: Set<string> | null;
  onJump: (id: string) => void;
  actionsFor: (id: string) => BlockActions;
}

/** 카드 하나에 넘길 표시 속성 */
export function cardProps(view: BlockView, id: string) {
  return {
    block: view.blocks[id]!,
    number: view.numbers.get(id) ?? 0,
    onScreen: view.rendered.has(id),
    jumping: view.jumpingId === id,
    spy: view.spyId === id,
    match: view.matches ? view.matches.has(id) : undefined,
  };
}

interface Props {
  group: Group;
  view: BlockView;
  editing: boolean;
  onEdit: (editing: boolean) => void;
  onRename: (name: string) => void;
  onSort: () => void;
  onDelete: () => void;
  /** 메뉴에서 할 수 있는 이동만 들어 있다 */
  moves: Partial<Record<GroupMove, () => void>>;
  onColor: (color: string | undefined) => void;
}

/** 열(section)에 붙일 그룹 색 클래스·변수. 드래그 미리보기도 같이 쓴다 */
export function columnColor(group: Group) {
  return group.color
    ? { className: 'has-color', style: { ['--bn-group-color' as string]: group.color } }
    : { className: '', style: {} };
}

export function Column({ group, view, editing, onEdit, onRename, onSort, onDelete, moves, onColor }: Props) {
  const unsorted = group.id === UNSORTED_ID;
  // 그룹은 헤더로만 잡는다. 놓일 자리는 Board가 포인터 위치로 계산하고, droppable은 블록을 놓을 열로 쓴다
  const data = { type: 'column', groupId: group.id };
  const drag = useDraggable({ id: colId(group.id), data, disabled: editing });
  const drop = useDroppable({ id: colId(group.id), data });

  const color = columnColor(group);
  return (
    <section
      ref={(el) => {
        drag.setNodeRef(el);
        drop.setNodeRef(el);
      }}
      className={['bn-column', unsorted && 'is-unsorted', color.className, drag.isDragging && 'is-placeholder']
        .filter(Boolean)
        .join(' ')}
      data-group-id={group.id}
      style={color.style}
    >
      <ColumnHead
        group={group}
        editing={editing}
        onEdit={onEdit}
        onRename={onRename}
        onSort={onSort}
        onDelete={onDelete}
        moves={moves}
        onColor={onColor}
        handle={{ ref: drag.setActivatorNodeRef, ...drag.attributes, ...drag.listeners }}
      />
      <ColumnBody group={group} view={view} />
    </section>
  );
}

/** 드래그 미리보기(DragOverlay)에서도 쓰는 열 본문 */
export function ColumnBody({ group, view, sortable = true }: { group: Group; view: BlockView; sortable?: boolean }) {
  const m = useMessages();
  const cards = group.blockIds.map((id) => {
    if (!view.blocks[id]) return null;
    return sortable ? (
      <SortableBlock
        key={id}
        groupId={group.id}
        onJump={() => view.onJump(id)}
        actions={view.actionsFor(id)}
        {...cardProps(view, id)}
      />
    ) : (
      <BlockCard key={id} {...cardProps(view, id)} />
    );
  });

  return (
    <div className="bn-column-body">
      {group.blockIds.length === 0 && <div className="bn-column-empty">{m.groupEmpty}</div>}
      {sortable ? (
        <SortableContext items={group.blockIds} strategy={verticalListSortingStrategy}>
          {cards}
        </SortableContext>
      ) : (
        cards
      )}
    </div>
  );
}

function SortableBlock({
  groupId,
  ...props
}: { groupId: string } & Omit<Parameters<typeof BlockCard>[0], 'ref'>) {
  const { setNodeRef, attributes, listeners, transform, transition, isDragging } = useSortable({
    id: props.block.id,
    data: { type: 'block', groupId },
  });
  return (
    <BlockCard
      ref={setNodeRef}
      {...attributes}
      {...listeners}
      {...props}
      placeholder={isDragging}
      style={{ transform: CSS.Translate.toString(transform), transition }}
    />
  );
}

const MOVE_ITEMS: GroupMove[] = ['up', 'down', 'left', 'right', 'split'];

interface HeadProps {
  group: Group;
  editing?: boolean;
  onEdit?: (editing: boolean) => void;
  onRename?: (name: string) => void;
  onSort?: () => void;
  onDelete?: () => void;
  /** 없는 이동은 메뉴 항목을 숨긴다 */
  moves?: Partial<Record<GroupMove, () => void>>;
  onColor?: (color: string | undefined) => void;
  /** 열을 끄는 손잡이 속성 (드래그 미리보기엔 없음) */
  handle?: Record<string, unknown> & { ref: (el: HTMLElement | null) => void };
}

export function ColumnHead({ group, editing, onEdit, onRename, onSort, onDelete, moves = {}, onColor, handle }: HeadProps) {
  const unsorted = group.id === UNSORTED_ID;
  const m = useMessages();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  useOutsideClose(menuRef, menuOpen, () => setMenuOpen(false));

  const pick = (fn?: () => void) => () => {
    setMenuOpen(false);
    fn?.();
  };

  return (
    <header className={`bn-column-head${handle ? ' is-draggable' : ''}`} {...handle}>
      {handle && (
        <svg className="bn-col-grip" width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
          {[4, 8].map((cx) => [2.5, 6, 9.5].map((cy) => <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r="1" />))}
        </svg>
      )}
      {group.color && <span className="bn-column-dot" />}
      {editing ? (
        <RenameInput
          label={m.groupName}
          initial={group.name}
          onDone={(name) => (name === null ? onEdit?.(false) : onRename?.(name))}
        />
      ) : (
        <span className="bn-column-name" onDoubleClick={unsorted ? undefined : () => onEdit?.(true)}>
          {groupLabel(group, m)}
        </span>
      )}
      <span className="bn-column-count">{group.blockIds.length}</span>
      {onSort && (
        <div className="bn-menu-wrap" ref={menuRef}>
          <button
            className="bn-icon-btn bn-menu-btn"
            onClick={() => setMenuOpen((o) => !o)}
            aria-label={m.groupMenu(groupLabel(group, m))}
            aria-haspopup="menu"
            aria-expanded={menuOpen}
          >
            ⋯
          </button>
          {menuOpen && (
            <div className="bn-menu" role="menu">
              {/* 색은 눌러도 메뉴를 닫지 않아 바로 비교해 볼 수 있다 */}
              {onColor && <ColorSwatches value={group.color} onPick={onColor} />}
              {!unsorted && (
                <button role="menuitem" onClick={pick(() => onEdit?.(true))}>
                  {m.rename}
                </button>
              )}
              <button role="menuitem" onClick={pick(onSort)}>
                {m.sortByConversation}
              </button>
              {MOVE_ITEMS.map((move) =>
                moves[move] ? (
                  <button key={move} role="menuitem" onClick={pick(moves[move])}>
                    {m.moves[move]}
                  </button>
                ) : null,
              )}
              {!unsorted && (
                <button role="menuitem" className="is-danger" onClick={pick(onDelete)}>
                  {m.deleteGroup}
                </button>
              )}
            </div>
          )}
        </div>
      )}
    </header>
  );
}
