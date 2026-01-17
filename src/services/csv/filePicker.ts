/**
 * Utilidades para seleccionar archivos
 */

import * as DocumentPicker from 'expo-document-picker';
import * as FileSystem from 'expo-file-system';

/**
 * Seleccionar archivo CSV/texto
 */
export const pickCSVFile = async (): Promise<string | null> => {
  try {
    const result = await DocumentPicker.getDocumentAsync({
      type: ['text/csv', 'text/comma-separated-values', 'application/csv', 'text/plain', '*/*'],
      copyToCacheDirectory: true,
    });
    
    if (result.canceled || !result.assets?.[0]) {
      return null;
    }
    
    const file = result.assets[0];
    const content = await FileSystem.readAsStringAsync(file.uri);
    
    return content;
  } catch (error) {
    console.error('Error picking file:', error);
    throw new Error('Error al seleccionar el archivo');
  }
};

/**
 * Obtener información del archivo seleccionado
 */
export interface FileInfo {
  name: string;
  size: number;
  uri: string;
  mimeType?: string;
}

export const pickFileWithInfo = async (): Promise<{ content: string; info: FileInfo } | null> => {
  try {
    const result = await DocumentPicker.getDocumentAsync({
      type: ['text/csv', 'text/comma-separated-values', 'application/csv', 'text/plain', '*/*'],
      copyToCacheDirectory: true,
    });
    
    if (result.canceled || !result.assets?.[0]) {
      return null;
    }
    
    const file = result.assets[0];
    const content = await FileSystem.readAsStringAsync(file.uri);
    
    return {
      content,
      info: {
        name: file.name,
        size: file.size ?? 0,
        uri: file.uri,
        mimeType: file.mimeType,
      },
    };
  } catch (error) {
    console.error('Error picking file:', error);
    throw new Error('Error al seleccionar el archivo');
  }
};

/**
 * Verificar si el contenido parece ser un CSV válido
 */
export const isValidCSVContent = (content: string): boolean => {
  const lines = content.split(/\r?\n/).filter(line => line.trim());
  
  // Debe tener al menos 2 líneas (header + data)
  if (lines.length < 2) return false;
  
  // Debe tener al menos un delimitador común
  const delimiters = [',', ';', '\t', '|'];
  const hasDelimiter = delimiters.some(d => lines[0].includes(d));
  
  return hasDelimiter;
};
