import { useMemo } from 'react';
import { useStore } from 'zustand';
import { appStore } from '../../runtime/state';
import { displayNumbers } from '../../core/order';
import { UNSORTED_ID } from '../../core/model';
import { BlockCard } from './BlockCard';

export function Board({ onJump }: { onJump: (id: string) => void }) {
  const layout = useStore(appStore, (s) => s.layout);
  const renderedIds = useStore(appStore, (s) => s.renderedIds);
  const jumpingId = useStore(appStore, (s) => s.jumpingId);

  const numbers = useMemo(() => (layout ? displayNumbers(layout.blocks) : new Map<string, number>()), [layout]);
  const rendered = useMemo(() => new Set(renderedIds), [renderedIds]);
  if (!layout) return null;

  return (
    <div className="bn-board">
      <div className="bn-columns">
        {layout.groups.map((group) => (
          <section key={group.id} className={`bn-column${group.id === UNSORTED_ID ? ' is-unsorted' : ''}`}>
            <header className="bn-column-head">
              <span className="bn-column-name">{group.name}</span>
              <span className="bn-column-count">{group.blockIds.length}</span>
            </header>
            <div className="bn-column-body">
              {group.blockIds.length === 0 && <div className="bn-column-empty">비어 있어요</div>}
              {group.blockIds.map((id) => {
                const block = layout.blocks[id];
                if (!block) return null;
                return (
                  <BlockCard
                    key={id}
                    block={block}
                    number={numbers.get(id) ?? 0}
                    onScreen={rendered.has(id)}
                    jumping={jumpingId === id}
                    onClick={() => onJump(id)}
                  />
                );
              })}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
