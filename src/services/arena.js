// Arena Orchestrator — manages the Boss + Worker workflow
import { nimClient } from './nimClient';
import { MODELS, getActiveWorkers, getModelById } from '../config/models';

export class Arena {
  constructor() {
    this.isRunning = false;
    this.abortControllers = [];
  }

  abort() {
    this.isRunning = false;
    this.abortControllers.forEach(ac => ac.abort());
    this.abortControllers = [];
  }

  /**
   * Run the full Arena flow:
   * 1. Dispatch to all workers in parallel (streaming)
   * 2. Collect all responses
   * 3. Boss evaluates and picks winner + synthesizes answer
   */
  async run({
    messages,         // Full conversation history
    mode = 'extreme', // 'quick' or 'extreme'
    hasImage = false, // Whether user uploaded an image
    imageBase64 = null,
    onWorkerStart,    // (worker) => void
    onWorkerChunk,    // (workerId, chunk, fullText) => void
    onWorkerDone,     // (workerId, fullText, elapsed) => void
    onWorkerError,    // (workerId, error) => void
    onBossStart,      // () => void
    onBossChunk,      // (chunk, fullText) => void
    onBossEvaluation, // (evaluation) => void
    onComplete,       // (result) => void
    onError           // (error) => void
  }) {
    this.isRunning = true;

    try {
      // Get active workers based on mode and image presence
      const workers = getActiveWorkers(mode, hasImage);

      // Build messages for workers (include image if present)
      const workerMessages = this.buildWorkerMessages(messages, imageBase64);

      // ===== PHASE 1: Dispatch to all workers in parallel =====
      const workerResults = await this.dispatchToWorkers(
        workers, workerMessages,
        { onWorkerStart, onWorkerChunk, onWorkerDone, onWorkerError }
      );

      if (!this.isRunning) return;

      // Filter successful results
      const successfulResults = workerResults.filter(r => r.status === 'fulfilled' && r.response);

      if (successfulResults.length === 0) {
        throw new Error('All models failed to respond. Please check your API key and try again.');
      }

      // ===== PHASE 2: Boss evaluates all responses =====
      onBossStart?.();

      const evaluation = await this.bossEvaluate(
        messages[messages.length - 1].content, // Original user query
        successfulResults,
        { onBossChunk }
      );

      if (!this.isRunning) return;

      onBossEvaluation?.(evaluation);
      onComplete?.({
        workerResults: successfulResults,
        evaluation,
        mode,
        totalModels: workers.length
      });

    } catch (error) {
      onError?.(error);
    } finally {
      this.isRunning = false;
    }
  }

  buildWorkerMessages(messages, imageBase64) {
    if (!imageBase64) return messages;

    // Build messages with image in the last user message
    const lastMsg = messages[messages.length - 1];
    const modifiedMessages = [...messages.slice(0, -1)];

    modifiedMessages.push({
      role: 'user',
      content: [
        { type: 'text', text: typeof lastMsg.content === 'string' ? lastMsg.content : lastMsg.content },
        {
          type: 'image_url',
          image_url: { url: `data:image/jpeg;base64,${imageBase64}` }
        }
      ]
    });

    return modifiedMessages;
  }

  async dispatchToWorkers(workers, messages, callbacks) {
    const promises = workers.map(async (worker) => {
      callbacks.onWorkerStart?.(worker);
      const startTime = Date.now();

      try {
        const response = await nimClient.streamChat(worker.id, messages, {
          temperature: 0.7,
          maxTokens: 2048,
          onChunk: (chunk, fullText) => {
            callbacks.onWorkerChunk?.(worker.id, chunk, fullText);
          },
          onDone: (fullText) => {
            const elapsed = ((Date.now() - startTime) / 1000).toFixed(1);
            callbacks.onWorkerDone?.(worker.id, fullText, elapsed);
          },
          onError: (error) => {
            callbacks.onWorkerError?.(worker.id, error);
          }
        });

        return {
          status: 'fulfilled',
          workerId: worker.id,
          workerName: worker.name,
          response,
          elapsed: ((Date.now() - startTime) / 1000).toFixed(1)
        };
      } catch (error) {
        callbacks.onWorkerError?.(worker.id, error);
        return {
          status: 'rejected',
          workerId: worker.id,
          workerName: worker.name,
          error: error.message
        };
      }
    });

    return Promise.all(promises);
  }

  async bossEvaluate(userQuery, results, { onBossChunk }) {
    const responseSummary = results.map((r, i) => (
      `--- MODEL ${i + 1}: ${r.workerName} (${r.workerId}) ---\nResponse time: ${r.elapsed}s\n${r.response}\n`
    )).join('\n');

    const evaluationPrompt = `You are the Boss AI evaluator. You have received responses from ${results.length} AI models to the user's query. Your job is to:

1. EVALUATE each model's response on these criteria (score 1-10):
   - Relevance: How well does it address the query?
   - Accuracy: Is the information correct?
   - Completeness: Does it cover all aspects?
   - Clarity: Is it well-written and clear?
   - Creativity: Does it offer unique insights?

2. Pick the WINNER (best overall response)

3. CREATE a SYNTHESIZED super-answer that combines the best parts from all responses into the ultimate answer.

USER'S QUERY:
"${typeof userQuery === 'string' ? userQuery : JSON.stringify(userQuery)}"

RESPONSES FROM ${results.length} MODELS:
${responseSummary}

Respond in this EXACT JSON format (no markdown code blocks, just raw JSON):
{
  "scores": [
    {
      "modelId": "model-id-here",
      "modelName": "Model Name",
      "relevance": 8,
      "accuracy": 9,
      "completeness": 7,
      "clarity": 8,
      "creativity": 6,
      "total": 38,
      "summary": "Brief 1-line assessment"
    }
  ],
  "winnerId": "winning-model-id",
  "winnerName": "Winner Model Name",
  "reasoning": "Why this model won",
  "synthesizedAnswer": "The ultimate combined super-answer here"
}`;

    let fullResponse = '';

    try {
      fullResponse = await nimClient.streamChat(MODELS.boss.id, [
        {
          role: 'system',
          content: 'You are a senior AI evaluator. Always respond with valid JSON only. No markdown, no code fences, just raw JSON.'
        },
        { role: 'user', content: evaluationPrompt }
      ], {
        temperature: 0.3,
        maxTokens: 4096,
        onChunk: (chunk, full) => onBossChunk?.(chunk, full),
        onDone: () => {},
        onError: (err) => { throw err; }
      });

      // Try to parse the JSON response
      return this.parseEvaluation(fullResponse, results);
    } catch (error) {
      // If Boss fails, create a simple evaluation
      return this.fallbackEvaluation(results);
    }
  }

  parseEvaluation(responseText, results) {
    try {
      // Try to extract JSON from the response
      let jsonStr = responseText.trim();

      // Remove markdown code fences if present
      const jsonMatch = jsonStr.match(/```(?:json)?\s*([\s\S]*?)```/);
      if (jsonMatch) {
        jsonStr = jsonMatch[1].trim();
      }

      // Try to find JSON object
      const startIdx = jsonStr.indexOf('{');
      const endIdx = jsonStr.lastIndexOf('}');
      if (startIdx !== -1 && endIdx !== -1) {
        jsonStr = jsonStr.slice(startIdx, endIdx + 1);
      }

      const parsed = JSON.parse(jsonStr);
      return {
        scores: parsed.scores || [],
        winnerId: parsed.winnerId || results[0]?.workerId,
        winnerName: parsed.winnerName || results[0]?.workerName,
        reasoning: parsed.reasoning || 'Evaluation complete.',
        synthesizedAnswer: parsed.synthesizedAnswer || results[0]?.response || '',
        raw: responseText
      };
    } catch {
      return this.fallbackEvaluation(results);
    }
  }

  fallbackEvaluation(results) {
    // Simple fallback: pick the longest response as winner
    const sorted = [...results].sort((a, b) => (b.response?.length || 0) - (a.response?.length || 0));
    const winner = sorted[0];

    return {
      scores: results.map(r => ({
        modelId: r.workerId,
        modelName: r.workerName,
        relevance: 7,
        accuracy: 7,
        completeness: 7,
        clarity: 7,
        creativity: 7,
        total: 35,
        summary: `Response received (${r.elapsed}s)`
      })),
      winnerId: winner?.workerId,
      winnerName: winner?.workerName,
      reasoning: 'Auto-evaluation: selected the most comprehensive response.',
      synthesizedAnswer: winner?.response || 'No response available.',
      raw: null
    };
  }
}

export const arena = new Arena();
