/**
 * Gestión de API key de OpenAI
 */

import * as SecureStore from 'expo-secure-store';

const OPENAI_API_KEY_STORAGE = 'openai_api_key';

/**
 * Guardar API key de manera segura
 */
export const saveApiKey = async (apiKey: string): Promise<void> => {
  await SecureStore.setItemAsync(OPENAI_API_KEY_STORAGE, apiKey);
};

/**
 * Obtener API key
 */
export const getApiKey = async (): Promise<string | null> => {
  return await SecureStore.getItemAsync(OPENAI_API_KEY_STORAGE);
};

/**
 * Eliminar API key
 */
export const removeApiKey = async (): Promise<void> => {
  await SecureStore.deleteItemAsync(OPENAI_API_KEY_STORAGE);
};

/**
 * Verificar si hay API key configurada
 */
export const hasApiKey = async (): Promise<boolean> => {
  const key = await getApiKey();
  return !!key && key.length > 0;
};

/**
 * Validar formato de API key (básico)
 */
export const isValidApiKeyFormat = (apiKey: string): boolean => {
  // OpenAI keys empiezan con "sk-" y tienen al menos 40 caracteres
  return apiKey.startsWith('sk-') && apiKey.length >= 40;
};
