/**
 * Cliente de OpenAI para procesamiento de documentos
 */

import * as FileSystem from 'expo-file-system/legacy';
import { getApiKey } from './apiKeyManager';
import { ExtractedTransaction, AIExtractionResponse, ProcessingOptions } from './types';
import { ImportedTransaction } from '../../types/csv';
import { Currency } from '../../types/finance';
import { detectCategory } from '../csv/categoryDetector';

// Configuración
const OPENAI_API_URL = 'https://api.openai.com/v1/chat/completions';
const OPENAI_FILES_URL = 'https://api.openai.com/v1/files';
const MODEL = 'gpt-4o-mini';

// Prompt para extracción
const EXTRACTION_PROMPT = `Analiza este extracto bancario o de plataforma financiera y extrae TODAS las transacciones.

Para cada transacción, devuelve un JSON con este formato exacto:
{
  "transactions": [
    {
      "date": "YYYY-MM-DD",
      "description": "descripción del comercio o transacción",
      "amount": 123.45,
      "type": "expense" o "income",
      "currency": "USD" o "COP"
    }
  ],
  "source": "nombre de la plataforma (Airtm, Dollar App, Bancolombia, etc.)",
  "detectedCurrency": "USD" o "COP"
}

Reglas importantes:
- El amount siempre debe ser POSITIVO (número sin signo)
- Usa "expense" para débitos, retiros, compras, pagos, envíos
- Usa "income" para créditos, depósitos, recibidos, abonos
- La fecha debe estar en formato YYYY-MM-DD
- Si la moneda no es clara, infiere basándote en los montos (grandes = COP, pequeños = USD)
- Incluye TODAS las transacciones que encuentres
- No incluyas saldos, solo movimientos

Responde SOLO con el JSON, sin explicaciones adicionales ni markdown.`;

/**
 * Errores personalizados del cliente
 */
export class OpenAIError extends Error {
  constructor(
    message: string,
    public code: 'NO_API_KEY' | 'INVALID_API_KEY' | 'RATE_LIMIT' | 'NETWORK' | 'PARSE_ERROR' | 'UNKNOWN'
  ) {
    super(message);
    this.name = 'OpenAIError';
  }
}

/**
 * Subir archivo a OpenAI
 */
const uploadFile = async (fileUri: string, apiKey: string): Promise<string> => {
  const response = await FileSystem.uploadAsync(OPENAI_FILES_URL, fileUri, {
    httpMethod: 'POST',
    uploadType: FileSystem.FileSystemUploadType.MULTIPART,
    fieldName: 'file',
    parameters: {
      purpose: 'user_data',
    },
    headers: {
      'Authorization': `Bearer ${apiKey}`,
    },
  });

  if (response.status !== 200) {
    const errorData = JSON.parse(response.body || '{}');
    throw new OpenAIError(
      `Error al subir archivo: ${errorData?.error?.message || 'Error desconocido'}`,
      'NETWORK'
    );
  }

  const data = JSON.parse(response.body);
  return data.id;
};

/**
 * Eliminar archivo de OpenAI
 */
const deleteFile = async (fileId: string, apiKey: string): Promise<void> => {
  try {
    await fetch(`${OPENAI_FILES_URL}/${fileId}`, {
      method: 'DELETE',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
      },
    });
  } catch {
    // Ignorar errores al eliminar
  }
};

/**
 * Parsear respuesta de OpenAI
 */
const parseResponse = (textResponse: string): AIExtractionResponse => {
  try {
    const cleanJson = textResponse
      .replace(/```json\n?/g, '')
      .replace(/```\n?/g, '')
      .trim();
    
    const parsed = JSON.parse(cleanJson);
    
    if (!parsed.transactions || !Array.isArray(parsed.transactions)) {
      throw new OpenAIError('No se encontraron transacciones en el documento', 'PARSE_ERROR');
    }
    
    return parsed;
  } catch (error) {
    if (error instanceof OpenAIError) throw error;
    console.error('Error parsing OpenAI response:', textResponse);
    throw new OpenAIError(
      'No se pudo interpretar la respuesta. El formato del documento puede no ser compatible.',
      'PARSE_ERROR'
    );
  }
};

/**
 * Convertir transacciones extraídas al formato de la app
 */
const convertToImportedTransactions = (
  extracted: ExtractedTransaction[],
  source: string
): ImportedTransaction[] => {
  return extracted.map((t, index) => {
    const currency = (t.currency?.toUpperCase() === 'USD' ? 'USD' : 'COP') as Currency;
    const isExpense = t.type === 'expense';
    const category = detectCategory(t.description);
    
    // Parsear fecha
    let date: Date;
    try {
      date = new Date(t.date);
      if (isNaN(date.getTime())) {
        date = new Date();
      }
    } catch {
      date = new Date();
    }

    const yearMonth = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;

    return {
      id: `openai-${Date.now()}-${index}`,
      date: date.toISOString(),
      description: t.description?.slice(0, 100) || 'Sin descripción',
      amount: Math.round(Math.abs(t.amount) * 100), // Convertir a centavos
      originalAmount: Math.abs(t.amount),
      currency,
      type: isExpense ? 'expense' : 'income',
      category: category.categoryId,
      isTransfer: false,
      source: source || 'OpenAI Import',
      selected: true,
      yearMonth,
    };
  });
};

/**
 * Procesar archivo PDF/imagen con OpenAI GPT-4o-mini
 */
export const processFile = async (
  fileUri: string,
  _mimeType: string,
  options?: ProcessingOptions
): Promise<ImportedTransaction[]> => {
  const apiKey = await getApiKey();
  
  if (!apiKey) {
    throw new OpenAIError(
      'No hay API key de OpenAI configurada. Ve a Ajustes para agregarla.',
      'NO_API_KEY'
    );
  }

  let fileId: string | null = null;

  try {
    options?.onProgress?.('Subiendo archivo...');
    fileId = await uploadFile(fileUri, apiKey);

    options?.onProgress?.('Procesando con AI...');
    const requestBody = {
      model: MODEL,
      messages: [
        {
          role: 'user',
          content: [
            {
              type: 'file',
              file: { file_id: fileId },
            },
            {
              type: 'text',
              text: EXTRACTION_PROMPT,
            },
          ],
        },
      ],
      max_tokens: 4096,
      temperature: 0.1,
    };

    const response = await fetch(OPENAI_API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
      },
      body: JSON.stringify(requestBody),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      if (response.status === 401) {
        throw new OpenAIError(
          'API key de OpenAI inválida. Verifica tu configuración en Ajustes.',
          'INVALID_API_KEY'
        );
      }
      if (response.status === 429) {
        throw new OpenAIError(
          'Límite de uso de OpenAI alcanzado. Intenta más tarde.',
          'RATE_LIMIT'
        );
      }
      throw new OpenAIError(
        `Error de OpenAI: ${errorData?.error?.message || response.statusText}`,
        'UNKNOWN'
      );
    }

    const data = await response.json();
    const textResponse = data.choices?.[0]?.message?.content;
    
    if (!textResponse) {
      throw new OpenAIError(
        'GPT-4o-mini no pudo extraer información del documento',
        'PARSE_ERROR'
      );
    }

    options?.onProgress?.('Procesando resultados...');
    const parsed = parseResponse(textResponse);
    const transactions = convertToImportedTransactions(parsed.transactions, parsed.source);

    // Ordenar por fecha
    transactions.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

    return transactions;
  } finally {
    // Limpiar archivo de OpenAI
    if (fileId && apiKey) {
      await deleteFile(fileId, apiKey);
    }
  }
};

/**
 * Procesar texto con OpenAI GPT-4o-mini
 */
export const processText = async (
  text: string,
  options?: ProcessingOptions
): Promise<ImportedTransaction[]> => {
  const apiKey = await getApiKey();
  
  if (!apiKey) {
    throw new OpenAIError(
      'No hay API key de OpenAI configurada. Ve a Ajustes para agregarla.',
      'NO_API_KEY'
    );
  }

  options?.onProgress?.('Procesando con AI...');

  const requestBody = {
    model: MODEL,
    messages: [
      {
        role: 'user',
        content: `${EXTRACTION_PROMPT}\n\nTexto del extracto:\n${text}`,
      },
    ],
    max_tokens: 4096,
    temperature: 0.1,
  };

  try {
    const response = await fetch(OPENAI_API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
      },
      body: JSON.stringify(requestBody),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new OpenAIError(
        `Error de OpenAI: ${errorData?.error?.message || response.statusText}`,
        'UNKNOWN'
      );
    }

    const data = await response.json();
    const textResponse = data.choices?.[0]?.message?.content;
    
    if (!textResponse) {
      throw new OpenAIError(
        'GPT-4o-mini no pudo extraer información del texto',
        'PARSE_ERROR'
      );
    }

    const parsed = parseResponse(textResponse);
    const transactions = convertToImportedTransactions(parsed.transactions, parsed.source);

    transactions.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

    return transactions;
  } catch (error) {
    if (error instanceof OpenAIError) throw error;
    throw new OpenAIError(
      'Error al procesar el texto. Verifica tu conexión a internet.',
      'NETWORK'
    );
  }
};
