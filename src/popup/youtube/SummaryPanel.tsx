import { useMemo, useState } from 'react';
import type { TranscriptLine } from '../../types/youtube.types';
import { i18n } from '../../utils/i18n';
import { summarizeTranscript } from './localSummary';

interface Props { transcript: TranscriptLine[] }

export default function SummaryPanel({ transcript }: Props) {
  const [copied, setCopied] = useState(false);
  const summary = useMemo(() => summarizeTranscript(transcript), [transcript]);

  function copySummary() {
    navigator.clipboard.writeText(summary);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  if (!summary) {
    return (
      <div className="flex-center" style={{ flexDirection: 'column', gap: 12, padding: '32px 0', textAlign: 'center' }}>
        <p style={{ fontSize: 12, color: 'var(--dark-placeholder)' }}>{i18n.youtube.noSummary()}</p>
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div className="flex-between">
        <span style={{ fontSize: 12, color: 'var(--dark-placeholder)' }} />
        <button onClick={copySummary} className="button button-transparent" style={{ fontSize: 12 }}>
          {copied ? `✓ ${i18n.youtube.copied()}` : i18n.youtube.copyAll()}
        </button>
      </div>
      <pre
        className="card"
        style={{ whiteSpace: 'pre-wrap', fontSize: 12, lineHeight: 1.6, color: 'var(--dark-text)', margin: 0 }}
      >
        {summary}
      </pre>
    </div>
  );
}
