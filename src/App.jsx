import { useState, useEffect, useCallback, useRef } from 'react';
import { MODELS, getActiveWorkers, getModelById } from './config/models';
import { nimClient } from './services/nimClient';
import { arena } from './services/arena';
import Header from './components/Header';
import Dashboard from './components/Dashboard';
import ChatPanel from './components/ChatPanel';
import SetupScreen from './components/SetupScreen';
import SettingsModal from './components/SettingsModal';
import StatusBar from './components/StatusBar';
import Toast from './components/Toast';

function App() {
  // App state
  const [isConfigured, setIsConfigured] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [mode, setMode] = useState('extreme'); // 'quick' or 'extreme'
  const [isProcessing, setIsProcessing] = useState(false);

  // Chat state
  const [messages, setMessages] = useState([]); // { role, content, type?, imageUrl? }
  const [conversations, setConversations] = useState([]);
  const [currentConvId, setCurrentConvId] = useState(null);

  // Worker state
  const [workerStates, setWorkerStates] = useState({}); // { modelId: { status, text, elapsed, score } }
  const [bossState, setBossState] = useState({ status: 'idle', text: '' }); // idle, thinking, evaluating, done
  const [evaluation, setEvaluation] = useState(null);
  const [toasts, setToasts] = useState([]);

  // Image state
  const [imageBase64, setImageBase64] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);

  // Check configuration on mount
  useEffect(() => {
    checkConfig();
    loadHistory();
  }, []);

  async function checkConfig() {
    try {
      const config = await nimClient.loadConfig();
      setIsConfigured(config.hasKeys);
      if (config.settings?.mode) setMode(config.settings.mode);
    } catch {
      setIsConfigured(false);
    }
  }

  async function loadHistory() {
    try {
      const data = await nimClient.loadHistory();
      if (data.conversations?.length > 0) {
        setConversations(data.conversations);
      }
    } catch { /* ignore */ }
  }

  async function saveHistory(convs) {
    try {
      await nimClient.saveHistory(convs);
    } catch { /* ignore */ }
  }

  function addToast(message, type = 'info') {
    const id = Date.now();
    setToasts(prev => [...prev, { id, message, type }]);
    setTimeout(() => setToasts(prev => prev.filter(t => t.id !== id)), 5000);
  }

  function handleNewChat() {
    // Save current conversation if exists
    if (messages.length > 0) {
      const conv = {
        id: currentConvId || Date.now().toString(),
        messages,
        timestamp: new Date().toISOString(),
        title: messages[0]?.content?.substring?.(0, 50) || 'New Chat'
      };
      const updatedConvs = [conv, ...conversations.filter(c => c.id !== conv.id)];
      setConversations(updatedConvs);
      saveHistory(updatedConvs);
    }

    setMessages([]);
    setCurrentConvId(Date.now().toString());
    setWorkerStates({});
    setBossState({ status: 'idle', text: '' });
    setEvaluation(null);
    setImageBase64(null);
    setImagePreview(null);
  }

  // ===== MAIN SEND HANDLER =====
  const handleSend = useCallback(async (inputText) => {
    if (!inputText.trim() && !imageBase64) return;
    if (isProcessing) return;

    setIsProcessing(true);

    // Add user message
    const userMsg = {
      role: 'user',
      content: inputText.trim(),
      imageUrl: imagePreview
    };
    const updatedMessages = [...messages, userMsg];
    setMessages(updatedMessages);

    // Reset states
    setWorkerStates({});
    setBossState({ status: 'thinking', text: 'Analyzing your query...' });
    setEvaluation(null);

    const hasImage = !!imageBase64;
    const activeWorkers = getActiveWorkers(mode, hasImage);

    // Initialize worker states
    const initStates = {};
    activeWorkers.forEach(w => {
      initStates[w.id] = { status: 'waiting', text: '', elapsed: null };
    });
    setWorkerStates(initStates);

    try {
      await arena.run({
        messages: updatedMessages.map(m => ({
          role: m.role,
          content: m.content
        })),
        mode,
        hasImage,
        imageBase64,

        onWorkerStart: (worker) => {
          setWorkerStates(prev => ({
            ...prev,
            [worker.id]: { status: 'thinking', text: '', elapsed: null }
          }));
        },

        onWorkerChunk: (workerId, chunk, fullText) => {
          setWorkerStates(prev => ({
            ...prev,
            [workerId]: { ...prev[workerId], status: 'streaming', text: fullText }
          }));
        },

        onWorkerDone: (workerId, fullText, elapsed) => {
          setWorkerStates(prev => ({
            ...prev,
            [workerId]: { ...prev[workerId], status: 'done', text: fullText, elapsed }
          }));
        },

        onWorkerError: (workerId, error) => {
          setWorkerStates(prev => ({
            ...prev,
            [workerId]: { status: 'error', text: error.message, elapsed: null }
          }));
          addToast(`${getModelById(workerId)?.name || workerId} failed: ${error.message}`, 'error');
        },

        onBossStart: () => {
          setBossState({ status: 'evaluating', text: 'Evaluating all responses...' });
        },

        onBossChunk: (chunk, fullText) => {
          setBossState(prev => ({ ...prev, text: fullText }));
        },

        onBossEvaluation: (eval_) => {
          setEvaluation(eval_);
          setBossState({ status: 'done', text: eval_.synthesizedAnswer });

          // Update worker states with scores
          if (eval_.scores) {
            setWorkerStates(prev => {
              const updated = { ...prev };
              eval_.scores.forEach(s => {
                if (updated[s.modelId]) {
                  updated[s.modelId] = {
                    ...updated[s.modelId],
                    score: s,
                    isWinner: s.modelId === eval_.winnerId
                  };
                }
              });
              return updated;
            });
          }

          // Add assistant message
          setMessages(prev => [...prev, {
            role: 'assistant',
            content: eval_.synthesizedAnswer,
            winnerId: eval_.winnerId,
            winnerName: eval_.winnerName,
            evaluation: eval_
          }]);
        },

        onComplete: (result) => {
          setIsProcessing(false);
          addToast(`✅ Arena complete! ${result.totalModels} models competed. Winner: ${result.evaluation?.winnerName}`, 'success');
        },

        onError: (error) => {
          setIsProcessing(false);
          setBossState({ status: 'error', text: error.message });
          addToast(`Error: ${error.message}`, 'error');
        }
      });
    } catch (error) {
      setIsProcessing(false);
      addToast(`Error: ${error.message}`, 'error');
    }

    // Clear image after sending
    setImageBase64(null);
    setImagePreview(null);
  }, [messages, mode, imageBase64, imagePreview, isProcessing]);

  function handleImageUpload(file) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (e) => {
      const base64 = e.target.result.split(',')[1];
      setImageBase64(base64);
      setImagePreview(e.target.result);
    };
    reader.readAsDataURL(file);
  }

  function handleRemoveImage() {
    setImageBase64(null);
    setImagePreview(null);
  }

  async function handleSetupComplete(apiKey1, apiKey2) {
    const keys = [apiKey1, apiKey2].filter(Boolean);
    await nimClient.saveConfig(keys, { mode });
    setIsConfigured(true);
    addToast('🔑 API keys saved successfully!', 'success');
  }

  async function handleSettingsSave(apiKey1, apiKey2, newMode) {
    const keys = [apiKey1, apiKey2].filter(Boolean);
    await nimClient.saveConfig(keys, { mode: newMode });
    setMode(newMode);
    setShowSettings(false);
    addToast('⚙️ Settings updated!', 'success');
  }

  // Count active workers
  const hasImage = !!imageBase64;
  const activeWorkers = getActiveWorkers(mode, hasImage);
  const workingCount = Object.values(workerStates).filter(
    w => w.status === 'thinking' || w.status === 'streaming'
  ).length;
  const doneCount = Object.values(workerStates).filter(w => w.status === 'done').length;

  if (!isConfigured) {
    return (
      <div className="app">
        <Header mode={mode} setMode={setMode} onSettings={() => setShowSettings(true)} />
        <SetupScreen onComplete={handleSetupComplete} />
        <Toast toasts={toasts} />
      </div>
    );
  }

  return (
    <div className="app">
      <Header
        mode={mode}
        setMode={setMode}
        onSettings={() => setShowSettings(true)}
        onNewChat={handleNewChat}
        isProcessing={isProcessing}
      />

      <div className="main-content">
        <div className="dashboard">
          <div className="dashboard-grid">
            <Dashboard
              workerStates={workerStates}
              bossState={bossState}
              evaluation={evaluation}
              mode={mode}
              hasImage={hasImage}
              isProcessing={isProcessing}
            />
            <ChatPanel
              messages={messages}
              isProcessing={isProcessing}
              bossState={bossState}
              evaluation={evaluation}
              onSend={handleSend}
              onImageUpload={handleImageUpload}
              onRemoveImage={handleRemoveImage}
              imagePreview={imagePreview}
            />
          </div>
        </div>
      </div>

      <StatusBar
        mode={mode}
        isProcessing={isProcessing}
        bossState={bossState}
        workingCount={workingCount}
        doneCount={doneCount}
        totalModels={activeWorkers.length}
      />

      {showSettings && (
        <SettingsModal
          onSave={handleSettingsSave}
          onClose={() => setShowSettings(false)}
          currentMode={mode}
        />
      )}

      <Toast toasts={toasts} />
    </div>
  );
}

export default App;
