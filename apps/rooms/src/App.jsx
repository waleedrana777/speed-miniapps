import { useState, useEffect } from 'react';
import { anonAuth } from './supa';
import OnboardView from './onboard/OnboardView';
import RoomView from './room/RoomView';
import DonateButton from './ui/DonateButton';
import SettingsDrawer from './ui/SettingsDrawer';
import FounderNote from './ui/FounderNote';
import MissionNote from './ui/MissionNote';
import { useDevSettings, applyDevSettingsToDom } from './ui/devSettings';

export default function App() {
  const [myId, setMyId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [currentRoom, setCurrentRoom] = useState(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [devSettings] = useDevSettings();

  // Keep <html data-dev-*> attributes in sync so CSS can gate polish rules
  useEffect(() => {
    applyDevSettingsToDom(devSettings);
  }, [devSettings]);

  useEffect(() => {
    (async () => {
      try {
        const user = await anonAuth();
        setMyId(user?.id || crypto.randomUUID());
      } catch {
        setMyId(crypto.randomUUID());
      }
      setLoading(false);
    })();
  }, []);

  if (loading) return <div className="loader"><div className="spinner" /></div>;

  return (
    <>
      {currentRoom
        ? <RoomView myId={myId} room={currentRoom} onSwitchRoom={setCurrentRoom} />
        : <OnboardView onEnterRoom={setCurrentRoom} />}

      <button
        type="button"
        className="settings-btn"
        onClick={() => setSettingsOpen(true)}
        title="Settings"
        aria-label="Open settings"
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="12" r="3" />
          <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
        </svg>
      </button>
      <DonateButton />
      <FounderNote />

      <SettingsDrawer open={settingsOpen} onOpenChange={setSettingsOpen} />
    </>
  );
}
