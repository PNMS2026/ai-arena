import { useState } from 'react';

export default function SetupScreen({ onComplete }) {
  const [key1, setKey1] = useState('');
  const [key2, setKey2] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    if (!key1.trim()) return;
    setLoading(true);
    await onComplete(key1.trim(), key2.trim());
    setLoading(false);
  }

  return (
    <div className="setup-screen">
      <div className="setup-card">
        <div className="setup-icon">🏟️</div>
        <div className="setup-title">Welcome to AI Arena</div>
        <div className="setup-desc">
          Enter your NVIDIA NIM API keys to get started. Your keys are stored locally on this PC and never sent anywhere except NVIDIA's API.
        </div>

        <form onSubmit={handleSubmit}>
          <div className="setup-field">
            <label>API Key 1 (Required)</label>
            <input
              type="password"
              value={key1}
              onChange={e => setKey1(e.target.value)}
              placeholder="nvapi-..."
              required
            />
          </div>

          <div className="setup-field">
            <label>API Key 2 (Optional — for load balancing)</label>
            <input
              type="password"
              value={key2}
              onChange={e => setKey2(e.target.value)}
              placeholder="nvapi-..."
            />
          </div>

          <button
            className="btn btn-primary"
            type="submit"
            disabled={!key1.trim() || loading}
            style={{ width: '100%', marginTop: 8, padding: '12px 24px' }}
          >
            {loading ? 'Saving...' : '🚀 Launch AI Arena'}
          </button>
        </form>

        <div style={{ marginTop: 20, fontSize: 11, color: 'var(--text-muted)', lineHeight: 1.6 }}>
          Get your API key from{' '}
          <a href="https://build.nvidia.com/settings" target="_blank" rel="noopener" style={{ color: 'var(--nvidia-green)' }}>
            build.nvidia.com/settings
          </a>
        </div>
      </div>
    </div>
  );
}
