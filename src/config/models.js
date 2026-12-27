// NVIDIA NIM Model Configuration
export const MODELS = {
  boss: {
    id: 'moonshotai/kimi-k3',
    name: 'Kimi K3',
    provider: 'Moonshotai',
    architecture: '~2.8T hybrid KDA+MLA multimodal MoE',
    strengths: 'Long-horizon coding, agentic tool use, image understanding',
    vision: true,
    color: '#FFD700',
    icon: '👑'
  },
  workers: [
    {
      id: 'nvidia/nemotron-3-ultra-550b-a55b',
      name: 'Nemotron Ultra 550B',
      provider: 'NVIDIA',
      architecture: '550B hybrid Mamba-Transformer MoE (1M ctx)',
      strengths: 'Agentic reasoning & complex coding',
      vision: false,
      color: '#76B900',
      icon: '🧠'
    },
    {
      id: 'deepseek-ai/deepseek-v4-pro-0813',
      name: 'DeepSeek V4 Pro',
      provider: 'DeepSeek',
      architecture: 'MoE (262K-token context)',
      strengths: 'Complex coding tasks',
      vision: false,
      color: '#4A9EFF',
      icon: '🔮'
    },
    {
      id: 'nvidia/nemotron-3-super-120b-a12b',
      name: 'Nemotron Super 120B',
      provider: 'NVIDIA',
      architecture: '120B hybrid Mamba-Transformer MoE (1M ctx)',
      strengths: 'Agentic reasoning & coding workloads',
      vision: false,
      color: '#76B900',
      icon: '⚡'
    },
    {
      id: 'meta/llama-3.2-90b-vision-instruct',
      name: 'Llama 3.2 90B Vision',
      provider: 'Meta',
      architecture: '90B cutting-edge vision-language model',
      strengths: 'High-quality reasoning from images',
      vision: true,
      color: '#0084FF',
      icon: '👁️'
    },
    {
      id: 'meta/muse-glimmer-30b',
      name: 'Muse-Glimmer 30B',
      provider: 'Meta',
      architecture: '30B multimodal reasoning model',
      strengths: 'Text + images with native tool-calling',
      vision: true,
      color: '#A855F7',
      icon: '✨'
    },
    {
      id: 'nvidia/nemotron-3-nano-omni-30b-a3b-reasoning',
      name: 'Nemotron Nano Omni',
      provider: 'NVIDIA',
      architecture: '30B omni-modal reasoning model',
      strengths: 'Images, video, speech, text',
      vision: true,
      color: '#76B900',
      icon: '🌐'
    },
    {
      id: 'google/gemma-4-31b-it',
      name: 'Gemma 4 31B',
      provider: 'Google',
      architecture: 'Dense 31B model',
      strengths: 'Frontier reasoning, coding, agentic workflows',
      vision: false,
      color: '#EA4335',
      icon: '💎'
    },
    {
      id: 'nvidia/ising-calibration-1.5-31b',
      name: 'Ising Calibration 1.5',
      provider: 'NVIDIA',
      architecture: 'Multimodal vision-language model',
      strengths: 'Complex visual data processing',
      vision: true,
      color: '#76B900',
      icon: '🔬'
    },
    {
      id: 'nvidia/cosmos3-nano-reasoner',
      name: 'Cosmos3 Reasoner',
      provider: 'NVIDIA',
      architecture: 'Vision language model',
      strengths: 'Structured physical-world reasoning',
      vision: true,
      color: '#76B900',
      icon: '🌌'
    }
  ]
};

// Quick mode uses 3 fastest/smallest models
export const QUICK_MODE_MODELS = [
  'google/gemma-4-31b-it',
  'meta/muse-glimmer-30b',
  'nvidia/nemotron-3-nano-omni-30b-a3b-reasoning'
];

export function getModelById(id) {
  if (MODELS.boss.id === id) return MODELS.boss;
  return MODELS.workers.find(w => w.id === id) || null;
}

export function getVisionModels() {
  const vision = MODELS.workers.filter(w => w.vision);
  if (MODELS.boss.vision) vision.unshift(MODELS.boss);
  return vision;
}

export function getActiveWorkers(mode, hasImage) {
  let workers = mode === 'quick'
    ? MODELS.workers.filter(w => QUICK_MODE_MODELS.includes(w.id))
    : [...MODELS.workers];

  // Smart routing: skip non-vision models when image is present
  if (hasImage) {
    workers = workers.filter(w => w.vision);
  }

  return workers;
}
