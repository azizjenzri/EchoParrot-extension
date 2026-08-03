import type { VideoMetadata } from '../../types/youtube.types';
import { i18n } from '../../utils/i18n';

interface Props { meta: VideoMetadata }

function StatCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
      <span style={{ fontSize: 10, textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--dark-placeholder)' }}>
        {label}
      </span>
      <span style={{ fontSize: 14, fontWeight: 500, color: 'var(--dark-text)' }}>{value || '—'}</span>
    </div>
  );
}

export default function MetadataPanel({ meta }: Props) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div className="card">
        <span style={{ fontSize: 10, textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--dark-placeholder)' }}>
          {i18n.youtube.metaTitle()}
        </span>
        <p style={{ fontSize: 14, fontWeight: 600, marginTop: 4, color: 'var(--dark-text)' }}>{meta.title || '—'}</p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
        <StatCard label={i18n.youtube.metaChannel()} value={meta.channel} />
        <StatCard label={i18n.youtube.metaViews()} value={meta.views} />
        <StatCard label={i18n.youtube.metaDuration()} value={meta.duration} />
        <StatCard label={i18n.youtube.metaUploaded()} value={meta.uploadDate} />
      </div>

      <a
        href={meta.url}
        target="_blank"
        rel="noreferrer"
        className="card"
        style={{ display: 'flex', alignItems: 'center', gap: 8, textDecoration: 'none' }}
      >
        <span
          style={{
            fontSize: 12,
            color: 'var(--dark-placeholder)',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
          }}
        >
          {meta.url}
        </span>
      </a>
    </div>
  );
}
