import { useState, useEffect } from 'react';

const DISMISS_KEY = 'rooms_mission_note_dismissed';

export default function MissionNote() {
  const [visible, setVisible] = useState(false);
  const [dismissed, setDismissed] = useState(
    () => localStorage.getItem(DISMISS_KEY) === '1'
  );

  // Slide in shortly after first paint so the animation catches the eye
  useEffect(() => {
    if (dismissed) return;
    const t = setTimeout(() => setVisible(true), 400);
    return () => clearTimeout(t);
  }, [dismissed]);

  if (dismissed) return null;

  function dismiss() {
    setVisible(false);
    setTimeout(() => {
      localStorage.setItem(DISMISS_KEY, '1');
      setDismissed(true);
    }, 400);
  }

  return (
    <div className={`mission-note ${visible ? 'visible' : ''}`} role="status">
      <span className="mission-note__emoji">💛</span>
      <span className="mission-note__body">
        Make communities you love. Help people thrive and kill depression.&nbsp;
        <span className="mission-note__tagline">Loneliness is a thing of the past.</span>
      </span>
      <button
        type="button"
        className="mission-note__close"
        onClick={dismiss}
        aria-label="Dismiss"
      >
        <svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
          <line x1="18" y1="6" x2="6" y2="18" />
          <line x1="6" y1="6" x2="18" y2="18" />
        </svg>
      </button>
    </div>
  );
}
