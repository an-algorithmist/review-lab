const { randomUUID } = require('node:crypto');
const env = require('../config/env');

const activeStreams = new Map();
let activeRequestCount = 0;

function validateMessages(input) {
  if (!Array.isArray(input) || input.length === 0 || input.length > 50) {
    throw Object.assign(new Error('Messages must be a non-empty array with at most 50 entries'), { statusCode: 400 });
  }

  let totalCharacters = 0;
  return input.map((message) => {
    if (!message || !['system', 'user', 'assistant'].includes(message.role) || typeof message.content !== 'string') {
      throw Object.assign(new Error('Each message requires a valid role and text content'), { statusCode: 400 });
    }
    totalCharacters += message.content.length;
    if (message.content.length > 50000 || totalCharacters > env.ollama.maxPromptCharacters) {
      throw Object.assign(new Error('Conversation context is too large'), { statusCode: 413 });
    }
    return { role: message.role, content: message.content };
  });
}

function writeEvent(res, event) {
  if (!res.destroyed && !res.writableEnded) {
    res.write(`data: ${JSON.stringify(event)}\n\n`);
  }
}

async function createChatCompletion(req, res, next) {
  let messages;
  try {
    messages = validateMessages(req.body.messages);
  } catch (error) {
    res.status(error.statusCode || 400);
    return next(error);
  }

  if (activeRequestCount >= env.ollama.maxConcurrent) {
    return res.status(429).json({ message: 'The local AI model is busy. Try again shortly.' });
  }

  const temperature = Number.isFinite(req.body.temperature)
    ? Math.min(2, Math.max(0, req.body.temperature))
    : 0.7;
  const requestedTokens = Number.isInteger(req.body.maxTokens) ? req.body.maxTokens : 2000;
  const maxTokens = Math.min(4096, Math.max(1, requestedTokens));
  const requestId = randomUUID();
  const controller = new AbortController();
  const owner = String(req.user._id);
  const timeout = setTimeout(() => controller.abort(new Error('Local AI request timed out')), env.ollama.requestTimeoutSeconds * 1000);
  const abortOnDisconnect = () => {
    if (!res.writableEnded) controller.abort(new Error('Client disconnected'));
  };

  activeRequestCount += 1;
  activeStreams.set(requestId, { controller, owner });
  res.on('close', abortOnDisconnect);
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders();
  writeEvent(res, { type: 'requestId', requestId });

  try {
    const response = await fetch(`${env.ollama.baseUrl}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: env.ollama.model,
        messages,
        stream: true,
        keep_alive: '10m',
        options: {
          temperature,
          num_ctx: env.ollama.contextTokens,
          num_predict: maxTokens,
        },
      }),
      signal: controller.signal,
    });

    if (!response.ok || !response.body) {
      const detail = await response.text().catch(() => '');
      throw new Error(`Ollama returned ${response.status}${detail ? `: ${detail}` : ''}`);
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffered = '';
    let completed = false;

    while (!completed) {
      const { done, value } = await reader.read();
      buffered += decoder.decode(value || new Uint8Array(), { stream: !done });
      const lines = buffered.split('\n');
      buffered = done ? '' : lines.pop();

      for (const line of lines) {
        if (!line.trim()) continue;
        const payload = JSON.parse(line);
        if (payload.error) throw new Error(payload.error);
        if (payload.message?.content) writeEvent(res, { type: 'content', content: payload.message.content });
        if (payload.done) completed = true;
      }
      if (done) break;
    }

    writeEvent(res, { type: 'done' });
  } catch (error) {
    if (!res.destroyed && !res.writableEnded) {
      const cancelled = controller.signal.aborted;
      writeEvent(res, {
        type: cancelled ? 'cancelled' : 'error',
        message: cancelled ? 'Generation cancelled' : 'Local AI generation failed',
      });
    }
    if (!controller.signal.aborted) console.error(`Ollama streaming failed: ${error.message}`);
  } finally {
    clearTimeout(timeout);
    res.off('close', abortOnDisconnect);
    if (activeStreams.get(requestId)?.controller === controller) activeStreams.delete(requestId);
    activeRequestCount -= 1;
    if (!res.destroyed && !res.writableEnded) res.end();
  }
}

async function cancelChatCompletion(req, res) {
  const stream = activeStreams.get(req.params.requestId);
  if (!stream || stream.owner !== String(req.user._id)) {
    return res.status(404).json({ message: 'Stream not found or already completed' });
  }
  stream.controller.abort(new Error('Generation cancelled by user'));
  return res.status(202).json({ message: 'Stream cancellation requested' });
}

module.exports = {
  cancelChatCompletion,
  createChatCompletion,
  _private: { validateMessages },
};
