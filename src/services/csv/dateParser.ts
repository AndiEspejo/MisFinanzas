/**
 * Parser de fechas multi-formato
 * Soporta formatos colombianos, americanos e ISO
 */

/**
 * Parsear fecha en varios formatos
 * Prioriza formato LATAM (DD/MM/YYYY)
 */
export const parseDate = (dateStr: string): Date | null => {
  if (!dateStr) return null;
  
  const cleaned = dateStr.trim().replace(/"/g, '');
  
  // Intentar DD/MM/YYYY primero (más común en LATAM)
  const dmyMatch = cleaned.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})$/);
  if (dmyMatch) {
    const day = parseInt(dmyMatch[1]);
    const month = parseInt(dmyMatch[2]);
    const year = parseInt(dmyMatch[3]);
    
    // Si el día > 12, definitivamente es DD/MM/YYYY
    if (day > 12) {
      const date = new Date(year, month - 1, day);
      if (!isNaN(date.getTime())) return date;
    }
    // Si mes > 12, es MM/DD/YYYY
    else if (month > 12) {
      const date = new Date(year, day - 1, month);
      if (!isNaN(date.getTime())) return date;
    }
    // Ambiguo, asumir DD/MM/YYYY (estándar LATAM)
    else {
      const date = new Date(year, month - 1, day);
      if (!isNaN(date.getTime())) return date;
    }
  }
  
  // YYYY-MM-DD (ISO)
  const ymdMatch = cleaned.match(/^(\d{4})[\/\-](\d{1,2})[\/\-](\d{1,2})$/);
  if (ymdMatch) {
    const date = new Date(parseInt(ymdMatch[1]), parseInt(ymdMatch[2]) - 1, parseInt(ymdMatch[3]));
    if (!isNaN(date.getTime())) return date;
  }
  
  // DD/MM/YY
  const dmy2Match = cleaned.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{2})$/);
  if (dmy2Match) {
    let year = parseInt(dmy2Match[3]);
    year = year < 50 ? 2000 + year : 1900 + year;
    const date = new Date(year, parseInt(dmy2Match[2]) - 1, parseInt(dmy2Match[1]));
    if (!isNaN(date.getTime())) return date;
  }
  
  // Formato texto: "Jan 15, 2026" o "15 January 2026"
  const monthNames: { [key: string]: number } = {
    'jan': 0, 'ene': 0, 'enero': 0, 'january': 0,
    'feb': 1, 'febrero': 1, 'february': 1,
    'mar': 2, 'marzo': 2, 'march': 2,
    'apr': 3, 'abr': 3, 'abril': 3, 'april': 3,
    'may': 4, 'mayo': 4,
    'jun': 5, 'junio': 5, 'june': 5,
    'jul': 6, 'julio': 6, 'july': 6,
    'aug': 7, 'ago': 7, 'agosto': 7, 'august': 7,
    'sep': 8, 'sept': 8, 'septiembre': 8, 'september': 8,
    'oct': 9, 'octubre': 9, 'october': 9,
    'nov': 10, 'noviembre': 10, 'november': 10,
    'dec': 11, 'dic': 11, 'diciembre': 11, 'december': 11,
  };
  
  // "Jan 15, 2026"
  const textMatch1 = cleaned.match(/^([a-z]+)\s+(\d{1,2}),?\s+(\d{4})$/i);
  if (textMatch1) {
    const month = monthNames[textMatch1[1].toLowerCase()];
    if (month !== undefined) {
      const date = new Date(parseInt(textMatch1[3]), month, parseInt(textMatch1[2]));
      if (!isNaN(date.getTime())) return date;
    }
  }
  
  // "15 January 2026"
  const textMatch2 = cleaned.match(/^(\d{1,2})\s+([a-z]+)\s+(\d{4})$/i);
  if (textMatch2) {
    const month = monthNames[textMatch2[2].toLowerCase()];
    if (month !== undefined) {
      const date = new Date(parseInt(textMatch2[3]), month, parseInt(textMatch2[1]));
      if (!isNaN(date.getTime())) return date;
    }
  }
  
  // Último recurso: parseo directo
  const directParse = new Date(cleaned);
  if (!isNaN(directParse.getTime())) return directParse;
  
  return null;
};

/**
 * Formatear fecha a string ISO (YYYY-MM-DD)
 */
export const formatDateISO = (date: Date): string => {
  return date.toISOString().split('T')[0];
};

/**
 * Formatear fecha para mostrar (DD/MM/YYYY)
 */
export const formatDateDisplay = (date: Date | string): string => {
  const d = typeof date === 'string' ? new Date(date) : date;
  const day = d.getDate().toString().padStart(2, '0');
  const month = (d.getMonth() + 1).toString().padStart(2, '0');
  const year = d.getFullYear();
  return `${day}/${month}/${year}`;
};

/**
 * Extraer año y mes de una fecha (para agrupación)
 */
export const getYearMonth = (date: Date | string): string => {
  const d = typeof date === 'string' ? new Date(date) : date;
  return `${d.getFullYear()}-${(d.getMonth() + 1).toString().padStart(2, '0')}`;
};
