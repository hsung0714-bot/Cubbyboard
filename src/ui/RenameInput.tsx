import { useRef } from 'react';

/** Enter 저장, Esc 취소(null), 포커스가 빠지면 저장 */
export function RenameInput({
  initial,
  onDone,
  label = '그룹 이름',
  className = 'bn-rename',
}: {
  initial: string;
  onDone: (name: string | null) => void;
  label?: string;
  className?: string;
}) {
  const done = useRef(false);
  const finish = (name: string | null) => {
    if (done.current) return;
    done.current = true;
    onDone(name);
  };
  return (
    <input
      className={className}
      defaultValue={initial}
      autoFocus
      onFocus={(e) => e.currentTarget.select()}
      onKeyDown={(e) => {
        if (e.key === 'Enter') finish(e.currentTarget.value);
        else if (e.key === 'Escape') finish(null);
      }}
      onBlur={(e) => finish(e.currentTarget.value)}
      aria-label={label}
    />
  );
}
