import type { BlockMeta } from '../../core/model';

interface Props {
  block: BlockMeta;
  number: number;
  /** 지금 채팅 화면(DOM)에 그려져 있는지 */
  onScreen: boolean;
  jumping: boolean;
  onClick: () => void;
}

export function BlockCard({ block, number, onScreen, jumping, onClick }: Props) {
  const title = block.customTitle || block.preview || '(빈 질문)';
  const cls = ['bn-block', block.missing && 'is-missing', jumping && 'is-jumping', onScreen && 'is-on-screen']
    .filter(Boolean)
    .join(' ');

  return (
    <button className={cls} onClick={onClick} title={block.missing ? '대화에서 사라진 질문이에요' : block.preview}>
      <span className="bn-block-meta">
        <span className="bn-dot" style={block.color ? { background: block.color } : undefined} />
        {number > 0 && <span className="bn-num">{number}</span>}
        {block.missing && <span className="bn-missing-label">사라짐</span>}
      </span>
      <span className="bn-block-title">{title}</span>
    </button>
  );
}
