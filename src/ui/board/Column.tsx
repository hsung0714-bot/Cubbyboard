import { useEffect, useRef, useState } from 'react';
import { SortableContext, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { UNSORTED_ID, type BlockMeta, type Group } from '../../core/model';
import { BlockCard } from './BlockCard';

export const colId = (groupId: string) => `col:${groupId}`;

export interface BlockView {
  blocks: Record<string, BlockMeta>;
  numbers: Map<string, number>;
  rendered: Set<string>;
  jumpingId: string | null;
  onJump: (id: string) => void;
}

interface Props {
  group: Group;
  view: BlockView;
  editing: boolean;
  onEdit: (editing: boolean) => void;
  onRename: (name: string) => void;
  onSort: () => void;
  onDelete: () => void;
}

export function Column({ group, view, editing, onEdit, onRename, onSort, onDelete }: Props) {
  const unsorted = group.id === UNSORTED_ID;
  const { setNodeRef, setActivatorNodeRef, attributes, listeners, transform, transition, isDragging } = useSortable({
    id: colId(group.id),
    data: { type: 'column', groupId: group.id },
    // 미분류는 끌 수 없지만 블록을 떨어뜨릴 곳으로는 남긴다
    disabled: { draggable: unsorted || editing, droppable: false },
  });

  return (
    <section
      ref={setNodeRef}
      className={['bn-column', unsorted && 'is-unsorted', isDragging && 'is-placeholder'].filter(Boolean).join(' ')}
      style={{ transform: CSS.Translate.toString(transform), transition }}
    >
      <ColumnHead
        group={group}
        editing={editing}
        onEdit={onEdit}
        onRename={onRename}
        onSort={onSort}
        onDelete={onDelete}
        handle={unsorted ? undefined : { ref: setActivatorNodeRef, ...attributes, ...listeners }}
      />
      <ColumnBody group={group} view={view} />
    </section>
  );
}

/** 드래그 미리보기(DragOverlay)에서도 쓰는 열 본문 */
export function ColumnBody({ group, view, sortable = true }: { group: Group; view: BlockView; sortable?: boolean }) {
  const cards = group.blockIds.map((id) => {
    const block = view.blocks[id];
    if (!block) return null;
    const props = {
      block,
      number: view.numbers.get(id) ?? 0,
      onScreen: view.rendered.has(id),
      jumping: view.jumpingId === id,
    };
    return sortable ? (
      <SortableBlock key={id} groupId={group.id} onClick={() => view.onJump(id)} {...props} />
    ) : (
      <BlockCard key={id} {...props} />
    );
  });

  return (
    <div className="bn-column-body">
      {group.blockIds.length === 0 && <div className="bn-column-empty">비어 있어요</div>}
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
}: { groupId: string; onClick: () => void } & Omit<Parameters<typeof BlockCard>[0], 'ref'>) {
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

interface HeadProps {
  group: Group;
  editing?: boolean;
  onEdit?: (editing: boolean) => void;
  onRename?: (name: string) => void;
  onSort?: () => void;
  onDelete?: () => void;
  /** 열을 끄는 손잡이 속성 (미분류는 없음) */
  handle?: Record<string, unknown> & { ref: (el: HTMLElement | null) => void };
}

export function ColumnHead({ group, editing, onEdit, onRename, onSort, onDelete, handle }: HeadProps) {
  const unsorted = group.id === UNSORTED_ID;
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  // 메뉴 밖을 누르면 닫기. Shadow DOM 안이라 document가 아니라 루트 노드에서 듣는다
  useEffect(() => {
    if (!menuOpen) return;
    const root = menuRef.current?.getRootNode() as Document | ShadowRoot | undefined;
    const onDown = (e: Event) => {
      if (!menuRef.current?.contains(e.target as Node)) setMenuOpen(false);
    };
    root?.addEventListener('pointerdown', onDown);
    return () => root?.removeEventListener('pointerdown', onDown);
  }, [menuOpen]);

  const pick = (fn?: () => void) => () => {
    setMenuOpen(false);
    fn?.();
  };

  return (
    <header className={`bn-column-head${handle ? ' is-draggable' : ''}`} {...handle}>
      {editing ? (
        <RenameInput initial={group.name} onDone={(name) => (name === null ? onEdit?.(false) : onRename?.(name))} />
      ) : (
        <span className="bn-column-name" onDoubleClick={unsorted ? undefined : () => onEdit?.(true)}>
          {group.name}
        </span>
      )}
      <span className="bn-column-count">{group.blockIds.length}</span>
      {onSort && (
        <div className="bn-menu-wrap" ref={menuRef}>
          <button
            className="bn-icon-btn bn-menu-btn"
            onClick={() => setMenuOpen((o) => !o)}
            aria-label={`${group.name} 메뉴`}
            aria-haspopup="menu"
            aria-expanded={menuOpen}
          >
            ⋯
          </button>
          {menuOpen && (
            <div className="bn-menu" role="menu">
              {!unsorted && (
                <button role="menuitem" onClick={pick(() => onEdit?.(true))}>
                  이름 바꾸기
                </button>
              )}
              <button role="menuitem" onClick={pick(onSort)}>
                대화 순서로 정렬
              </button>
              {!unsorted && (
                <button role="menuitem" className="is-danger" onClick={pick(onDelete)}>
                  그룹 삭제
                </button>
              )}
            </div>
          )}
        </div>
      )}
    </header>
  );
}

/** Enter 저장, Esc 취소(null), 포커스가 빠지면 저장 */
function RenameInput({ initial, onDone }: { initial: string; onDone: (name: string | null) => void }) {
  const done = useRef(false);
  const finish = (name: string | null) => {
    if (done.current) return;
    done.current = true;
    onDone(name);
  };
  return (
    <input
      className="bn-rename"
      defaultValue={initial}
      autoFocus
      onFocus={(e) => e.currentTarget.select()}
      onKeyDown={(e) => {
        if (e.key === 'Enter') finish(e.currentTarget.value);
        else if (e.key === 'Escape') finish(null);
      }}
      onBlur={(e) => finish(e.currentTarget.value)}
      aria-label="그룹 이름"
    />
  );
}
