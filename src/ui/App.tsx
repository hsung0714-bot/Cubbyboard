import { useStore } from 'zustand';
import { appStore } from '../runtime/state';
import type { Controller } from '../runtime/controller';
import { FloatingWindow } from './window/FloatingWindow';
import { Board } from './board/Board';
import { REPORT_URL } from './constants';

export function App({ controller }: { controller: Controller }) {
  const status = useStore(appStore, (s) => s.status);
  const dark = useStore(appStore, (s) => s.dark);
  const win = useStore(appStore, (s) => s.window);
  const layout = useStore(appStore, (s) => s.layout);
  const toast = useStore(appStore, (s) => s.toast);
  const scanProgress = useStore(appStore, (s) => s.scanProgress);

  if (status === 'unsupported') return null;
  const count = layout ? Object.keys(layout.blocks).length : 0;

  return (
    <div className="bn-root" data-theme={dark ? 'dark' : 'light'}>
      {win.open ? (
        <FloatingWindow
          state={win}
          count={count}
          onChange={controller.setWindow}
          onClose={() => controller.setWindow({ open: false })}
          actions={
            status === 'ready' &&
            (scanProgress === null ? (
              <button className="bn-text-btn" onClick={() => void controller.scanAll()} title="대화를 끝까지 훑어 모든 질문을 불러와요">
                전체 불러오기
              </button>
            ) : (
              <>
                <span className="bn-scan-progress" role="status">
                  불러오는 중 {Math.round(scanProgress * 100)}%
                </span>
                <button className="bn-text-btn" onClick={controller.cancelScan}>
                  취소
                </button>
              </>
            ))
          }
        >
          <Body status={status} controller={controller} />
          {toast && <div className="bn-toast" role="status">{toast}</div>}
        </FloatingWindow>
      ) : (
        <button className="bn-launcher" onClick={() => controller.setWindow({ open: true })} title="Cubby 열기 (Alt+B)">
          Cubby {count > 0 && <span className="bn-launcher-count">{count}</span>}
        </button>
      )}
    </div>
  );
}

function Body({ status, controller }: { status: string; controller: Controller }) {
  switch (status) {
    case 'no-conversation':
      return <Empty title="새 대화" text="질문을 보내면 여기에 블록이 생겨요." />;
    case 'waiting':
      return <Empty title="질문을 찾는 중…" text="대화가 로딩되면 블록이 나타나요." />;
    case 'not-found':
      return (
        <Empty
          title="질문을 찾지 못했어요"
          text="사이트 구조가 바뀐 것 같아요. 알려주시면 빠르게 고칠게요."
          action={REPORT_URL ? { label: '제보하기', href: REPORT_URL } : undefined}
        />
      );
    default:
      return <Board controller={controller} />;
  }
}

function Empty({ title, text, action }: { title: string; text: string; action?: { label: string; href: string } }) {
  return (
    <div className="bn-empty">
      <div className="bn-empty-title">{title}</div>
      <div className="bn-empty-text">{text}</div>
      {action && (
        <a className="bn-empty-action" href={action.href} target="_blank" rel="noreferrer">
          {action.label}
        </a>
      )}
    </div>
  );
}
