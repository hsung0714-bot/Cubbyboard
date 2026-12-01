import type { ButtonHTMLAttributes, Ref } from 'react';
import type { BlockMeta } from '../../core/model';

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  block: BlockMeta;
  number: number;
  /** 지금 채팅 화면(DOM)에 그려져 있는지 */
  onScreen: boolean;
  jumping: boolean;
  /** 드래그 중인 원본 자리 */
  placeholder?: boolean;
  ref?: Ref<HTMLButtonElement>;
}

export function BlockCard({ block, number, onScreen, jumping, placeholder, className, ...rest }: Props) {
  const title = block.customTitle || block.preview || '(빈 질문)';
  const cls = [
    'bn-block',
    block.missing && 'is-missing',
    jumping && 'is-jumping',
    onScreen && 'is-on-screen',
    placeholder && 'is-placeholder',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <button {...rest} className={cls} title={block.missing ? '대화에서 사라진 질문이에요' : block.preview}>
      <span className="bn-block-meta">
        <span className="bn-dot" style={block.color ? { background: block.color } : undefined} />
        {number > 0 && <span className="bn-num">{number}</span>}
        {block.missing && <span className="bn-missing-label">사라짐</span>}
      </span>
      <span className="bn-block-title">{title}</span>
    </button>
  );
}
