/** 라이트·다크 배경 모두에서 구분되는 중간 톤 */
export const BLOCK_COLORS = [
  { name: '빨강', value: '#E5484D' },
  { name: '주황', value: '#F08C2E' },
  { name: '노랑', value: '#D9A400' },
  { name: '초록', value: '#30A46C' },
  { name: '파랑', value: '#3E8EE0' },
  { name: '보라', value: '#8E6CD8' },
];

/** 블록·그룹 메뉴의 색 견본 한 줄: "없음" + BLOCK_COLORS */
export function ColorSwatches({ value, onPick }: { value?: string; onPick: (color: string | undefined) => void }) {
  return (
    <div className="bn-swatches" role="group" aria-label="색">
      <button
        className={`bn-swatch is-none${value ? '' : ' is-selected'}`}
        aria-label="색 없음"
        aria-pressed={!value}
        title="없음"
        onClick={() => onPick(undefined)}
      />
      {BLOCK_COLORS.map((c) => (
        <button
          key={c.value}
          className={`bn-swatch${value === c.value ? ' is-selected' : ''}`}
          style={{ background: c.value }}
          aria-label={c.name}
          aria-pressed={value === c.value}
          title={c.name}
          onClick={() => onPick(c.value)}
        />
      ))}
    </div>
  );
}
