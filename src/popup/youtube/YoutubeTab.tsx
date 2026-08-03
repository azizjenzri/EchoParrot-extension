import { useEffect, useState } from 'react';
import type { VideoData } from '../../types/youtube.types';
import { i18n } from '../../utils/i18n';
import MetadataPanel from './MetadataPanel';
import TranscriptPanel from './TranscriptPanel';
import SummaryPanel from './SummaryPanel';

type ExtractState = 'idle' | 'extracting' | 'done';
type SubTab = 'info' | 'transcript' | 'summary';

interface Props { currentLanguage: string }

export default function YoutubeTab({ currentLanguage }: Props) {
  const [isYoutubeTab, setIsYoutubeTab] = useState<boolean | null>(null);
  const [state, setState] = useState<ExtractState>('idle');
  const [data, setData] = useState<VideoData | null>(null);
  const [error, setError] = useState('');
  const [subTab, setSubTab] = useState<SubTab>('info');
  const [translating, setTranslating] = useState(false);

  useEffect(() => {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      const url = tabs[0]?.url || '';
      setIsYoutubeTab(url.includes('youtube.com/watch'));
    });
  }, []);

  function startExtraction() {
    setState('extracting');
    setError('');
    chrome.runtime.sendMessage({ action: 'extractYoutubeData' }, (response) => {
      if (chrome.runtime.lastError || !response?.success) {
        setError(response?.error || i18n.youtube.connectError());
        setState('idle');
        return;
      }
      setData(response.data);
      setState('done');
      setSubTab('info');
    });
  }

  // Re-fetch the transcript translated into the current UI language whenever it
  // changes, but only once we already have extracted data to translate.
  useEffect(() => {
    if (state !== 'done') return;
    let cancelled = false;
    setTranslating(true);
    chrome.runtime.sendMessage({ action: 'fetchYoutubeTranscriptLang', lang: currentLanguage }, (response) => {
      setTranslating(false);
      if (cancelled || chrome.runtime.lastError || !response?.success || !response?.transcript?.length) return;
      setData((d) => (d ? { ...d, transcript: response.transcript } : d));
    });
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentLanguage]);

  if (isYoutubeTab === false) {
    return (
      <div className="flex-center" style={{ flexDirection: 'column', gap: 8, padding: '48px 0', textAlign: 'center' }}>
        <h3 style={{ color: 'var(--dark-text)' }}>{i18n.youtube.noVideoTitle()}</h3>
        <p style={{ fontSize: 12, color: 'var(--dark-placeholder)', whiteSpace: 'pre-line' }}>
          {i18n.youtube.noVideoBody()}
        </p>
      </div>
    );
  }

  return (
    <div className="max-w-800 m-auto">
      {state !== 'done' && (
        <div className="flex-center" style={{ flexDirection: 'column', gap: 12, padding: '24px 0' }}>
          <button onClick={startExtraction} className="button button-primary" disabled={state === 'extracting'}>
            {state === 'extracting' ? i18n.youtube.extracting() : i18n.youtube.extract()}
          </button>
          {error && <p style={{ fontSize: 12, color: 'var(--dark-danger)' }}>{error}</p>}
        </div>
      )}

      {state === 'done' && data && (
        <>
          <div className="flex-gap mb-20">
            <button onClick={() => setSubTab('info')} className={`tab-button ${subTab === 'info' ? 'active' : ''}`}>
              {i18n.youtube.infoTab()}
            </button>
            <button
              onClick={() => setSubTab('transcript')}
              className={`tab-button ${subTab === 'transcript' ? 'active' : ''}`}
            >
              {i18n.youtube.transcriptTab()}
            </button>
            <button
              onClick={() => setSubTab('summary')}
              className={`tab-button ${subTab === 'summary' ? 'active' : ''}`}
            >
              {i18n.youtube.summaryTab()}
            </button>
            <button onClick={startExtraction} className="button button-transparent" style={{ marginLeft: 'auto' }}>
              {i18n.youtube.extract()}
            </button>
          </div>
          {subTab === 'info' && <MetadataPanel meta={data.metadata} />}
          {subTab === 'transcript' && <TranscriptPanel transcript={data.transcript} translating={translating} />}
          {subTab === 'summary' && <SummaryPanel transcript={data.transcript} />}
        </>
      )}
    </div>
  );
}
