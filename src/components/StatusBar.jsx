export default function StatusBar({ mode, isProcessing, bossState, workingCount, doneCount, totalModels }) {
  return (
    <div className="status-bar">
      <div className="status-bar-left">
        <div className="status-indicator">
          <span className={`dot ${isProcessing ? 'yellow' : 'green'}`}></span>
          {isProcessing ? 'Processing...' : 'Ready'}
        </div>

        <span>
          Mode: {mode === 'quick' ? '⚡ Quick (3)' : '🏟️ Extreme (9)'}
        </span>

        {isProcessing && (
          <span>
            Models: {doneCount}/{totalModels} done • {workingCount} working
          </span>
        )}

        {bossState.status === 'evaluating' && (
          <span style={{ color: 'var(--gold)' }}>
            👑 Boss evaluating...
          </span>
        )}
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <span>NVIDIA NIM</span>
        <span style={{ color: 'var(--nvidia-green)' }}>●</span>
      </div>
    </div>
  );
}
