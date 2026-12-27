import { useState, useRef, useEffect } from 'react';
import { Send, Image, X } from 'lucide-react';
import { marked } from 'marked';

export default function ChatPanel({
  messages,
  isProcessing,
  bossState,
  evaluation,
  onSend,
  onImageUpload,
  onRemoveImage,
  imagePreview
}) {
  const [input, setInput] = useState('');
  const messagesEndRef = useRef(null);
  const textareaRef = useRef(null);
  const fileInputRef = useRef(null);
  const [isDragging, setIsDragging] = useState(false);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, bossState]);

  function handleSubmit(e) {
    e?.preventDefault();
    if (!input.trim() && !imagePreview) return;
    onSend(input);
    setInput('');
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
    }
  }

  function handleKeyDown(e) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  }

  function handleTextareaInput(e) {
    setInput(e.target.value);
    // Auto-resize
    e.target.style.height = 'auto';
    e.target.style.height = Math.min(e.target.scrollHeight, 120) + 'px';
  }

  function handleImageSelect(e) {
    const file = e.target.files?.[0];
    if (file) onImageUpload(file);
  }

  // Drag and drop handlers
  function handleDragOver(e) {
    e.preventDefault();
    setIsDragging(true);
  }

  function handleDragLeave() {
    setIsDragging(false);
  }

  function handleDrop(e) {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file && file.type.startsWith('image/')) {
      onImageUpload(file);
    }
  }

  function renderMarkdown(text) {
    if (!text) return '';
    try {
      return { __html: marked(text, { breaks: true, gfm: true }) };
    } catch {
      return { __html: text };
    }
  }

  return (
    <div
      className={`chat-panel ${isDragging ? 'drop-zone-active' : ''}`}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      <div className="chat-header">
        <div className="chat-header-title">💬 Conversation</div>
        {messages.length > 0 && (
          <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>
            {messages.length} messages
          </span>
        )}
      </div>

      <div className="chat-messages">
        {messages.length === 0 && (
          <div className="empty-state">
            <div className="empty-state-icon">💬</div>
            <div className="empty-state-text">Start a conversation</div>
            <div className="empty-state-hint">
              Ask anything — 10 AI models will compete to give you the best answer
            </div>
          </div>
        )}

        {messages.map((msg, i) => (
          <div key={i} className={`message ${msg.role}`}>
            <div className="message-label">
              {msg.role === 'user' ? 'You' : `👑 Boss Verdict${msg.winnerName ? ` • Winner: ${msg.winnerName}` : ''}`}
            </div>

            {msg.imageUrl && (
              <img src={msg.imageUrl} alt="Uploaded" className="message-image-preview" />
            )}

            <div className="message-bubble">
              {msg.role === 'user' ? (
                msg.content
              ) : (
                <div className="boss-verdict-content" dangerouslySetInnerHTML={renderMarkdown(msg.content)} />
              )}
            </div>

            {msg.evaluation && msg.evaluation.winnerId && (
              <div className="boss-verdict-winner">
                🏆 Winner: {msg.evaluation.winnerName}
              </div>
            )}
          </div>
        ))}

        {/* Live boss status while processing */}
        {isProcessing && bossState.status === 'evaluating' && (
          <div className="message assistant">
            <div className="message-label">👑 Boss — Evaluating...</div>
            <div className="message-bubble">
              <div className="spinner" style={{ display: 'inline-block', marginRight: 8 }}></div>
              Analyzing all responses and picking the winner...
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Input Bar */}
      <div className="input-bar">
        {imagePreview && (
          <div className="image-preview-bar">
            <img src={imagePreview} alt="Preview" className="image-preview-thumb" />
            <button className="image-preview-remove" onClick={onRemoveImage}>
              <X size={12} />
            </button>
            <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>Image attached</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="input-container">
          <textarea
            ref={textareaRef}
            className="input-textarea"
            value={input}
            onChange={handleTextareaInput}
            onKeyDown={handleKeyDown}
            placeholder="Ask anything... (Shift+Enter for new line)"
            rows={1}
            disabled={isProcessing}
          />
          <div className="input-actions">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleImageSelect}
              style={{ display: 'none' }}
            />
            <button
              type="button"
              className="input-action-btn"
              onClick={() => fileInputRef.current?.click()}
              title="Upload image"
              disabled={isProcessing}
            >
              <Image size={16} />
            </button>
            <button
              type="submit"
              className="send-btn"
              disabled={isProcessing || (!input.trim() && !imagePreview)}
              title="Send message"
            >
              <Send size={14} />
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
