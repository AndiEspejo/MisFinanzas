// Servicio para procesar extractos con OpenAI GPT-5 Mini
import * as FileSystem from 'expo-file-system/legacy';
import * as SecureStore from 'expo-secure-store';
import { ImportedTransaction, detectCategory } from './csvImport';
import { Currency } from '../types/finance';

const OPENAI_API_KEY_STORAGE = 'openai_api_key';
const OPENAI_API_URL = 'https://api.openai.com/v1/chat/completions';
const MODEL = 'gpt-4o-mini';

// Guardar API key
export const saveGeminiApiKey = async (apiKey: string): Promise<void> => {
  await SecureStore.setItemAsync(OPENAI_API_KEY_STORAGE, apiKey);
};

// Obtener API key
export const getGeminiApiKey = async (): Promise<string | null> => {
  return await SecureStore.getItemAsync(OPENAI_API_KEY_STORAGE);
};

// Eliminar API key
export const removeGeminiApiKey = async (): Promise<void> => {
  await SecureStore.deleteItemAsync(OPENAI_API_KEY_STORAGE);
};

// Verificar si hay API key configurada
export const hasGeminiApiKey = async (): Promise<boolean> => {
  const key = await getGeminiApiKey();
  return !!key && key.length > 0;
};

// Estructura de transacción extraída
interface ExtractedTransaction {
  date: string; // YYYY-MM-DD
  description: string;
  amount: number;
  type: 'expense' | 'income';
  currency: string;
}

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

const OPENAI_FILES_URL = 'https://api.openai.com/v1/files';

// Subir archivo a OpenAI usando FileSystem.uploadAsync
const uploadFileToOpenAI = async (fileUri: string, apiKey: string): Promise<string> => {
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
    throw new Error(`Error al subir archivo: ${errorData?.error?.message || 'Error desconocido'}`);
  }

  const data = JSON.parse(response.body);
  return data.id; // file-xxx
};

// Eliminar archivo de OpenAI
const deleteFileFromOpenAI = async (fileId: string, apiKey: string): Promise<void> => {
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

// Procesar PDF con OpenAI GPT-5 Mini
export const processWithGemini = async (
  fileUri: string,
  mimeType: string
): Promise<ImportedTransaction[]> => {
  const apiKey = await getGeminiApiKey();
  
  if (!apiKey) {
    throw new Error('No hay API key de OpenAI configurada. Ve a Ajustes para agregarla.');
  }

  let fileId: string | null = null;

  try {
    // 1. Subir el archivo a OpenAI
    fileId = await uploadFileToOpenAI(fileUri, apiKey);

    // 2. Enviar mensaje con referencia al archivo
    const requestBody = {
      model: MODEL,
      messages: [
        {
          role: 'user',
          content: [
            {
              type: 'file',
              file: {
                file_id: fileId,
              },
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
        throw new Error('API key de OpenAI inválida. Verifica tu configuración en Ajustes.');
      }
      if (response.status === 429) {
        throw new Error('Límite de uso de OpenAI alcanzado. Intenta más tarde.');
      }
      throw new Error(`Error de OpenAI: ${errorData?.error?.message || response.statusText}`);
    }

    const data = await response.json();
    
    // Extraer texto de la respuesta
    const textResponse = data.choices?.[0]?.message?.content;
    
    if (!textResponse) {
      throw new Error('GPT-5 Mini no pudo extraer información del documento');
    }

    // Parsear JSON de la respuesta
    let parsed: { transactions: ExtractedTransaction[]; source: string; detectedCurrency: string };
    
    try {
      // Limpiar posibles marcadores de código
      const cleanJson = textResponse
        .replace(/```json\n?/g, '')
        .replace(/```\n?/g, '')
        .trim();
      
      parsed = JSON.parse(cleanJson);
    } catch (parseError) {
      console.error('Error parsing OpenAI response:', textResponse);
      throw new Error('No se pudo interpretar la respuesta. El formato del documento puede no ser compatible.');
    }

    if (!parsed.transactions || !Array.isArray(parsed.transactions)) {
      throw new Error('No se encontraron transacciones en el documento');
    }

    // Convertir a ImportedTransaction
    const transactions: ImportedTransaction[] = parsed.transactions.map((t, index) => {
      const currency = (t.currency?.toUpperCase() === 'USD' ? 'USD' : 'COP') as Currency;
      const isExpense = t.type === 'expense';
      const { categoryId, confidence } = detectCategory(t.description);
      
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

      return {
        id: `openai-${Date.now()}-${index}`,
        date: date.toISOString(),
        description: t.description?.slice(0, 100) || 'Sin descripción',
        amount: Math.round(Math.abs(t.amount) * 100), // Convertir a centavos
        rawDescription: t.description || '',
        suggestedCategoryId: categoryId,
        categoryConfidence: confidence,
        isExpense,
        currency,
        source: parsed.source || 'OpenAI Import',
      };
    });

    // Ordenar por fecha
    transactions.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

    // 3. Limpiar: eliminar archivo de OpenAI
    if (fileId) {
      await deleteFileFromOpenAI(fileId, apiKey);
    }

    return transactions;
  } catch (error: any) {
    // Limpiar archivo en caso de error
    if (fileId) {
      await deleteFileFromOpenAI(fileId, apiKey);
    }
    
    if (error.message?.includes('API key') || error.message?.includes('OpenAI')) {
      throw error;
    }
    console.error('OpenAI API error:', error);
    throw new Error('Error al procesar el documento. Verifica tu conexión a internet.');
  }
};

// Procesar texto pegado con OpenAI
export const processTextWithGemini = async (text: string): Promise<ImportedTransaction[]> => {
  const apiKey = await getGeminiApiKey();
  
  if (!apiKey) {
    throw new Error('No hay API key de OpenAI configurada. Ve a Ajustes para agregarla.');
  }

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
      throw new Error(`Error de OpenAI: ${errorData?.error?.message || response.statusText}`);
    }

    const data = await response.json();
    const textResponse = data.choices?.[0]?.message?.content;
    
    if (!textResponse) {
      throw new Error('GPT-5 Nano no pudo extraer información del texto');
    }

    const cleanJson = textResponse
      .replace(/```json\n?/g, '')
      .replace(/```\n?/g, '')
      .trim();
    
    const parsed = JSON.parse(cleanJson);

    if (!parsed.transactions || !Array.isArray(parsed.transactions)) {
      throw new Error('No se encontraron transacciones en el texto');
    }

    const transactions: ImportedTransaction[] = parsed.transactions.map((t: ExtractedTransaction, index: number) => {
      const currency = (t.currency?.toUpperCase() === 'USD' ? 'USD' : 'COP') as Currency;
      const isExpense = t.type === 'expense';
      const { categoryId, confidence } = detectCategory(t.description);
      
      let date: Date;
      try {
        date = new Date(t.date);
        if (isNaN(date.getTime())) date = new Date();
      } catch {
        date = new Date();
      }

      return {
        id: `openai-${Date.now()}-${index}`,
        date: date.toISOString(),
        description: t.description?.slice(0, 100) || 'Sin descripción',
        amount: Math.round(Math.abs(t.amount) * 100),
        rawDescription: t.description || '',
        suggestedCategoryId: categoryId,
        categoryConfidence: confidence,
        isExpense,
        currency,
        source: parsed.source || 'Texto importado',
      };
    });

    transactions.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

    return transactions;
  } catch (error: any) {
    if (error.message?.includes('API key') || error.message?.includes('OpenAI')) {
      throw error;
    }
    throw new Error('Error al procesar el texto con GPT-5 Nano.');
  }
};
