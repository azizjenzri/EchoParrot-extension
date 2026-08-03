import { useEffect, useState } from 'react';
import VideocamOutlinedIcon from '@mui/icons-material/VideocamOutlined';
import PublicOutlinedIcon from '@mui/icons-material/PublicOutlined';
import DialpadOutlinedIcon from '@mui/icons-material/DialpadOutlined';
import { i18n } from '../utils/i18n';

export type ChooserTarget = 'youtube' | 'scraper' | 'dialer';

interface Props {
  onSelect: (target: ChooserTarget) => void;
}

function ChoiceCard({
  icon,
  title,
  description,
  detected,
  onClick,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  detected?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className="card"
      style={{
        display: 'flex',
        alignItems: 'flex-start',
        gap: 12,
        width: '100%',
        textAlign: 'left',
        cursor: 'pointer',
        position: 'relative',
        border: '1px solid var(--dark-border)',
      }}
    >
      {detected && (
        <span
          style={{
            position: 'absolute',
            top: 10,
            right: 10,
            fontSize: 10,
            fontWeight: 600,
            padding: '3px 8px',
            borderRadius: 999,
            background: 'var(--dark-danger)',
            color: '#fff',
          }}
        >
          {i18n.chooser.detected()}
        </span>
      )}
      <div
        style={{
          width: 40,
          height: 40,
          borderRadius: 12,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: 'rgba(239, 68, 68, 0.15)',
          color: 'var(--dark-danger)',
          flexShrink: 0,
        }}
      >
        {icon}
      </div>
      <div style={{ minWidth: 0, paddingRight: detected ? 64 : 0 }}>
        <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--dark-text)', marginBottom: 4 }}>{title}</div>
        <div style={{ fontSize: 12, color: 'var(--dark-placeholder)', lineHeight: 1.4 }}>{description}</div>
      </div>
    </button>
  );
}

export default function FeatureChooser({ onSelect }: Props) {
  const [isYoutubeTab, setIsYoutubeTab] = useState(false);

  useEffect(() => {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      setIsYoutubeTab(!!tabs[0]?.url?.includes('youtube.com/watch'));
    });
  }, []);

  return (
    <div className="max-w-800 m-auto">
      <p style={{ textAlign: 'center', color: 'var(--dark-placeholder)', fontSize: 13, marginBottom: 16 }}>
        {i18n.chooser.title()}
      </p>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <ChoiceCard
          icon={<VideocamOutlinedIcon fontSize="small" />}
          title={i18n.chooser.videoTitle()}
          description={i18n.chooser.videoDesc()}
          detected={isYoutubeTab}
          onClick={() => onSelect('youtube')}
        />
        <ChoiceCard
          icon={<PublicOutlinedIcon fontSize="small" />}
          title={i18n.chooser.websiteTitle()}
          description={i18n.chooser.websiteDesc()}
          detected={!isYoutubeTab}
          onClick={() => onSelect('scraper')}
        />
        <ChoiceCard
          icon={<DialpadOutlinedIcon fontSize="small" />}
          title={i18n.chooser.dialerTitle()}
          description={i18n.chooser.dialerDesc()}
          onClick={() => onSelect('dialer')}
        />
      </div>
    </div>
  );
}
