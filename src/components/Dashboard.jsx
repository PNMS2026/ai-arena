import { MODELS, getActiveWorkers } from '../config/models';
import WorkerCard from './WorkerCard';

export default function Dashboard({ workerStates, bossState, evaluation, mode, hasImage, isProcessing }) {
  const activeWorkers = getActiveWorkers(mode, hasImage);
  const hasActivity = Object.keys(workerStates).length > 0;

  return (
    <div className="network-viz">
      {/* Boss Node */}
      <div className="network-canvas">
        <div className="boss-node">
          <div className={`boss-avatar ${bossState.status !== 'idle' ? 'active' : ''}`}>
            {MODELS.boss.icon}
          </div>
          <div className="boss-label">
            {MODELS.boss.icon} {MODELS.boss.name}
            <span style={{ opacity: 0.5, fontWeight: 400, marginLeft: 4 }}>
              (Boss)
            </span>
          </div>
          <div className="boss-status">
            {bossState.status === 'idle' && '● Ready to orchestrate'}
            {bossState.status === 'thinking' && '⟳ Analyzing query...'}
            {bossState.status === 'evaluating' && '⟳ Evaluating responses...'}
            {bossState.status === 'done' && '✓ Evaluation complete'}
            {bossState.status === 'error' && '✕ Error occurred'}
          </div>
        </div>

        {/* Worker Grid */}
        {hasActivity ? (
          <div className="workers-grid">
            {activeWorkers.map(worker => (
              <WorkerCard
                key={worker.id}
                worker={worker}
                state={workerStates[worker.id]}
                evaluation={evaluation}
              />
            ))}
          </div>
        ) : (
          <div className="empty-state">
            <div className="empty-state-icon">🏟️</div>
            <div className="empty-state-text">
              {mode === 'quick' ? 'Quick Mode — 3 Models' : 'Extreme Mode — 9 Models'}
            </div>
            <div className="empty-state-hint">
              Send a message to watch the AI models compete in real-time
            </div>
            <div style={{
              display: 'flex',
              flexWrap: 'wrap',
              gap: 6,
              justifyContent: 'center',
              marginTop: 12,
              maxWidth: 500
            }}>
              {activeWorkers.map(w => (
                <span key={w.id} style={{
                  padding: '4px 10px',
                  background: 'var(--bg-card)',
                  border: '1px solid var(--border-subtle)',
                  borderRadius: 'var(--radius-full)',
                  fontSize: 11,
                  color: 'var(--text-secondary)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 4
                }}>
                  {w.icon} {w.name}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
