import { Drawer } from 'vaul';
import { useDevSettings, TOGGLE_META } from './devSettings';

export default function SettingsDrawer({ open, onOpenChange }) {
  const [settings, toggle] = useDevSettings();

  return (
    <Drawer.Root open={open} onOpenChange={onOpenChange}>
      <Drawer.Portal>
        <Drawer.Overlay className="drawer-overlay" />
        <Drawer.Content className="drawer-content">
          <div className="drawer-handle" />
          <div className="drawer-inner">
            <Drawer.Title className="drawer-title">Settings</Drawer.Title>
            <Drawer.Description className="drawer-subtitle">
              Dev-only toggles for A/B comparing polish zones
            </Drawer.Description>

            <div className="drawer-section-label">Dev toggles</div>
            <div className="drawer-section">
              {TOGGLE_META.map(({ key, label, meta }) => (
                <div key={key} className="drawer-row">
                  <div className="drawer-row-main">
                    <div className="drawer-row-title">{label}</div>
                    <div className="drawer-row-meta">{meta}</div>
                  </div>
                  <button
                    type="button"
                    className={`dev-switch ${settings[key] ? 'on' : 'off'}`}
                    onClick={() => toggle(key)}
                    role="switch"
                    aria-checked={settings[key]}
                    aria-label={label}
                  >
                    <span className="dev-switch__thumb" />
                  </button>
                </div>
              ))}
            </div>

            <div className="drawer-section-label">About</div>
            <div className="drawer-section">
              <div className="drawer-row">
                <div className="drawer-row-main">
                  <div className="drawer-row-title">rooms</div>
                  <div className="drawer-row-meta">collaborative canvas · anonymous sessions</div>
                </div>
              </div>
            </div>
          </div>
        </Drawer.Content>
      </Drawer.Portal>
    </Drawer.Root>
  );
}
