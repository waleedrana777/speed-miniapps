// Dev-only toggles for A/B comparing polish zones.
// Persisted to localStorage. Not shown to end users — only exposed via the Settings drawer.
import { useState, useEffect, useCallback } from 'react';

const STORAGE_KEY = 'rooms_dev_settings';

export const DEFAULTS = {
  figmaCursor: true,
  centralNodePolish: true,
  notePinPolish: true,
  hookFollowups: true,
  cursorPolish: true,
};

export const TOGGLE_META = [
  { key: 'figmaCursor',       label: 'Figma cursor',              meta: 'Custom arrow pointer' },
  { key: 'centralNodePolish', label: 'Central node polish',       meta: 'Spring bounce + color pulse + particles' },
  { key: 'notePinPolish',     label: 'Note pin polish',           meta: 'Pastel cards + spring-in + hover lift' },
  { key: 'hookFollowups',     label: 'Hook watch-dial follow-ups',meta: 'Staggered secondary phrase per hook' },
  { key: 'cursorPolish',      label: 'Cursor + ghost polish',     meta: 'Playful micro-interactions' },
];

function read() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULTS };
    return { ...DEFAULTS, ...JSON.parse(raw) };
  } catch {
    return { ...DEFAULTS };
  }
}

function write(next) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  window.dispatchEvent(new CustomEvent('dev-settings-change', { detail: next }));
}

export function useDevSettings() {
  const [settings, setSettings] = useState(() => read());

  useEffect(() => {
    const handler = (e) => setSettings(e.detail);
    window.addEventListener('dev-settings-change', handler);
    return () => window.removeEventListener('dev-settings-change', handler);
  }, []);

  const toggle = useCallback((key) => {
    setSettings((prev) => {
      const next = { ...prev, [key]: !prev[key] };
      write(next);
      return next;
    });
  }, []);

  return [settings, toggle];
}

// Applies a `data-dev-*="1|0"` attribute on <html> so CSS can gate rules.
// Called once from App on mount and every time settings change.
export function applyDevSettingsToDom(settings) {
  const root = document.documentElement;
  Object.entries(settings).forEach(([key, val]) => {
    root.setAttribute(`data-dev-${kebab(key)}`, val ? '1' : '0');
  });
}

function kebab(s) {
  return s.replace(/[A-Z]/g, (c) => '-' + c.toLowerCase());
}
