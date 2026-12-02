/** Cubby 마크. 원본은 design/mark.svg (모양을 바꾸면 둘 다 고친다). 라이트·다크 같은 색 */
const CELLS: [x: number, y: number, accent?: boolean][] = [
  [5, 5], [5, 13],
  [13, 5],
  [21, 5, true], [21, 13], [21, 21],
];

export function CubbyMark({ size }: { size: number }) {
  return (
    <svg className="bn-mark" width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
      {/* 흰 12% 테두리: 라이트에선 안 보이고 다크 배경에서만 경계를 살린다 */}
      <rect x="0.5" y="0.5" width="31" height="31" rx="8" fill="#26262A" stroke="rgba(255,255,255,0.12)" />
      {CELLS.map(([x, y, accent]) => (
        <rect key={`${x}-${y}`} x={x} y={y} width="6" height="6" rx="1.5" fill={accent ? '#F08C2E' : '#E9E7E1'} />
      ))}
    </svg>
  );
}
