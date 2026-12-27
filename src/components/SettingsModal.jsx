import { useState, useEffect } from 'react';
import { X } from 'lucide-react';
import { nimClient } from '../services/nimClient';

export default function SettingsModal({ onSave, onClose, currentMode }) {
  const [key1, setKey1] = useState('');
  const [key2, setKey2] = useState('');
  const [mode, setMode] = useState(currentMode);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    // Load existing keys (masked)
    nimClient.loadConfig().then(config => {
      if (config.keyCount >= 1) setKey1('••••••••');
      if (config.keyCount >= 2) setKey2('••••••••');
    });
  }, []);

  async function handleSave(e) {
    e.preventDefault();
    setLoading(true);
    // Only send non-masked keys
    const k1 = key1.startsWith('••') ? '' : key1;
    const k2 = key2.startsWith('••') ? '' : key2;
    await onSave(k1 || undefined, k2 || undefined, mode);
    setLoading(false);
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h2>⚙️ Settings</h2>
          <button className="icon-btn" onClick={onClose}>
            <X size={16} />
          </button>
        </div>

        <form onSubmit={handleSave}>
          <div className="modal-field">
            <label className="modal-label">API Key 1</label>
            <input
              className="modal-input"
              type="password"
              value={key1}
              onChange={e => setKey1(e.target.value)}
              placeholder="nvapi-..."
            />
          </div>

          <div className="modal-field">
            <label className="modal-label">API Key 2 (Load Balancing)</label>
            <input
              className="modal-input"
              type="password"
              value={key2}
              onChange={e => setKey2(e.target.value)}
              placeholder="nvapi-..."
            />
          </div>

          <div className="modal-field">
            <label className="modal-label">Default Mode</label>
            <div className="mode-toggle" style={{ marginTop: 6, display: 'inline-flex' }}>
              <button
                type="button"
                className={`mode-btn ${mode === 'quick' ? 'active' : ''}`}
                onClick={() => setMode('quick')}
              >
                ⚡ Quick (3 models)
              </button>
              <button
                type="button"
                className={`mode-btn ${mode === 'extreme' ? 'active' : ''}`}
                onClick={() => setMode('extreme')}
              >
                🏟️ Extreme (9 models)
              </button>
            </div>
          </div>

          <div className="modal-actions">
            <button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading ? 'Saving...' : 'Save Settings'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
