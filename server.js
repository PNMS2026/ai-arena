import express from 'express';
import cors from 'cors';
import { createReadStream } from 'fs';
import { writeFile, readFile, mkdir } from 'fs/promises';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = 3001;

app.use(cors());
app.use(express.json({ limit: '50mb' }));

// Storage directory
const DATA_DIR = join(__dirname, 'data');
await mkdir(DATA_DIR, { recursive: true });

// API keys (loaded from env or config)
let apiKeys = [];
let currentKeyIndex = 0;

// Load saved config
async function loadConfig() {
  try {
    const data = await readFile(join(DATA_DIR, 'config.json'), 'utf-8');
    const config = JSON.parse(data);
    apiKeys = config.apiKeys || [];
    return config;
  } catch {
    return { apiKeys: [], settings: {} };
  }
}

async function saveConfig(config) {
  await writeFile(join(DATA_DIR, 'config.json'), JSON.stringify(config, null, 2));
}

// Get next API key (round-robin)
function getNextKey() {
  if (apiKeys.length === 0) return null;
  const key = apiKeys[currentKeyIndex % apiKeys.length];
  currentKeyIndex++;
  return key;
}

// Save/update API keys
app.post('/api/config', async (req, res) => {
  const config = await loadConfig();
  if (req.body.apiKeys) {
    apiKeys = req.body.apiKeys;
    config.apiKeys = apiKeys;
  }
  if (req.body.settings) {
    config.settings = { ...config.settings, ...req.body.settings };
  }
  await saveConfig(config);
  res.json({ success: true });
});

app.get('/api/config', async (req, res) => {
  const config = await loadConfig();
  res.json({
    hasKeys: config.apiKeys && config.apiKeys.length > 0,
    keyCount: config.apiKeys ? config.apiKeys.length : 0,
    settings: config.settings || {}
  });
});

// Proxy chat completion (streaming)
app.post('/api/chat', async (req, res) => {
  const apiKey = getNextKey();
  if (!apiKey) {
    return res.status(400).json({ error: 'No API keys configured' });
  }

  const { model, messages, temperature = 0.7, max_tokens = 2048, stream = true } = req.body;

  try {
    const response = await fetch('https://integrate.api.nvidia.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
        'Accept': stream ? 'text/event-stream' : 'application/json'
      },
      body: JSON.stringify({
        model,
        messages,
        temperature,
        max_tokens,
        stream
      })
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error(`API Error for ${model}:`, response.status, errorText);
      return res.status(response.status).json({
        error: `API error: ${response.status}`,
        details: errorText,
        model
      });
    }

    if (stream) {
      res.setHeader('Content-Type', 'text/event-stream');
      res.setHeader('Cache-Control', 'no-cache');
      res.setHeader('Connection', 'keep-alive');
      res.setHeader('X-Model-Id', model);

      const reader = response.body.getReader();
      const decoder = new TextDecoder();

      try {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          const chunk = decoder.decode(value, { stream: true });
          res.write(chunk);
        }
      } catch (streamError) {
        console.error(`Stream error for ${model}:`, streamError.message);
      } finally {
        res.end();
      }
    } else {
      const data = await response.json();
      res.json(data);
    }
  } catch (error) {
    console.error(`Network error for ${model}:`, error.message);
    res.status(500).json({
      error: 'Network error',
      details: error.message,
      model
    });
  }
});

// Chat history storage
app.get('/api/history', async (req, res) => {
  try {
    const data = await readFile(join(DATA_DIR, 'history.json'), 'utf-8');
    res.json(JSON.parse(data));
  } catch {
    res.json({ conversations: [] });
  }
});

app.post('/api/history', async (req, res) => {
  await writeFile(join(DATA_DIR, 'history.json'), JSON.stringify(req.body, null, 2));
  res.json({ success: true });
});

// Initialize
await loadConfig();
app.listen(PORT, () => {
  console.log(`\n🏟️  AI Arena Server running on http://localhost:${PORT}`);
  console.log(`   API Keys loaded: ${apiKeys.length}`);
  console.log(`   Data directory: ${DATA_DIR}\n`);
});
