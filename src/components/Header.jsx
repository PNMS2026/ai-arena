import { Settings, Plus } from 'lucide-react';

export default function Header({ mode, setMode, onSettings, onNewChat, isProcessing }) {
  return (
    <header className="header">
      <div className="header-brand">
        <div>
          <div className="header-logo">AI Arena</div>
          <div className="header-subtitle">Powered by NVIDIA NIM • 10 Models</div>
        </div>
      </div>

      <div className="header-controls">
        <div className="mode-toggle">
          <button
            className={`mode-btn ${mode === 'quick' ? 'active' : ''}`}
            onClick={() => setMode('quick')}
            disabled={isProcessing}
          >
            ⚡ Quick
          </button>
          <button
            className={`mode-btn ${mode === 'extreme' ? 'active' : ''}`}
            onClick={() => setMode('extreme')}
            disabled={isProcessing}
          >
            🏟️ Extreme
          </button>
        </div>

        {onNewChat && (
          <button className="new-chat-btn" onClick={onNewChat} disabled={isProcessing}>
            <Plus size={12} style={{ marginRight: 4 }} />
            New Chat
          </button>
        )}

        <button className="icon-btn" onClick={onSettings} title="Settings">
          <Settings size={16} />
        </button>
      </div>
    </header>
  );
}
