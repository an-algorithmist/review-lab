const OpenAI = require('openai');

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

// Store active streaming requests for pause/cancel functionality
const activeStreams = new Map();

// Supported models with their configurations
const SUPPORTED_MODELS = {
  'gpt-4o': { maxTokens: 4096, description: 'Most capable GPT-4o model' },
  'gpt-4o-mini': { maxTokens: 16384, description: 'Fast and efficient GPT-4o mini' },
  'gpt-4-turbo': { maxTokens: 4096, description: 'GPT-4 Turbo with vision' },
  'gpt-4-turbo-preview': { maxTokens: 4096, description: 'GPT-4 Turbo preview' },
  'gpt-3.5-turbo': { maxTokens: 4096, description: 'Fast GPT-3.5 Turbo' },
  'gpt-3.5-turbo-16k': { maxTokens: 16384, description: 'GPT-3.5 with extended context' }
};

// Create a new chat completion with streaming
const createChatCompletion = async (req, res) => {
  try {
    const { messages, model = 'gpt-4o-mini', temperature = 0.7, maxTokens = 2000 } = req.body;

    if (!messages || !Array.isArray(messages) || messages.length === 0) {
      return res.status(400).json({ message: 'Messages array is required' });
    }

    // Validate model
    const selectedModel = model in SUPPORTED_MODELS ? model : 'gpt-4o-mini';
    const modelConfig = SUPPORTED_MODELS[selectedModel];
    
    // Ensure maxTokens doesn't exceed model's limit
    const effectiveMaxTokens = Math.min(maxTokens, modelConfig.maxTokens);

    console.log(`[AI Chat] Using model: ${selectedModel} with max tokens: ${effectiveMaxTokens}`);

    // Set headers for streaming
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');

    // Generate unique request ID
    const requestId = `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    
    try {
      const stream = await openai.chat.completions.create({
        model: selectedModel,
        messages,
        temperature,
        max_tokens: effectiveMaxTokens,
        stream: true,
      });

      // Store stream for potential cancellation
      activeStreams.set(requestId, stream);

      // Send request ID to client
      res.write(`data: ${JSON.stringify({ type: 'requestId', requestId })}\n\n`);

      for await (const chunk of stream) {
        const content = chunk.choices[0]?.delta?.content || '';
        if (content) {
          res.write(`data: ${JSON.stringify({ type: 'content', content })}\n\n`);
        }

        // Check if stream was cancelled
        if (!activeStreams.has(requestId)) {
          break;
        }
      }

      // Send completion signal
      res.write(`data: ${JSON.stringify({ type: 'done' })}\n\n`);
      res.end();

      // Cleanup
      activeStreams.delete(requestId);
    } catch (streamError) {
      console.error('Streaming error:', streamError);
      res.write(`data: ${JSON.stringify({ type: 'error', message: streamError.message })}\n\n`);
      res.end();
      activeStreams.delete(requestId);
    }
  } catch (error) {
    console.error('Error creating chat completion:', error);
    if (!res.headersSent) {
      res.status(500).json({ message: 'Failed to create chat completion', error: error.message });
    } else {
      res.write(`data: ${JSON.stringify({ type: 'error', message: error.message })}\n\n`);
      res.end();
    }
  }
};

// Cancel an active streaming request
const cancelChatCompletion = async (req, res) => {
  try {
    const { requestId } = req.params;

    if (activeStreams.has(requestId)) {
      activeStreams.delete(requestId);
      return res.json({ message: 'Stream cancelled successfully' });
    }

    res.status(404).json({ message: 'Stream not found or already completed' });
  } catch (error) {
    console.error('Error cancelling chat completion:', error);
    res.status(500).json({ message: 'Failed to cancel chat completion', error: error.message });
  }
};

module.exports = {
  createChatCompletion,
  cancelChatCompletion,
};
