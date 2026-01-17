/**
 * Módulo de servicios AI para procesamiento de documentos
 * 
 * Este módulo proporciona integración con OpenAI GPT-4o-mini
 * para extraer transacciones de documentos bancarios.
 */

// API Key management
export { 
  saveApiKey, 
  getApiKey, 
  removeApiKey, 
  hasApiKey,
  isValidApiKeyFormat 
} from './apiKeyManager';

// OpenAI client
export { 
  processFile, 
  processText,
  OpenAIError 
} from './openaiClient';

// Types
export type { 
  ExtractedTransaction, 
  AIExtractionResponse, 
  AIClientConfig,
  ProcessingOptions 
} from './types';

// Re-exports con nombres legacy para compatibilidad
// TODO: Migrar componentes que usan estos nombres
export { saveApiKey as saveGeminiApiKey } from './apiKeyManager';
export { getApiKey as getGeminiApiKey } from './apiKeyManager';
export { removeApiKey as removeGeminiApiKey } from './apiKeyManager';
export { hasApiKey as hasGeminiApiKey } from './apiKeyManager';
export { processFile as processWithGemini } from './openaiClient';
export { processText as processTextWithGemini } from './openaiClient';
