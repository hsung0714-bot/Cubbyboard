import { useState, type FormEvent } from 'react';
import { REPORT_ACCESS_KEY, reportContext, sendReport } from '../runtime/report';

type Phase = 'editing' | 'sending' | 'sent' | 'failed';

/** 보드 안에서 쓰는 버그 제보 폼. 제출하면 개발자 이메일로 간다 */
export function ReportForm({ site, onClose }: { site: string; onClose: () => void }) {
  const [what, setWhat] = useState('');
  const [steps, setSteps] = useState('');
  const [reloadFixes, setReloadFixes] = useState(false);
  const [contact, setContact] = useState('');
  const [phase, setPhase] = useState<Phase>('editing');
  const ctx = reportContext(site);

  if (phase === 'sent') {
    return (
      <div className="bn-empty">
        <div className="bn-empty-title">제보를 보냈어요</div>
        <div className="bn-empty-text">제보해주셔서 감사합니다. 빠르게 살펴보겠습니다.</div>
        <div className="bn-empty-actions">
          <button className="bn-empty-button" onClick={onClose}>
            닫기
          </button>
        </div>
      </div>
    );
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!what.trim() || phase === 'sending') return;
    setPhase('sending');
    const ok = await sendReport({ what: what.trim(), steps: steps.trim(), reloadFixes, contact: contact.trim(), site });
    setPhase(ok ? 'sent' : 'failed');
  }

  return (
    <form className="bn-report" onSubmit={submit}>
      <div className="bn-empty-title">버그 제보</div>
      <p className="bn-report-note">대화 내용은 개인 정보가 없는 부분만 적어 주세요.</p>
      <label className="bn-report-field">
        <span>어떤 오류가 발생했나요? *</span>
        <textarea
          value={what}
          onChange={(e) => setWhat(e.target.value)}
          placeholder="기대한 동작과 실제 동작을 적어 주세요"
          rows={3}
          required
          autoFocus
        />
      </label>
      <label className="bn-report-field">
        <span>해당 오류가 발생하는 경로</span>
        <textarea
          value={steps}
          onChange={(e) => setSteps(e.target.value)}
          placeholder={'1. txt파일을 업로드했는데 인식하지 못함\n2. 맨 위 블록을 클릭했는데 이동하지 않음 \n 등등'}
          rows={3}
        />
      </label>
      <label className="bn-report-check">
        <input type="checkbox" checked={reloadFixes} onChange={(e) => setReloadFixes(e.target.checked)} />
        새로고침하면 괜찮아집니다.
      </label>
      <label className="bn-report-field">
        <span>답장 받을 이메일 (선택)</span>
        <input type="email" value={contact} onChange={(e) => setContact(e.target.value)} placeholder="you@example.com" />
      </label>
      <p className="bn-report-note">
        함께 보내는 정보: 사이트({ctx.site}), Cubby 버전({ctx.version}), 브라우저 정보
      </p>
      {phase === 'failed' && (
        <p className="bn-report-error" role="alert">
          {REPORT_ACCESS_KEY
            ? '보내지 못했어요. 인터넷 연결을 확인하고 다시 시도해 주세요.'
            : '아직 전송 설정(Web3Forms 키)이 안 돼 있어서 보낼 수 없어요.'}
        </p>
      )}
      <div className="bn-empty-actions">
        <button type="button" className="bn-empty-button" onClick={onClose}>
          취소
        </button>
        <button type="submit" className="bn-empty-button is-primary" disabled={!what.trim() || phase === 'sending'}>
          {phase === 'sending' ? '보내는 중…' : '제출하기'}
        </button>
      </div>
    </form>
  );
}
