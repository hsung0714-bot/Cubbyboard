// Gemini 어댑터의 DOM 없는 부분. 문자열만 다뤄서 테스트한다.

const HEX = /^[0-9a-f]{8,}$/i;

/**
 * 대화 ID = 경로의 마지막 hex 세그먼트. 예) /app/<id>, /u/1/app/<id>, /gem/<gem>/<id>
 * Gem 자체 화면(/gem/<gem>)의 Gem ID는 대화가 아니므로 제외한다.
 */
export function geminiConversationId(pathname: string): string | null {
  const segs = pathname.split('/').filter(Boolean);
  for (let i = segs.length - 1; i >= 0; i--) {
    if (!HEX.test(segs[i]!)) continue;
    return segs[i - 1] === 'gem' ? null : segs[i]!;
  }
  return null;
}

/**
 * 질문 텍스트 정리.
 * - lines: .query-text-line들의 텍스트
 * - hidden: 그 안의 화면 낭독기용 숨김 문구(.cdk-visually-hidden, 예: "말씀하신 내용"). 하나당 한 번씩 뺀다
 * - files: 첨부 파일 이름. 텍스트 없이 파일만 보낸 질문이면 "📎 파일명"
 */
export function geminiQuestionText(parts: { lines: string[]; hidden: string[]; files: string[] }): string {
  let text = parts.lines.join('\n');
  for (const h of parts.hidden) {
    const phrase = h.trim();
    if (phrase) text = text.replace(phrase, '');
  }
  text = text.trim();
  if (text) return text;
  const files = parts.files.map((f) => f.trim()).filter(Boolean);
  return files.length ? `📎 ${files.join(', ')}` : '';
}
