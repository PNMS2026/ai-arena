export default function WorkerCard({ worker, state, evaluation }) {
  if (!state) {
    return (
      <div className="worker-card" style={{ '--worker-color': worker.color }}>
        <div className="worker-header">
          <div className="worker-info">
            <span className="worker-icon">{worker.icon}</span>
            <div>
              <div className="worker-name">{worker.name}</div>
              <div className="worker-provider">{worker.provider}</div>
            </div>
          </div>
          <div className="worker-status">
            <span className="status-dot"></span>
            Idle
          </div>
        </div>
        <div className="worker-response" style={{ color: 'var(--text-muted)', fontStyle: 'italic' }}>
          Waiting for query...
        </div>
      </div>
    );
  }

  const statusClass =
    state.status === 'thinking' || state.status === 'streaming' ? 'thinking' :
    state.status === 'done' ? (state.isWinner ? 'winner' : 'done') :
    state.status === 'error' ? 'error' : '';

  const statusDotClass =
    state.status === 'thinking' || state.status === 'streaming' ? 'thinking' :
    state.status === 'done' ? 'done' :
    state.status === 'error' ? 'error' : '';

  const statusLabel =
    state.status === 'waiting' ? 'Queued' :
    state.status === 'thinking' ? 'Thinking...' :
    state.status === 'streaming' ? 'Responding...' :
    state.status === 'done' ? `Done ${state.elapsed ? `(${state.elapsed}s)` : ''}` :
    state.status === 'error' ? 'Failed' : 'Idle';

  return (
    <div className={`worker-card ${statusClass}`} style={{ '--worker-color': worker.color }}>
      {state.isWinner && <div className="winner-badge">👑</div>}

      <div className="worker-header">
        <div className="worker-info">
          <span className="worker-icon">{worker.icon}</span>
          <div>
            <div className="worker-name">{worker.name}</div>
            <div className="worker-provider">{worker.provider}</div>
          </div>
        </div>
        <div className="worker-status">
          <span className={`status-dot ${statusDotClass}`}></span>
          {statusLabel}
        </div>
      </div>

      {/* Response text */}
      {(state.status === 'thinking' || state.status === 'waiting') && (
        <div className="worker-thinking-dots">
          <span></span><span></span><span></span>
        </div>
      )}

      {(state.status === 'streaming' || state.status === 'done') && state.text && (
        <div className="worker-response">
          {state.text}
        </div>
      )}

      {state.status === 'error' && (
        <div className="worker-response" style={{ color: 'var(--red)' }}>
          ✕ {state.text}
        </div>
      )}

      {/* Score bars */}
      {state.score && (
        <div className="worker-score">
          <ScoreBar label="Relevance" value={state.score.relevance} color={worker.color} />
          <ScoreBar label="Accuracy" value={state.score.accuracy} color={worker.color} />
          <ScoreBar label="Complete" value={state.score.completeness} color={worker.color} />
          <ScoreBar label="Clarity" value={state.score.clarity} color={worker.color} />
          <ScoreBar label="Creative" value={state.score.creativity} color={worker.color} />
        </div>
      )}
    </div>
  );
}

function ScoreBar({ label, value, color }) {
  return (
    <div className="score-bar-row">
      <span className="score-label">{label}</span>
      <div className="score-bar">
        <div
          className="score-bar-fill"
          style={{
            width: `${(value / 10) * 100}%`,
            background: color || 'var(--nvidia-green)'
          }}
        />
      </div>
      <span className="score-value">{value}</span>
    </div>
  );
}
