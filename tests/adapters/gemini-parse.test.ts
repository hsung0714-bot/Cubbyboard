import { describe, expect, it } from 'vitest';
import { geminiConversationId, geminiQuestionText } from '../../src/adapters/gemini-parse';

describe('geminiConversationId', () => {
  it('경로의 마지막 hex 세그먼트를 대화 ID로', () => {
    expect(geminiConversationId('/app/f4ce18bac3fdf535')).toBe('f4ce18bac3fdf535');
    expect(geminiConversationId('/app/f4ce18bac3fdf535/')).toBe('f4ce18bac3fdf535');
    expect(geminiConversationId('/u/1/app/0a1b2c3d4e5f6a7b')).toBe('0a1b2c3d4e5f6a7b');
    expect(geminiConversationId('/gem/coding-partner/0a1b2c3d4e5f6a7b')).toBe('0a1b2c3d4e5f6a7b');
    expect(geminiConversationId('/gem/9f8e7d6c5b4a/0a1b2c3d4e5f6a7b')).toBe('0a1b2c3d4e5f6a7b');
  });

  it('대화가 없는 화면은 null', () => {
    expect(geminiConversationId('/app')).toBeNull();
    expect(geminiConversationId('/u/1/app')).toBeNull();
    expect(geminiConversationId('/')).toBeNull();
    expect(geminiConversationId('/gem/coding-partner')).toBeNull();
    // Gem 화면의 Gem ID는 대화 ID가 아님
    expect(geminiConversationId('/gem/9f8e7d6c5b4a')).toBeNull();
  });
});

describe('geminiQuestionText', () => {
  it('줄을 이어 붙이고 숨김 문구를 뺀다', () => {
    expect(geminiQuestionText({ lines: ['말씀하신 내용 첫 줄', '둘째 줄'], hidden: ['말씀하신 내용'], files: [] })).toBe(
      '첫 줄\n둘째 줄',
    );
  });

  it('숨김 문구는 하나당 한 번만 빼서 사용자가 같은 말을 쓴 경우는 남긴다', () => {
    expect(geminiQuestionText({ lines: ['말씀하신 내용 말씀하신 내용이 뭐야'], hidden: ['말씀하신 내용'], files: [] })).toBe(
      '말씀하신 내용이 뭐야',
    );
  });

  it('텍스트 없이 파일만 보낸 질문은 📎 파일명', () => {
    expect(geminiQuestionText({ lines: [], hidden: ['말씀하신 내용'], files: ['report.pdf'] })).toBe('📎 report.pdf');
    expect(geminiQuestionText({ lines: ['  '], hidden: [], files: ['a.png', ' b.png '] })).toBe('📎 a.png, b.png');
  });

  it('텍스트가 있으면 파일 이름은 붙이지 않는다', () => {
    expect(geminiQuestionText({ lines: ['요약해줘'], hidden: [], files: ['report.pdf'] })).toBe('요약해줘');
  });

  it('아무것도 없으면 빈 문자열', () => {
    expect(geminiQuestionText({ lines: [], hidden: [], files: [] })).toBe('');
  });
});
