/**
 * Detector de fuente/banco del archivo importado
 */

import { DataSource } from '../../types/csv';

/**
 * Detectar la fuente del CSV (banco/plataforma)
 */
export const detectSource = (headers: string[], content: string): DataSource => {
  const headerStr = headers.join(' ').toLowerCase();
  const contentLower = content.toLowerCase();
  
  // Bancos colombianos
  if (contentLower.includes('bancolombia') || headerStr.includes('bancolombia')) {
    return 'Bancolombia';
  }
  if (contentLower.includes('davivienda') || headerStr.includes('davivienda')) {
    return 'Davivienda';
  }
  if (contentLower.includes('nequi') || headerStr.includes('nequi')) {
    return 'Nequi';
  }
  if (contentLower.includes('daviplata') || headerStr.includes('daviplata')) {
    return 'Daviplata';
  }
  if (contentLower.includes('bbva') || headerStr.includes('bbva')) {
    return 'BBVA';
  }
  if (contentLower.includes('scotiabank') || contentLower.includes('colpatria')) {
    return 'Scotiabank Colpatria';
  }
  
  // Plataformas USD
  if (contentLower.includes('airtm') || headerStr.includes('airtm')) {
    return 'Airtm';
  }
  if (contentLower.includes('dollar app') || contentLower.includes('dollarapp')) {
    return 'Dollar App';
  }
  if (contentLower.includes('paypal') || headerStr.includes('paypal')) {
    return 'PayPal';
  }
  if (contentLower.includes('wise') || contentLower.includes('transferwise')) {
    return 'Wise';
  }
  if (contentLower.includes('payoneer')) {
    return 'Payoneer';
  }
  
  // Detectar por estructura de headers
  if (headerStr.includes('fee') && headerStr.includes('balance')) {
    return 'Airtm';
  }
  if (headerStr.includes('débito') || headerStr.includes('crédito')) {
    return 'Banco Colombiano';
  }
  
  return 'Desconocido';
};

/**
 * Determinar si una fuente maneja USD
 */
export const isUSDSource = (source: DataSource): boolean => {
  const usdSources: DataSource[] = ['Airtm', 'Dollar App', 'PayPal', 'Wise', 'Payoneer'];
  return usdSources.includes(source);
};

/**
 * Determinar si una fuente maneja COP
 */
export const isCOPSource = (source: DataSource): boolean => {
  const copSources: DataSource[] = [
    'Bancolombia', 'Davivienda', 'Nequi', 'Daviplata', 
    'BBVA', 'Scotiabank Colpatria', 'Banco Colombiano'
  ];
  return copSources.includes(source);
};

/**
 * Obtener icono para una fuente
 */
export const getSourceIcon = (source: DataSource): string => {
  const icons: { [key in DataSource]: string } = {
    'Bancolombia': '🏦',
    'Davivienda': '🏦',
    'Nequi': '💜',
    'Daviplata': '🧡',
    'BBVA': '🏦',
    'Scotiabank Colpatria': '🏦',
    'Airtm': '💵',
    'Dollar App': '💵',
    'PayPal': '💳',
    'Wise': '💱',
    'Payoneer': '💳',
    'Banco Colombiano': '🏦',
    'Desconocido': '📄',
  };
  return icons[source];
};
