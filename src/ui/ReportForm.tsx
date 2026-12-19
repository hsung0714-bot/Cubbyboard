import { useState, type FormEvent } from 'react';
import { REPORT_ACCESS_KEY, reportContext, sendReport } from '../runtime/report';
import { useMessages } from './useMessages';

type Phase = 'editing' | 'sending' | 'sent' | 'failed';

/** 보드 안에서 쓰는 버그 제보 폼. 제출하면 개발자 이메일로 간다 */
export function ReportForm({ site, onClose }: { site: string; onClose: () => void }) {
  const m = useMessages();
  const [what, setWhat] = useState('');
  const [steps, setSteps] = useState('');
  const [reloadFixes, setReloadFixes] = useState(false);
  const [contact, setContact] = useState('');
  const [phase, setPhase] = useState<Phase>('editing');
  const ctx = reportContext(site);

  if (phase === 'sent') {
    return (
      <div className="bn-empty">
        <div className="bn-empty-title">{m.reportSent}</div>
        <div className="bn-empty-text">{m.reportThanks}</div>
        <div className="bn-empty-actions">
          <button className="bn-empty-button" onClick={onClose}>
            {m.close}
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
      <div className="bn-empty-title">{m.reportBug}</div>
      <p className="bn-report-note">{m.reportPrivacy}</p>
      <label className="bn-report-field">
        <span>{m.reportWhat}</span>
        <textarea
          value={what}
          onChange={(e) => setWhat(e.target.value)}
          placeholder={m.reportWhatHint}
          rows={3}
          required
          autoFocus
        />
      </label>
      <label className="bn-report-field">
        <span>{m.reportSteps}</span>
        <textarea
          value={steps}
          onChange={(e) => setSteps(e.target.value)}
          placeholder={m.reportStepsHint}
          rows={3}
        />
      </label>
      <label className="bn-report-check">
        <input type="checkbox" checked={reloadFixes} onChange={(e) => setReloadFixes(e.target.checked)} />
        {m.reportReloadFixes}
      </label>
      <label className="bn-report-field">
        <span>{m.reportEmail}</span>
        <input type="email" value={contact} onChange={(e) => setContact(e.target.value)} placeholder="you@example.com" />
      </label>
      <p className="bn-report-note">{m.reportContext(ctx.site, ctx.version)}</p>
      {phase === 'failed' && (
        <p className="bn-report-error" role="alert">
          {REPORT_ACCESS_KEY ? m.reportFailed : m.reportNoKey}
        </p>
      )}
      <div className="bn-empty-actions">
        <button type="button" className="bn-empty-button" onClick={onClose}>
          {m.cancel}
        </button>
        <button type="submit" className="bn-empty-button is-primary" disabled={!what.trim() || phase === 'sending'}>
          {phase === 'sending' ? m.sending : m.submit}
        </button>
      </div>
    </form>
  );
}
