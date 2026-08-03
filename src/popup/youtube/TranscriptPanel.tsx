import { useMemo, useState } from 'react';
import type { TranscriptLine } from '../../types/youtube.types';
import { i18n } from '../../utils/i18n';

interface Props { transcript: TranscriptLine[]; translating?: boolean }

function fmt(s: number) {
  const m = Math.floor(s / 60), sec = Math.floor(s % 60);
  return `${m}:${sec.toString().padStart(2, '0')}`;
}

export default function TranscriptPanel({ transcript, translating }: Props) {
  const [search, setSearch] = useState('');
  const [copied, setCopied] = useState(false);

  const filtered = useMemo(
    () => (search ? transcript.filter((l) => l.text.toLowerCase().includes(search.toLowerCase())) : transcript),
    [transcript, search],
  );

  function copyAll() {
    navigator.clipboard.writeText(transcript.map((l) => l.text).join(' '));
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  if (!transcript.length) {
    return (
      <div className="flex-center" style={{ flexDirection: 'column', gap: 12, padding: '32px 0', textAlign: 'center' }}>
        <p style={{ fontSize: 12, color: 'var(--dark-placeholder)' }}>{i18n.youtube.noTranscript()}</p>
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      {translating && (
        <div className="card" style={{ fontSize: 11, color: 'var(--dark-placeholder)' }}>
          {i18n.youtube.translatingTranscript()}
        </div>
      )}
      <div className="flex-between">
        <span style={{ fontSize: 12, color: 'var(--dark-placeholder)' }}>
          {i18n.youtube.transcriptLines(transcript.length)}
        </span>
        <button onClick={copyAll} className="button button-transparent" style={{ fontSize: 12 }}>
          {copied ? `✓ ${i18n.youtube.copied()}` : i18n.youtube.copyAll()}
        </button>
      </div>

      <input
        type="text"
        placeholder={i18n.youtube.searchPlaceholder()}
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        className="input-field"
      />

      <div style={{ display: 'flex', flexDirection: 'column', gap: 2, maxHeight: 240, overflowY: 'auto' }}>
        {filtered.map((line, i) => (
          <div key={i} style={{ display: 'flex', gap: 12, padding: '6px 4px' }}>
            <span style={{ color: 'var(--dark-accent)', fontFamily: 'monospace', fontSize: 10, width: 32, flexShrink: 0 }}>
              {fmt(line.start)}
            </span>
            <span style={{ fontSize: 12, lineHeight: 1.5, color: 'var(--dark-text)' }}>{line.text}</span>
          </div>
        ))}
        {!filtered.length && (
          <p style={{ fontSize: 12, textAlign: 'center', padding: '24px 0', color: 'var(--dark-placeholder)' }}>
            {i18n.youtube.noResults()}
          </p>
        )}
      </div>
    </div>
  );
}
