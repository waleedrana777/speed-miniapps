import { useState, useEffect } from 'react';

const DISMISS_KEY = 'rooms_founder_note_dismissed';

export default function FounderNote() {
  const [visible, setVisible] = useState(false);
  const [dismissed, setDismissed] = useState(
    () => localStorage.getItem(DISMISS_KEY) === '1'
  );

  // Slide in after a short delay so it doesn't compete with first-paint
  useEffect(() => {
    if (dismissed) return;
    const t = setTimeout(() => setVisible(true), 1500);
    return () => clearTimeout(t);
  }, [dismissed]);

  if (dismissed) return null;

  function dismiss() {
    setVisible(false);
    // Wait for slide-out then unmount + persist
    setTimeout(() => {
      localStorage.setItem(DISMISS_KEY, '1');
      setDismissed(true);
    }, 300);
  }

  return (
    <div className={`founder-note ${visible ? 'visible' : ''}`}>
      <button
        type="button"
        className="founder-note__close"
        onClick={dismiss}
        aria-label="Dismiss"
      >
        <svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
          <line x1="18" y1="6" x2="6" y2="18" />
          <line x1="6" y1="6" x2="18" y2="18" />
        </svg>
      </button>
      <div className="founder-note__emoji">🛵</div>
      <div className="founder-note__body">
        Made by a food delivery rider.<br /><br/>
        To match you costs server money $!
        <br/>Would love If you could donate to run communities ❤️.
      </div>
      <a
        href="https://github.com/sponsors"
        target="_blank"
        rel="noopener noreferrer"
        className="founder-note__cta"
      >
        Donate →
      </a>
    </div>
  );
}
