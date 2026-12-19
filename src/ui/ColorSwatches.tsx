import { useMessages } from './useMessages';

/** 라이트·다크 배경 모두에서 구분되는 중간 톤 */
export const BLOCK_COLORS = [
  { name: 'red', value: '#E5484D' },
  { name: 'orange', value: '#F08C2E' },
  { name: 'yellow', value: '#D9A400' },
  { name: 'green', value: '#30A46C' },
  { name: 'blue', value: '#3E8EE0' },
  { name: 'purple', value: '#8E6CD8' },
] as const;

/** 블록·그룹 메뉴의 색 견본 한 줄: "없음" + BLOCK_COLORS */
export function ColorSwatches({ value, onPick }: { value?: string; onPick: (color: string | undefined) => void }) {
  const m = useMessages();
  return (
    <div className="bn-swatches" role="group" aria-label={m.color}>
      <button
        className={`bn-swatch is-none${value ? '' : ' is-selected'}`}
        aria-label={m.noColor}
        aria-pressed={!value}
        title={m.none}
        onClick={() => onPick(undefined)}
      />
      {BLOCK_COLORS.map((c) => (
        <button
          key={c.value}
          className={`bn-swatch${value === c.value ? ' is-selected' : ''}`}
          style={{ background: c.value }}
          aria-label={m.colors[c.name]}
          aria-pressed={value === c.value}
          title={m.colors[c.name]}
          onClick={() => onPick(c.value)}
        />
      ))}
    </div>
  );
}
