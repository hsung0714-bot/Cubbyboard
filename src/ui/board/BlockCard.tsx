import { useEffect, useRef, useState, type HTMLAttributes, type MouseEvent, type Ref } from 'react';
import type { BlockMeta } from '../../core/model';
import { useOutsideClose } from '../useOutsideClose';
import { RenameInput } from '../RenameInput';

/** 라이트·다크 배경 모두에서 구분되는 중간 톤 */
export const BLOCK_COLORS = [
  { name: '빨강', value: '#E5484D' },
  { name: '주황', value: '#F08C2E' },
  { name: '노랑', value: '#D9A400' },
  { name: '초록', value: '#30A46C' },
  { name: '파랑', value: '#3E8EE0' },
  { name: '보라', value: '#8E6CD8' },
];

/** 한 번 클릭을 이동으로 확정하기까지 기다리는 시간 (그 안에 두 번째 클릭이 오면 제목 수정) */
const DOUBLE_CLICK_MS = 250;

export interface BlockActions {
  rename: (title: string) => void;
  setColor: (color: string | undefined) => void;
  togglePin: () => void;
}

interface Props extends HTMLAttributes<HTMLDivElement> {
  block: BlockMeta;
  number: number;
  /** 지금 채팅 화면(DOM)에 그려져 있는지 */
  onScreen: boolean;
  jumping: boolean;
  /** 드래그 중인 원본 자리 */
  placeholder?: boolean;
  /** 스크롤 스파이: 채팅 화면 중앙의 질문 */
  spy?: boolean;
  /** 검색 결과: true 강조, false 흐리게, undefined 검색 안 함 */
  match?: boolean;
  onJump?: () => void;
  /** 없으면 메뉴 없는 정적 카드(드래그 미리보기) */
  actions?: BlockActions;
  ref?: Ref<HTMLDivElement>;
}

export function BlockCard({
  block,
  number,
  onScreen,
  jumping,
  placeholder,
  spy,
  match,
  onJump,
  actions,
  className,
  style,
  ...rest
}: Props) {
  const [open, setOpen] = useState<'menu' | 'original' | null>(null);
  const [renaming, setRenaming] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  useOutsideClose(wrapRef, open !== null, () => setOpen(null));

  const clickTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(clickTimer.current), []);
  const startRename = () => {
    clearTimeout(clickTimer.current);
    setOpen(null);
    setRenaming(true);
  };
  // 한 번 클릭은 잠깐 기다렸다 이동, 더블클릭이면 이동하지 않고 제목 수정
  const onCardClick = (e: MouseEvent) => {
    if (renaming || !onJump) return;
    clearTimeout(clickTimer.current);
    if (!actions) return onJump();
    if (e.detail >= 2) return startRename();
    clickTimer.current = setTimeout(onJump, DOUBLE_CLICK_MS);
  };

  const title = block.customTitle || block.preview || '(빈 질문)';
  const cls = [
    'bn-block',
    block.missing && 'is-missing',
    jumping && 'is-jumping',
    onScreen && 'is-on-screen',
    placeholder && 'is-placeholder',
    spy && 'is-spy',
    match === true && 'is-match',
    match === false && 'is-dim',
    block.color && 'has-color',
    open && 'is-menu-open',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  const pick = (fn: () => void) => () => {
    setOpen(null);
    fn();
  };
  // 메뉴·입력창 안의 조작이 드래그·이동으로 번지지 않게
  const stop = { onPointerDown: (e: { stopPropagation(): void }) => e.stopPropagation(), onClick: (e: { stopPropagation(): void }) => e.stopPropagation() };

  return (
    <div
      {...rest}
      className={cls}
      data-block-id={block.id}
      style={{ ...style, ...(block.color ? { ['--bn-block-color' as string]: block.color } : null) }}
      title={
        open || renaming
          ? undefined
          : block.missing
            ? '대화에서 사라진 질문이에요'
            : block.customTitle
              ? `원래 질문: ${block.preview}`
              : block.preview
      }
      onClick={onCardClick}
      onKeyDown={(e) => {
        if (!renaming && (e.key === 'Enter' || e.key === ' ') && e.target === e.currentTarget) {
          e.preventDefault();
          onJump?.();
        }
      }}
      onContextMenu={
        actions &&
        ((e) => {
          // 사이트 기본 우클릭 메뉴 대신 블록 메뉴
          e.preventDefault();
          e.stopPropagation();
          setOpen('menu');
        })
      }
    >
      <span className="bn-block-meta">
        <span className="bn-dot" />
        {number > 0 && <span className="bn-num">{number}</span>}
        {block.pinned && (
          <span className="bn-pin-mark" aria-label="고정됨">
            ★
          </span>
        )}
        {block.customTitle && (
          <span className="bn-renamed-mark" aria-label="제목을 바꾼 블록">
            ✎
          </span>
        )}
        {block.missing && <span className="bn-missing-label">사라짐</span>}
      </span>
      {renaming ? (
        <span {...stop}>
          <RenameInput
            className="bn-rename bn-block-rename"
            label="블록 이름"
            initial={block.customTitle ?? block.preview}
            onDone={(name) => {
              setRenaming(false);
              // 빈 값이거나 원래 질문 그대로면 customTitle을 지운다
              if (name !== null) actions?.rename(name.trim() === block.preview ? '' : name);
            }}
          />
        </span>
      ) : (
        <span className="bn-block-title">{title}</span>
      )}

      {actions && (
        <div className="bn-block-menu-wrap" ref={wrapRef} {...stop}>
          <button className="bn-icon-btn bn-block-more" aria-label="제목 수정" title="제목 수정 (더블클릭)" onClick={startRename}>
            <svg width="11" height="11" viewBox="0 0 12 12" aria-hidden="true">
              <path
                d="M8.5 1.5l2 2L4 10H2V8z"
                stroke="currentColor"
                strokeWidth="1.3"
                fill="none"
                strokeLinejoin="round"
              />
            </svg>
          </button>
          <button
            className="bn-icon-btn bn-block-more"
            aria-label="블록 메뉴"
            aria-haspopup="menu"
            aria-expanded={open === 'menu'}
            onClick={() => setOpen((o) => (o === 'menu' ? null : 'menu'))}
          >
            ⋯
          </button>
          {open === 'menu' && (
            <div className="bn-menu" role="menu">
              <button role="menuitem" onClick={startRename}>
                이름 바꾸기
              </button>
              <div className="bn-swatches" role="group" aria-label="색">
                <button
                  className={`bn-swatch is-none${block.color ? '' : ' is-selected'}`}
                  aria-label="색 없음"
                  title="없음"
                  onClick={pick(() => actions.setColor(undefined))}
                />
                {BLOCK_COLORS.map((c) => (
                  <button
                    key={c.value}
                    className={`bn-swatch${block.color === c.value ? ' is-selected' : ''}`}
                    style={{ background: c.value }}
                    aria-label={c.name}
                    title={c.name}
                    onClick={pick(() => actions.setColor(c.value))}
                  />
                ))}
              </div>
              <button role="menuitem" onClick={pick(actions.togglePin)}>
                {block.pinned ? '핀 해제' : '핀 고정'}
              </button>
              {block.customTitle && (
                <button role="menuitem" onClick={() => setOpen('original')}>
                  원래 질문 보기
                </button>
              )}
            </div>
          )}
          {open === 'original' && (
            <div className="bn-tooltip" role="tooltip">
              {block.preview || '(빈 질문)'}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
