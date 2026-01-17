/**
 * Detector de formato CSV
 */

import { CSVFormat, DataSource } from '../../types/csv';

/**
 * Detectar el formato del CSV basado en la fuente y headers
 */
export const detectCSVFormat = (
  source: DataSource,
  headers: string[]
): CSVFormat => {
  const headerLower = headers.map(h => h.toLowerCase());
  
  // Formato Airtm
  if (source === 'Airtm') {
    return {
      dateColumn: findColumn(headerLower, ['date', 'fecha', 'created']),
      descriptionColumn: findColumn(headerLower, ['description', 'descripción', 'concept', 'concepto', 'type']),
      amountColumn: findColumn(headerLower, ['amount', 'monto', 'valor']),
      balanceColumn: findColumn(headerLower, ['balance', 'saldo']),
      feeColumn: findColumn(headerLower, ['fee', 'comisión', 'tarifa']),
      typeColumn: findColumn(headerLower, ['type', 'tipo']),
      separator: ',',
      dateFormat: 'YYYY-MM-DD',
      currency: 'USD',
    };
  }
  
  // Formato Bancolombia
  if (source === 'Bancolombia') {
    return {
      dateColumn: findColumn(headerLower, ['fecha', 'date']),
      descriptionColumn: findColumn(headerLower, ['descripción', 'descripcion', 'concepto']),
      amountColumn: findColumn(headerLower, ['valor', 'monto', 'amount']),
      balanceColumn: findColumn(headerLower, ['saldo', 'balance']),
      debitColumn: findColumn(headerLower, ['débito', 'debito', 'cargo']),
      creditColumn: findColumn(headerLower, ['crédito', 'credito', 'abono']),
      separator: ';',
      dateFormat: 'DD/MM/YYYY',
      currency: 'COP',
    };
  }
  
  // Formato Davivienda
  if (source === 'Davivienda') {
    return {
      dateColumn: findColumn(headerLower, ['fecha', 'date']),
      descriptionColumn: findColumn(headerLower, ['descripción', 'descripcion', 'concepto', 'movimiento']),
      amountColumn: findColumn(headerLower, ['valor', 'monto']),
      debitColumn: findColumn(headerLower, ['débito', 'debito', 'retiro']),
      creditColumn: findColumn(headerLower, ['crédito', 'credito', 'depósito', 'deposito']),
      balanceColumn: findColumn(headerLower, ['saldo']),
      separator: ',',
      dateFormat: 'DD/MM/YYYY',
      currency: 'COP',
    };
  }
  
  // Formato Nequi
  if (source === 'Nequi') {
    return {
      dateColumn: findColumn(headerLower, ['fecha', 'date']),
      descriptionColumn: findColumn(headerLower, ['descripción', 'detalle', 'concepto']),
      amountColumn: findColumn(headerLower, ['valor', 'monto']),
      typeColumn: findColumn(headerLower, ['tipo', 'type']),
      separator: ',',
      dateFormat: 'DD/MM/YYYY',
      currency: 'COP',
    };
  }
  
  // Formato PayPal
  if (source === 'PayPal') {
    return {
      dateColumn: findColumn(headerLower, ['date', 'fecha']),
      descriptionColumn: findColumn(headerLower, ['description', 'name', 'nombre']),
      amountColumn: findColumn(headerLower, ['gross', 'amount', 'net']),
      feeColumn: findColumn(headerLower, ['fee']),
      balanceColumn: findColumn(headerLower, ['balance']),
      typeColumn: findColumn(headerLower, ['type', 'tipo']),
      separator: ',',
      dateFormat: 'MM/DD/YYYY',
      currency: 'USD',
    };
  }
  
  // Formato Wise
  if (source === 'Wise') {
    return {
      dateColumn: findColumn(headerLower, ['date', 'created on']),
      descriptionColumn: findColumn(headerLower, ['description', 'merchant']),
      amountColumn: findColumn(headerLower, ['amount', 'target amount']),
      feeColumn: findColumn(headerLower, ['fee', 'total fees']),
      balanceColumn: findColumn(headerLower, ['running balance']),
      separator: ',',
      dateFormat: 'YYYY-MM-DD',
      currency: 'USD',
    };
  }
  
  // Formato genérico / desconocido
  return {
    dateColumn: findColumn(headerLower, ['fecha', 'date', 'created', 'timestamp']),
    descriptionColumn: findColumn(headerLower, ['descripción', 'descripcion', 'description', 'concepto', 'detalle']),
    amountColumn: findColumn(headerLower, ['monto', 'valor', 'amount', 'total']),
    balanceColumn: findColumn(headerLower, ['saldo', 'balance']),
    separator: detectSeparator(headers),
    dateFormat: 'auto',
    currency: 'auto',
  };
};

/**
 * Buscar columna por posibles nombres
 */
const findColumn = (headers: string[], possibleNames: string[]): number => {
  for (const name of possibleNames) {
    const index = headers.findIndex(h => h.includes(name));
    if (index !== -1) return index;
  }
  return -1;
};

/**
 * Detectar separador del CSV
 */
const detectSeparator = (headers: string[]): string => {
  // Si tenemos headers, asumimos que ya fueron parseados
  // Intentamos detectar por el contenido original si está disponible
  return ',';
};

/**
 * Validar que el formato tiene las columnas mínimas
 */
export const validateFormat = (format: CSVFormat): { valid: boolean; missing: string[] } => {
  const missing: string[] = [];
  
  if (format.dateColumn === -1) {
    missing.push('fecha');
  }
  
  if (format.descriptionColumn === -1) {
    missing.push('descripción');
  }
  
  // Necesitamos al menos una columna de monto (amount, debit/credit)
  if (format.amountColumn === -1 && format.debitColumn === -1 && format.creditColumn === -1) {
    missing.push('monto');
  }
  
  return {
    valid: missing.length === 0,
    missing,
  };
};
