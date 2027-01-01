import { useState } from 'react';
import type { CookiePreferences } from '../types/cms';
import { Modal } from './Shared';
export function Consent({
  prefs,
  open,
  close,
  show,
  save,
}: {
  prefs: CookiePreferences;
  open: boolean;
  close: () => void;
  show: () => void;
  save: (a: boolean, b: boolean) => void;
}) {
  if (open) return <Preferences prefs={prefs} close={close} save={save} />;
  if (prefs.decidedAt) return null;
  return (
    <aside className="cookies" aria-label="Cookie options">
      <div className="wrap">
        <p>
          We use essential storage. Optional cookies help us measure visits and show ads.{' '}
          <button onClick={show}>Preferences</button>
        </p>
        <div className="actions">
          <button className="btn light" onClick={() => save(false, false)}>
            Reject optional
          </button>
          <button className="btn" onClick={() => save(true, true)}>
            Accept all
          </button>
        </div>
      </div>
    </aside>
  );
}
function Preferences({
  prefs,
  close,
  save,
}: {
  prefs: CookiePreferences;
  close: () => void;
  save: (a: boolean, b: boolean) => void;
}) {
  const [a, setA] = useState(prefs.analytics),
    [b, setB] = useState(prefs.advertising);
  return (
    <Modal label="Cookie preferences" close={close}>
      <div className="stack">
        <p>
          Essential storage keeps your choices, saved vehicles and sign-in working. You can change these
          options at any time.
        </p>
        <label className="boxrow">
          Analytics
          <input type="checkbox" checked={a} onChange={(e) => setA(e.target.checked)} />
        </label>
        <label className="boxrow">
          Advertising
          <input type="checkbox" checked={b} onChange={(e) => setB(e.target.checked)} />
        </label>
        <div className="actions">
          <button className="btn light" onClick={() => save(false, false)}>
            Reject optional
          </button>
          <button className="btn" onClick={() => save(a, b)}>
            Save preferences
          </button>
        </div>
      </div>
    </Modal>
  );
}
