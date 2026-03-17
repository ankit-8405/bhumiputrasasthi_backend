const { GoogleGenerativeAI } = require('@google/generative-ai');
const OpenAI = require('openai');

// Initialize AI clients
let geminiAI = null;
let openaiClient = null;

// Gemini AI (Free tier available)
if (process.env.GEMINI_API_KEY) {
  geminiAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
}

// OpenAI or OpenRouter (sk-or-v1-... keys use OpenRouter base URL)
if (process.env.OPENAI_API_KEY) {
  const isOpenRouter = process.env.OPENAI_API_KEY.startsWith('sk-or-v1-');
  openaiClient = new OpenAI({
    apiKey: process.env.OPENAI_API_KEY,
    ...(isOpenRouter && { baseURL: 'https://openrouter.ai/api/v1' }),
  });
  console.log(`✅ AI Client: ${isOpenRouter ? 'OpenRouter' : 'OpenAI'}`);
}

// Get available AI service (OpenAI takes priority)
const getAIService = () => {
  if (openaiClient) return 'openai';
  if (geminiAI) return 'gemini';
  return 'mock'; // Fallback for development
};

module.exports = {
  geminiAI,
  openaiClient,
  getAIService
};
