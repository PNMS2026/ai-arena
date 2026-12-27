// NIM API Client — handles all communication with NVIDIA NIM via proxy server
const API_BASE = '/api';

export class NIMClient {
  // Stream a chat completion from a specific model
  async streamChat(model, messages, { temperature = 0.7, maxTokens = 2048, onChunk, onDone, onError }) {
    try {
      const response = await fetch(`${API_BASE}/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model,
          messages,
          temperature,
          max_tokens: maxTokens,
          stream: true
        })
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ error: `HTTP ${response.status}` }));
        throw new Error(errorData.details || errorData.error || `API error: ${response.status}`);
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let fullText = '';
      let buffer = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() || '';

        for (const line of lines) {
          const trimmed = line.trim();
          if (!trimmed || !trimmed.startsWith('data: ')) continue;

          const data = trimmed.slice(6);
          if (data === '[DONE]') {
            onDone?.(fullText);
            return fullText;
          }

          try {
            const parsed = JSON.parse(data);
            const content = parsed.choices?.[0]?.delta?.content || '';
            if (content) {
              fullText += content;
              onChunk?.(content, fullText);
            }
          } catch {
            // Skip malformed chunks
          }
        }
      }

      onDone?.(fullText);
      return fullText;
    } catch (error) {
      onError?.(error);
      throw error;
    }
  }

  // Non-streaming completion (for Boss evaluation)
  async chat(model, messages, { temperature = 0.5, maxTokens = 4096 } = {}) {
    const response = await fetch(`${API_BASE}/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model,
        messages,
        temperature,
        max_tokens: maxTokens,
        stream: false
      })
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({ error: `HTTP ${response.status}` }));
      throw new Error(errorData.details || errorData.error || `API error: ${response.status}`);
    }

    const data = await response.json();
    return data.choices?.[0]?.message?.content || '';
  }

  // Save/load config
  async saveConfig(apiKeys, settings = {}) {
    await fetch(`${API_BASE}/config`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ apiKeys, settings })
    });
  }

  async loadConfig() {
    const res = await fetch(`${API_BASE}/config`);
    return res.json();
  }

  // Chat history
  async saveHistory(conversations) {
    await fetch(`${API_BASE}/history`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ conversations })
    });
  }

  async loadHistory() {
    const res = await fetch(`${API_BASE}/history`);
    return res.json();
  }
}

export const nimClient = new NIMClient();
