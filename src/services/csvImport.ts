// Servicio de importación de CSV bancarios, Airtm y Dollar App
import * as DocumentPicker from 'expo-document-picker';
import * as FileSystem from 'expo-file-system';
import { Currency } from '../types/finance';

// Tipo para transacción importada
export interface ImportedTransaction {
  id: string;
  date: string;
  description: string;
  amount: number; // En centavos, siempre positivo
  rawDescription: string;
  suggestedCategoryId: string;
  categoryConfidence: number; // 0-1
  isExpense: boolean;
  currency: Currency;
  source: string; // Nombre del banco/plataforma detectado
}

// Tipo para el resultado del análisis
export interface ImportAnalysis {
  period: {
    startDate: string;
    endDate: string;
    months: string[];
  };
  source: string;
  currency: Currency;
  totalExpenses: number;
  totalIncome: number;
  netBalance: number;
  transactionCount: number;
  expensesByCategory: { [categoryId: string]: number };
  expensesByMonth: { [month: string]: number };
  topMerchants: { name: string; total: number; count: number }[];
  largestExpenses: ImportedTransaction[];
  dailyAverage: number;
  transactions: ImportedTransaction[];
}

// Palabras clave para categorización automática
const CATEGORY_KEYWORDS: { [categoryId: string]: string[] } = {
  alimentacion: [
    'restaurante', 'restaurant', 'comida', 'food', 'rappi', 'ifood', 'uber eats',
    'domicilio', 'delivery', 'mcdonalds', 'burger', 'pizza', 'sushi', 'pollo',
    'subway', 'kfc', 'starbucks', 'juan valdez', 'cafe', 'panaderia', 'supermercado',
    'exito', 'jumbo', 'carulla', 'olimpica', 'd1', 'ara', 'mercado', 'tienda',
    'fruver', 'carniceria', 'pescaderia', 'almuerzo', 'desayuno', 'cena',
    'crepes', 'wok', 'frisby', 'kokoriko', 'el corral', 'presto', 'archies',
    'doordash', 'grubhub', 'postmates', 'grocery', 'whole foods', 'trader joe',
    'costco', 'walmart', 'target food', 'chipotle', 'taco bell', 'wendys',
    'dunkin', 'panera', 'chick-fil-a'
  ],
  transporte: [
    'uber', 'didi', 'cabify', 'taxi', 'beat', 'indriver', 'gasolina', 'gas',
    'combustible', 'parqueadero', 'parking', 'peaje', 'terpel', 'primax',
    'texaco', 'mobil', 'esso', 'biomax', 'transmilenio', 'metro', 'sitp',
    'bus', 'mio', 'metrolinea', 'estacion', 'lavadero', 'autolavado',
    'lyft', 'shell', 'chevron', 'exxon', 'bp gas', 'sunoco', 'toll'
  ],
  vivienda: [
    'arriendo', 'alquiler', 'rent', 'hipoteca', 'administracion', 'inmobiliaria',
    'propiedad', 'apartamento', 'casa', 'mortgage', 'lease', 'landlord'
  ],
  servicios: [
    'epm', 'electricidad', 'luz', 'agua', 'gas natural', 'acueducto', 'energia',
    'codensa', 'vanti', 'enel', 'celsia', 'emcali', 'gases de occidente',
    'internet', 'telefono', 'claro', 'movistar', 'tigo', 'une', 'etb', 'wom',
    'virgin', 'directv', 'att', 'verizon', 't-mobile', 'comcast', 'xfinity',
    'spectrum', 'cox', 'frontier'
  ],
  suscripciones: [
    'netflix', 'spotify', 'disney', 'hbo', 'amazon prime', 'youtube', 'apple',
    'hulu', 'paramount', 'peacock', 'crunchyroll', 'audible', 'kindle',
    'dropbox', 'icloud', 'google one', 'microsoft 365', 'adobe', 'canva',
    'notion', 'slack', 'zoom', 'chatgpt', 'openai', 'github', 'figma'
  ],
  salud: [
    'farmacia', 'drogueria', 'drogas', 'medicina', 'medico', 'doctor', 'clinica',
    'hospital', 'eps', 'cita medica', 'laboratorio', 'examen', 'cruz verde',
    'la rebaja', 'farmatodo', 'locatel', 'colsubsidio salud', 'compensar',
    'sura', 'sanitas', 'dental', 'odontologia', 'optica', 'gafas', 'lentes',
    'cvs', 'walgreens', 'rite aid', 'pharmacy', 'health', 'medical', 'clinic'
  ],
  educacion: [
    'universidad', 'colegio', 'escuela', 'curso', 'academia', 'libro', 'libreria',
    'papeleria', 'udemy', 'coursera', 'platzi', 'duolingo', 'matricula', 'pension',
    'seminario', 'diplomado', 'maestria', 'especializacion', 'skillshare',
    'masterclass', 'linkedin learning', 'codecademy', 'treehouse'
  ],
  entretenimiento: [
    'cine', 'cinecolombia', 'cinemark', 'procinal', 'teatro', 'concierto',
    'evento', 'ticketmaster', 'tuboleta', 'bar', 'discoteca', 'club', 'billar',
    'bolos', 'bowling', 'karaoke', 'parque', 'museo', 'zoo', 'videojuegos',
    'playstation', 'xbox', 'nintendo', 'steam', 'juego', 'amc', 'regal',
    'game', 'arcade', 'entertainment', 'cinema', 'movie'
  ],
  ropa: [
    'zara', 'hm', 'forever', 'bershka', 'pull and bear', 'stradivarius', 'mango',
    'arturo calle', 'tennis', 'studio f', 'ela', 'adidas', 'nike', 'puma',
    'reebok', 'converse', 'vans', 'bata', 'calzado', 'zapatos', 'ropa', 'falabella',
    'paris', 'ripley', 'pepe ganga', 'offcorss', 'baby fresh', 'chevignon',
    'gap', 'old navy', 'uniqlo', 'nordstrom', 'macys', 'kohls', 'tjmaxx',
    'marshalls', 'ross', 'burlington', 'foot locker', 'finish line'
  ],
  cuidado_personal: [
    'peluqueria', 'barberia', 'salon', 'spa', 'masaje', 'manicure', 'pedicure',
    'gym', 'gimnasio', 'bodytech', 'smartfit', 'spinning', 'yoga', 'crossfit',
    'cosmeticos', 'maquillaje', 'perfume', 'crema', 'shampoo', 'sephora',
    'ulta', 'bath body', 'planet fitness', 'la fitness', 'equinox', '24 hour'
  ],
  mascotas: [
    'veterinaria', 'pet', 'mascota', 'perro', 'gato', 'agrocampo', 'gabrica',
    'pet shop', 'concentrado', 'purina', 'dog chow', 'pedigree', 'royal canin',
    'petco', 'petsmart', 'chewy', 'vet'
  ],
  hogar: [
    'homecenter', 'sodimac', 'easy', 'home sentry', 'alkosto', 'ktronix',
    'muebles', 'ikea', 'tugó', 'spring', 'colchon', 'electrodomestico',
    'decoracion', 'jardin', 'ferreteria', 'home depot', 'lowes', 'bed bath',
    'wayfair', 'crate barrel', 'pottery barn', 'williams sonoma', 'furniture'
  ],
  tecnologia: [
    'apple store', 'samsung', 'huawei', 'xiaomi', 'mac center', 'ishop', 'ktronix',
    'alkosto', 'falabella tech', 'mercado libre', 'amazon', 'linio', 'exito tech',
    'computador', 'laptop', 'celular', 'tablet', 'audifonos', 'software',
    'best buy', 'newegg', 'b&h', 'micro center'
  ],
  viajes: [
    'avianca', 'latam', 'viva air', 'wingo', 'satena', 'aerolinea', 'vuelo',
    'flight', 'hotel', 'hostal', 'airbnb', 'booking', 'despegar', 'kayak',
    'trivago', 'expedia', 'viaje', 'travel', 'turismo', 'maleta', 'pasaporte',
    'united', 'delta', 'american airlines', 'southwest', 'jetblue', 'spirit',
    'marriott', 'hilton', 'hyatt', 'vrbo', 'tripadvisor'
  ],
  regalos: [
    'regalo', 'gift', 'donacion', 'caridad', 'fundacion', 'flores', 'floristeria',
    'hallmark', 'charity', 'donation'
  ],
  seguros: [
    'seguro', 'insurance', 'poliza', 'sura', 'allianz', 'mapfre', 'liberty',
    'bolivar', 'colpatria seguros', 'axa', 'soat', 'geico', 'state farm',
    'progressive', 'allstate', 'farmers'
  ],
  impuestos: [
    'dian', 'impuesto', 'tax', 'retencion', 'iva', 'declaracion', 'hacienda',
    'irs', 'turbotax', 'h&r block'
  ],
  deudas: [
    'cuota', 'credito', 'prestamo', 'pago tarjeta', 'avance', 'interes',
    'financiacion', 'leasing', 'loan', 'payment', 'credit card payment'
  ],
  trabajo: [
    'papeleria', 'oficina', 'coworking', 'wework', 'impresion', 'tinta',
    'negocio', 'inversion', 'capital', 'office', 'staples', 'office depot',
    // Plataformas freelance (ingresos)
    'fiverr', 'upwork', 'freelancer', 'toptal', 'payoneer'
  ],
  // Transferencias (para identificar y posiblemente excluir)
  transferencias: [
    'transferencia', 'transfer', 'wire', 'zelle', 'venmo', 'cashapp',
    'paypal', 'wise', 'remitly', 'xoom', 'western union', 'moneygram',
    'airtm', 'dollar app', 'nequi', 'daviplata', 'pse'
  ],
};

// Generar ID único
const generateId = (): string => {
  return Date.now().toString(36) + Math.random().toString(36).substr(2);
};

// Detectar categoría basada en la descripción
export const detectCategory = (description: string): { categoryId: string; confidence: number } => {
  const lowerDesc = description.toLowerCase();
  
  let bestMatch = { categoryId: 'otros', confidence: 0 };
  
  for (const [categoryId, keywords] of Object.entries(CATEGORY_KEYWORDS)) {
    // Saltamos transferencias para categorización normal
    if (categoryId === 'transferencias') continue;
    
    for (const keyword of keywords) {
      if (lowerDesc.includes(keyword.toLowerCase())) {
        const confidence = Math.min((keyword.length / 10) * 0.5 + 0.4, 0.95);
        if (confidence > bestMatch.confidence) {
          bestMatch = { categoryId, confidence };
        }
      }
    }
  }
  
  if (bestMatch.confidence === 0) {
    bestMatch = { categoryId: 'otros', confidence: 0.1 };
  }
  
  return bestMatch;
};

// Detectar si es una transferencia entre cuentas
export const isTransfer = (description: string): boolean => {
  const lowerDesc = description.toLowerCase();
  const transferKeywords = CATEGORY_KEYWORDS.transferencias;
  return transferKeywords.some(keyword => lowerDesc.includes(keyword.toLowerCase()));
};

// Parsear fecha en varios formatos
const parseDate = (dateStr: string): Date | null => {
  if (!dateStr) return null;
  
  const cleaned = dateStr.trim().replace(/"/g, '');
  
  // Formatos comunes
  const formats = [
    // DD/MM/YYYY o DD-MM-YYYY
    { regex: /^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})$/, order: 'dmy' },
    // YYYY-MM-DD o YYYY/MM/DD
    { regex: /^(\d{4})[\/\-](\d{1,2})[\/\-](\d{1,2})$/, order: 'ymd' },
    // DD/MM/YY
    { regex: /^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{2})$/, order: 'dmy2' },
    // MM/DD/YYYY (formato americano)
    { regex: /^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})$/, order: 'mdy' },
  ];
  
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
  
  // YYYY-MM-DD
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
  
  // Último recurso: parseo directo
  const directParse = new Date(cleaned);
  if (!isNaN(directParse.getTime())) return directParse;
  
  return null;
};

// Parsear monto (maneja formatos colombianos, americanos y USD)
const parseAmount = (amountStr: string): number | null => {
  if (!amountStr) return null;
  
  let cleaned = amountStr.trim().replace(/"/g, '');
  
  // Detectar signo negativo
  const isNegative = cleaned.includes('-') || cleaned.includes('(');
  cleaned = cleaned.replace(/[\-\(\)]/g, '');
  
  // Remover símbolos de moneda
  cleaned = cleaned.replace(/[$€COP\s]/gi, '');
  
  // Detectar formato
  // Si tiene punto seguido de exactamente 2 dígitos al final = decimal americano
  // Si tiene coma seguida de exactamente 2 dígitos al final = decimal europeo/colombiano
  
  if (/\.\d{2}$/.test(cleaned) && !cleaned.includes(',')) {
    // Formato americano: 1234.56
    // No hacer nada
  } else if (/,\d{2}$/.test(cleaned) && !cleaned.includes('.')) {
    // Formato europeo: 1234,56
    cleaned = cleaned.replace(',', '.');
  } else if (/\.\d{3}/.test(cleaned) && /,\d{2}$/.test(cleaned)) {
    // Formato colombiano: 1.234.567,89
    cleaned = cleaned.replace(/\./g, '').replace(',', '.');
  } else if (/,\d{3}/.test(cleaned) && /\.\d{2}$/.test(cleaned)) {
    // Formato americano con comas: 1,234,567.89
    cleaned = cleaned.replace(/,/g, '');
  } else if (/\.\d{3}/.test(cleaned)) {
    // Solo puntos como separador de miles: 1.234.567
    cleaned = cleaned.replace(/\./g, '');
  } else if (/,\d{3}/.test(cleaned)) {
    // Solo comas como separador de miles: 1,234,567
    cleaned = cleaned.replace(/,/g, '');
  }
  
  const amount = parseFloat(cleaned);
  if (isNaN(amount)) return null;
  
  return isNegative ? -amount : amount;
};

// Detectar moneda basada en los montos
const detectCurrency = (amounts: number[]): Currency => {
  if (amounts.length === 0) return 'COP';
  
  // Calcular el promedio de montos absolutos
  const avgAmount = amounts.reduce((sum, a) => sum + Math.abs(a), 0) / amounts.length;
  
  // Si el promedio es mayor a 1000, probablemente es COP
  // USD típicamente tiene transacciones < 500 en promedio
  return avgAmount > 500 ? 'COP' : 'USD';
};

// Detectar la fuente del CSV (banco/plataforma)
const detectSource = (headers: string[], content: string): string => {
  const headerStr = headers.join(' ').toLowerCase();
  const contentLower = content.toLowerCase();
  
  // Bancos colombianos
  if (contentLower.includes('bancolombia') || headerStr.includes('bancolombia')) return 'Bancolombia';
  if (contentLower.includes('davivienda') || headerStr.includes('davivienda')) return 'Davivienda';
  if (contentLower.includes('nequi') || headerStr.includes('nequi')) return 'Nequi';
  if (contentLower.includes('daviplata') || headerStr.includes('daviplata')) return 'Daviplata';
  if (contentLower.includes('bbva') || headerStr.includes('bbva')) return 'BBVA';
  if (contentLower.includes('scotiabank') || contentLower.includes('colpatria')) return 'Scotiabank Colpatria';
  
  // Plataformas USD
  if (contentLower.includes('airtm') || headerStr.includes('airtm')) return 'Airtm';
  if (contentLower.includes('dollar app') || contentLower.includes('dollarapp')) return 'Dollar App';
  if (contentLower.includes('paypal') || headerStr.includes('paypal')) return 'PayPal';
  if (contentLower.includes('wise') || contentLower.includes('transferwise')) return 'Wise';
  if (contentLower.includes('payoneer')) return 'Payoneer';
  
  // Detectar por estructura de headers
  if (headerStr.includes('fee') && headerStr.includes('balance')) return 'Airtm';
  if (headerStr.includes('débito') || headerStr.includes('crédito')) return 'Banco Colombiano';
  
  return 'Desconocido';
};

// Estructura de formato CSV detectado
interface CSVFormat {
  dateColumn: number;
  descriptionColumn: number;
  amountColumn: number;
  creditColumn?: number;
  debitColumn?: number;
  balanceColumn?: number;
  feeColumn?: number;
  delimiter: string;
  hasHeader: boolean;
  headers: string[];
}

// Detectar el formato del CSV
const detectCSVFormat = (lines: string[]): CSVFormat | null => {
  if (lines.length < 2) return null;
  
  // Detectar delimitador
  const delimiters = [',', ';', '\t', '|'];
  let bestDelimiter = ',';
  let maxColumns = 0;
  
  for (const delimiter of delimiters) {
    const columns = lines[0].split(delimiter).length;
    if (columns > maxColumns) {
      maxColumns = columns;
      bestDelimiter = delimiter;
    }
  }
  
  const firstLineParts = lines[0].split(bestDelimiter).map(p => p.trim().replace(/"/g, '').toLowerCase());
  
  // Detectar si hay header
  const headerKeywords = [
    'fecha', 'date', 'descripcion', 'description', 'concepto', 'detalle',
    'monto', 'amount', 'valor', 'value', 'debito', 'debit', 'credito', 'credit',
    'saldo', 'balance', 'fee', 'comision', 'tipo', 'type'
  ];
  
  const hasHeader = firstLineParts.some(part => 
    headerKeywords.some(keyword => part.includes(keyword))
  );
  
  let format: CSVFormat = {
    dateColumn: -1,
    descriptionColumn: -1,
    amountColumn: -1,
    delimiter: bestDelimiter,
    hasHeader,
    headers: hasHeader ? firstLineParts : [],
  };
  
  // Si tiene header, buscar columnas por nombre
  if (hasHeader) {
    firstLineParts.forEach((header, index) => {
      if (header.includes('fecha') || header.includes('date')) {
        format.dateColumn = index;
      }
      if (header.includes('descripcion') || header.includes('description') || 
          header.includes('concepto') || header.includes('detalle') || header.includes('merchant')) {
        format.descriptionColumn = index;
      }
      if (header.includes('monto') || header.includes('amount') || 
          header.includes('valor') || header.includes('value')) {
        format.amountColumn = index;
      }
      if (header.includes('debito') || header.includes('debit') || header.includes('cargo')) {
        format.debitColumn = index;
      }
      if (header.includes('credito') || header.includes('credit') || header.includes('abono')) {
        format.creditColumn = index;
      }
      if (header.includes('saldo') || header.includes('balance')) {
        format.balanceColumn = index;
      }
      if (header.includes('fee') || header.includes('comision')) {
        format.feeColumn = index;
      }
    });
  }
  
  // Si no se detectaron todas las columnas, inferir por contenido
  const dataLines = hasHeader ? lines.slice(1, Math.min(11, lines.length)) : lines.slice(0, Math.min(10, lines.length));
  
  if (format.dateColumn === -1 || format.descriptionColumn === -1) {
    for (const line of dataLines) {
      const parts = line.split(bestDelimiter).map(p => p.trim().replace(/"/g, ''));
      
      parts.forEach((part, index) => {
        // Detectar fecha
        if (format.dateColumn === -1 && parseDate(part)) {
          format.dateColumn = index;
        }
        
        // Detectar monto
        if (format.amountColumn === -1 && format.debitColumn === undefined) {
          const amount = parseAmount(part);
          if (amount !== null && part.match(/^[\-\$]?[\d.,]+$/)) {
            format.amountColumn = index;
          }
        }
      });
    }
    
    // Descripción = columna más larga que no es fecha ni monto
    if (format.descriptionColumn === -1) {
      let maxAvgLength = 0;
      for (let i = 0; i < maxColumns; i++) {
        if (i === format.dateColumn || i === format.amountColumn || 
            i === format.debitColumn || i === format.creditColumn) continue;
        
        const avgLength = dataLines.reduce((sum, line) => {
          const parts = line.split(bestDelimiter);
          return sum + (parts[i]?.replace(/"/g, '').length || 0);
        }, 0) / dataLines.length;
        
        if (avgLength > maxAvgLength) {
          maxAvgLength = avgLength;
          format.descriptionColumn = i;
        }
      }
    }
  }
  
  // Validar
  if (format.dateColumn === -1 || format.descriptionColumn === -1 || 
      (format.amountColumn === -1 && format.debitColumn === undefined)) {
    return null;
  }
  
  return format;
};

// Detectar si el contenido es de Airtm PDF (texto copiado)
const isAirtmPdfText = (content: string): boolean => {
  const lowerContent = content.toLowerCase();
  return (
    (lowerContent.includes('airtm') || lowerContent.includes('statement')) &&
    (lowerContent.includes('usd') || lowerContent.includes('transaction')) &&
    !content.includes(',') // CSV tendría comas
  );
};

// Parsear texto de Airtm PDF
const parseAirtmPdfText = (content: string): ImportedTransaction[] => {
  const transactions: ImportedTransaction[] = [];
  const lines = content.split(/\r?\n/).map(l => l.trim()).filter(l => l);
  
  // Patrones comunes en extractos de Airtm
  // Formato típico: DATE DESCRIPTION AMOUNT BALANCE
  // Ej: "Jan 15, 2026 Payment from Client -50.00 USD 150.00 USD"
  // Ej: "15/01/2026 Retiro a cuenta bancaria -100.00 50.00"
  
  const datePatterns = [
    /(\d{1,2}\/\d{1,2}\/\d{2,4})/,  // DD/MM/YYYY
    /(\d{4}-\d{2}-\d{2})/,           // YYYY-MM-DD
    /([A-Z][a-z]{2}\s+\d{1,2},?\s+\d{4})/i,  // Jan 15, 2026
    /(\d{1,2}\s+[A-Z][a-z]{2,}\s+\d{4})/i,   // 15 January 2026
  ];
  
  const amountPattern = /(-?\$?\d+[.,]?\d*)\s*(USD|usd)?/g;
  
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    
    // Saltar líneas de header o muy cortas
    if (line.length < 10) continue;
    if (/^(date|fecha|description|amount|balance|transaction|type)/i.test(line)) continue;
    
    // Buscar fecha
    let dateMatch = null;
    let dateStr = '';
    for (const pattern of datePatterns) {
      const match = line.match(pattern);
      if (match) {
        dateMatch = match;
        dateStr = match[1];
        break;
      }
    }
    
    if (!dateMatch) continue;
    
    const date = parseDate(dateStr);
    if (!date) continue;
    
    // Extraer montos de la línea
    const amounts: number[] = [];
    let match;
    const tempLine = line;
    const amountRegex = /(-?\$?\d+[.,]\d{2})\s*(USD|usd)?/g;
    
    while ((match = amountRegex.exec(tempLine)) !== null) {
      const amt = parseAmount(match[1]);
      if (amt !== null) {
        amounts.push(amt);
      }
    }
    
    if (amounts.length === 0) continue;
    
    // El primer monto suele ser el de la transacción, el segundo el saldo
    const amount = amounts[0];
    
    // Extraer descripción (texto entre la fecha y los montos)
    let description = line
      .replace(dateMatch[0], '')
      .replace(/(-?\$?\d+[.,]\d{2})\s*(USD|usd)?/gi, '')
      .replace(/\s+/g, ' ')
      .trim();
    
    // Limpiar descripción
    description = description
      .replace(/^[\s\-:]+/, '')
      .replace(/[\s\-:]+$/, '')
      .trim();
    
    if (!description || description.length < 3) {
      description = 'Transacción Airtm';
    }
    
    const isExpense = amount < 0;
    const absAmount = Math.abs(amount);
    const { categoryId, confidence } = detectCategory(description);
    
    transactions.push({
      id: generateId(),
      date: date.toISOString(),
      description: description.slice(0, 100),
      amount: Math.round(absAmount * 100), // Centavos
      rawDescription: description,
      suggestedCategoryId: categoryId,
      categoryConfidence: confidence,
      isExpense,
      currency: 'USD',
      source: 'Airtm',
    });
  }
  
  // Ordenar por fecha
  transactions.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
  
  return transactions;
};

// Parsear texto genérico de PDF (líneas con fecha, descripción, monto)
const parseGenericPdfText = (content: string): ImportedTransaction[] => {
  const transactions: ImportedTransaction[] = [];
  const lines = content.split(/\r?\n/).map(l => l.trim()).filter(l => l);
  
  for (const line of lines) {
    if (line.length < 10) continue;
    
    // Buscar patrón: FECHA ... MONTO
    const datePatterns = [
      /^(\d{1,2}\/\d{1,2}\/\d{2,4})/,
      /^(\d{4}-\d{2}-\d{2})/,
      /^([A-Z][a-z]{2}\s+\d{1,2},?\s+\d{4})/i,
    ];
    
    let dateStr = '';
    let restOfLine = line;
    
    for (const pattern of datePatterns) {
      const match = line.match(pattern);
      if (match) {
        dateStr = match[1];
        restOfLine = line.slice(match[0].length).trim();
        break;
      }
    }
    
    if (!dateStr) continue;
    
    const date = parseDate(dateStr);
    if (!date) continue;
    
    // Buscar monto al final
    const amountMatch = restOfLine.match(/(-?\$?[\d.,]+)\s*(USD|COP|usd|cop)?\s*$/);
    if (!amountMatch) continue;
    
    const amount = parseAmount(amountMatch[1]);
    if (amount === null || amount === 0) continue;
    
    // El resto es la descripción
    let description = restOfLine
      .replace(/(-?\$?[\d.,]+)\s*(USD|COP|usd|cop)?\s*$/, '')
      .trim();
    
    if (!description || description.length < 2) {
      description = 'Transacción';
    }
    
    const isExpense = amount < 0 || description.toLowerCase().includes('retiro') || 
                      description.toLowerCase().includes('pago') || description.toLowerCase().includes('compra');
    const absAmount = Math.abs(amount);
    const currency: Currency = absAmount > 1000 ? 'COP' : 'USD';
    const { categoryId, confidence } = detectCategory(description);
    
    transactions.push({
      id: generateId(),
      date: date.toISOString(),
      description: description.slice(0, 100),
      amount: Math.round(absAmount * 100),
      rawDescription: description,
      suggestedCategoryId: categoryId,
      categoryConfidence: confidence,
      isExpense,
      currency,
      source: 'PDF Importado',
    });
  }
  
  transactions.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
  return transactions;
};

// Parsear CSV y retornar transacciones
export const parseCSV = (content: string): ImportedTransaction[] => {
  const lines = content.split(/\r?\n/).filter(line => line.trim());
  
  if (lines.length < 2) {
    throw new Error('El contenido está vacío o no tiene suficientes datos');
  }
  
  // Intentar detectar si es texto de PDF de Airtm
  if (isAirtmPdfText(content)) {
    const airtmTransactions = parseAirtmPdfText(content);
    if (airtmTransactions.length > 0) {
      return airtmTransactions;
    }
  }
  
  // Intentar parsear como CSV estructurado
  const format = detectCSVFormat(lines);
  
  if (!format) {
    // Si no es CSV, intentar parsear como texto genérico de PDF
    const genericTransactions = parseGenericPdfText(content);
    if (genericTransactions.length > 0) {
      return genericTransactions;
    }
    throw new Error('No se pudo detectar el formato. Verifica que tenga fechas, descripciones y montos.');
  }
  
  const source = detectSource(format.headers, content);
  const dataLines = format.hasHeader ? lines.slice(1) : lines;
  const transactions: ImportedTransaction[] = [];
  const amounts: number[] = [];
  
  // Primera pasada: recopilar montos para detectar moneda
  for (const line of dataLines) {
    const parts = line.split(format.delimiter).map(p => p.trim().replace(/^"|"$/g, ''));
    
    let amount: number | null = null;
    if (format.debitColumn !== undefined && format.creditColumn !== undefined) {
      const debit = parseAmount(parts[format.debitColumn] || '0') || 0;
      const credit = parseAmount(parts[format.creditColumn] || '0') || 0;
      amount = credit > 0 ? credit : -debit;
    } else {
      amount = parseAmount(parts[format.amountColumn] || '');
    }
    
    if (amount !== null) {
      amounts.push(amount);
    }
  }
  
  const currency = detectCurrency(amounts);
  
  // Segunda pasada: crear transacciones
  for (const line of dataLines) {
    const parts = line.split(format.delimiter).map(p => p.trim().replace(/^"|"$/g, ''));
    
    const dateStr = parts[format.dateColumn];
    const description = parts[format.descriptionColumn] || '';
    
    let amount: number | null = null;
    if (format.debitColumn !== undefined && format.creditColumn !== undefined) {
      const debit = parseAmount(parts[format.debitColumn] || '0') || 0;
      const credit = parseAmount(parts[format.creditColumn] || '0') || 0;
      amount = credit > 0 ? credit : -debit;
    } else {
      amount = parseAmount(parts[format.amountColumn] || '');
    }
    
    const date = parseDate(dateStr);
    
    if (!date || amount === null || amount === 0 || !description.trim()) continue;
    
    const isExpense = amount < 0;
    const absAmount = Math.abs(amount);
    const { categoryId, confidence } = detectCategory(description);
    
    // Convertir a centavos
    const amountInCents = Math.round(absAmount * 100);
    
    transactions.push({
      id: generateId(),
      date: date.toISOString(),
      description: description.slice(0, 100),
      amount: amountInCents,
      rawDescription: description,
      suggestedCategoryId: categoryId,
      categoryConfidence: confidence,
      isExpense,
      currency,
      source,
    });
  }
  
  // Ordenar por fecha
  transactions.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
  
  return transactions;
};

// Analizar transacciones importadas
export const analyzeTransactions = (transactions: ImportedTransaction[]): ImportAnalysis => {
  if (transactions.length === 0) {
    return {
      period: { startDate: '', endDate: '', months: [] },
      source: 'Desconocido',
      currency: 'COP',
      totalExpenses: 0,
      totalIncome: 0,
      netBalance: 0,
      transactionCount: 0,
      expensesByCategory: {},
      expensesByMonth: {},
      topMerchants: [],
      largestExpenses: [],
      dailyAverage: 0,
      transactions: [],
    };
  }
  
  const source = transactions[0].source;
  const currency = transactions[0].currency;
  
  const expenses = transactions.filter(t => t.isExpense);
  const incomes = transactions.filter(t => !t.isExpense);
  
  const totalExpenses = expenses.reduce((sum, t) => sum + t.amount, 0);
  const totalIncome = incomes.reduce((sum, t) => sum + t.amount, 0);
  
  // Periodo
  const dates = transactions.map(t => new Date(t.date));
  const startDate = new Date(Math.min(...dates.map(d => d.getTime())));
  const endDate = new Date(Math.max(...dates.map(d => d.getTime())));
  
  // Meses únicos
  const monthsSet = new Set<string>();
  transactions.forEach(t => {
    const d = new Date(t.date);
    monthsSet.add(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`);
  });
  const months = Array.from(monthsSet).sort();
  
  // Gastos por categoría
  const expensesByCategory: { [key: string]: number } = {};
  expenses.forEach(t => {
    expensesByCategory[t.suggestedCategoryId] = (expensesByCategory[t.suggestedCategoryId] || 0) + t.amount;
  });
  
  // Gastos por mes
  const expensesByMonth: { [key: string]: number } = {};
  expenses.forEach(t => {
    const d = new Date(t.date);
    const monthKey = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    expensesByMonth[monthKey] = (expensesByMonth[monthKey] || 0) + t.amount;
  });
  
  // Top comercios
  const merchantCounts: { [key: string]: { total: number; count: number } } = {};
  expenses.forEach(t => {
    // Normalizar nombre del comercio
    let merchant = t.description
      .replace(/[*#\d]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .split(' ')
      .slice(0, 3)
      .join(' ')
      .toUpperCase();
    
    if (merchant.length < 3) merchant = t.description.slice(0, 25).toUpperCase();
    
    if (!merchantCounts[merchant]) {
      merchantCounts[merchant] = { total: 0, count: 0 };
    }
    merchantCounts[merchant].total += t.amount;
    merchantCounts[merchant].count += 1;
  });
  
  const topMerchants = Object.entries(merchantCounts)
    .map(([name, data]) => ({ name, ...data }))
    .sort((a, b) => b.total - a.total)
    .slice(0, 10);
  
  // Mayores gastos
  const largestExpenses = [...expenses]
    .sort((a, b) => b.amount - a.amount)
    .slice(0, 10);
  
  // Promedio diario
  const daysDiff = Math.max(1, Math.ceil((endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24)));
  const dailyAverage = totalExpenses / daysDiff;
  
  return {
    period: {
      startDate: startDate.toISOString(),
      endDate: endDate.toISOString(),
      months,
    },
    source,
    currency,
    totalExpenses,
    totalIncome,
    netBalance: totalIncome - totalExpenses,
    transactionCount: transactions.length,
    expensesByCategory,
    expensesByMonth,
    topMerchants,
    largestExpenses,
    dailyAverage,
    transactions,
  };
};

// Seleccionar archivo CSV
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

// Formatear nombre de mes
export const formatMonthName = (monthKey: string): string => {
  const [year, month] = monthKey.split('-');
  const monthNames = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
  return `${monthNames[parseInt(month) - 1]} ${year}`;
};

// ============================================
// FUNCIONES DE GUARDADO DE TRANSACCIONES
// ============================================

import { useExpenseStore } from '../stores/expenseStore';
import { useIncomeStore } from '../stores/incomeStore';
import { useAccountStore } from '../stores/accountStore';
import { Expense, Income, PaymentSource, IncomeType } from '../types/finance';

// Resultado del guardado
export interface SaveImportResult {
  savedExpenses: number;
  savedIncomes: number;
  duplicatesSkipped: number;
  errors: string[];
}

// Generar hash simple para detección de duplicados
const generateTransactionHash = (
  date: string,
  amount: number,
  description: string
): string => {
  // Normalizar: fecha (solo YYYY-MM-DD), monto, descripción simplificada
  const dateStr = date.split('T')[0];
  const descNorm = description.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 30);
  return `${dateStr}-${amount}-${descNorm}`;
};

// Verificar si una transacción ya existe (duplicado)
export const checkDuplicates = async (
  transactions: ImportedTransaction[],
  accountId: string,
  existingExpenses: Expense[],
  existingIncomes: Income[]
): Promise<{ duplicates: Set<string>; newTransactions: ImportedTransaction[] }> => {
  // Crear hashes de transacciones existentes para esta cuenta
  const existingHashes = new Set<string>();
  
  // Hashes de gastos existentes
  existingExpenses
    .filter(e => e.paymentSource.id === accountId)
    .forEach(e => {
      existingHashes.add(generateTransactionHash(e.date, e.amount, e.description));
    });
  
  // Hashes de ingresos existentes
  existingIncomes
    .filter(i => i.savingsAccountId === accountId)
    .forEach(i => {
      existingHashes.add(generateTransactionHash(i.date, i.amount, i.description));
    });
  
  // Verificar cuáles son duplicados
  const duplicates = new Set<string>();
  const newTransactions: ImportedTransaction[] = [];
  
  transactions.forEach(t => {
    const hash = generateTransactionHash(t.date, t.amount, t.description);
    if (existingHashes.has(hash)) {
      duplicates.add(t.id);
    } else {
      newTransactions.push(t);
      existingHashes.add(hash); // Evitar duplicados dentro del mismo lote
    }
  });
  
  return { duplicates, newTransactions };
};

// Inferir tipo de ingreso basado en descripción
const inferIncomeType = (description: string): IncomeType => {
  const desc = description.toLowerCase();
  
  if (desc.includes('salario') || desc.includes('nomina') || desc.includes('payroll') || desc.includes('salary')) {
    return 'salary';
  }
  if (desc.includes('freelance') || desc.includes('proyecto') || desc.includes('cliente') || desc.includes('invoice')) {
    return 'freelance';
  }
  if (desc.includes('dividendo') || desc.includes('interes') || desc.includes('rendimiento') || desc.includes('investment')) {
    return 'investment';
  }
  if (desc.includes('regalo') || desc.includes('gift') || desc.includes('cumpleaños')) {
    return 'gift';
  }
  if (desc.includes('reembolso') || desc.includes('devolucion') || desc.includes('refund') || desc.includes('return')) {
    return 'refund';
  }
  
  return 'other';
};

// Guardar transacciones importadas como Expenses e Incomes
export const saveImportedTransactions = async (
  transactions: ImportedTransaction[],
  accountId: string,
  onProgress?: (current: number, total: number) => void
): Promise<SaveImportResult> => {
  const result: SaveImportResult = {
    savedExpenses: 0,
    savedIncomes: 0,
    duplicatesSkipped: 0,
    errors: [],
  };

  // Obtener stores
  const expenseStore = useExpenseStore.getState();
  const incomeStore = useIncomeStore.getState();
  
  // Cargar transacciones existentes para detectar duplicados
  await expenseStore.loadExpenses();
  await incomeStore.loadIncomes();
  
  const { duplicates, newTransactions } = await checkDuplicates(
    transactions,
    accountId,
    expenseStore.expenses,
    incomeStore.incomes
  );
  
  result.duplicatesSkipped = duplicates.size;
  
  // Preparar paymentSource para gastos
  const paymentSource: PaymentSource = {
    type: 'savings',
    id: accountId,
  };

  // Procesar cada transacción nueva
  const total = newTransactions.length;
  
  for (let i = 0; i < newTransactions.length; i++) {
    const t = newTransactions[i];
    
    if (onProgress) {
      onProgress(i + 1, total);
    }
    
    try {
      if (t.isExpense) {
        // Guardar como gasto
        await expenseStore.addExpense({
          amount: t.amount,
          currency: t.currency,
          categoryId: t.suggestedCategoryId,
          description: t.description,
          paymentSource,
          date: t.date,
        });
        result.savedExpenses++;
      } else {
        // Guardar como ingreso
        await incomeStore.addIncome({
          amount: t.amount,
          currency: t.currency,
          type: inferIncomeType(t.description),
          description: t.description,
          savingsAccountId: accountId,
          date: t.date,
          isRecurring: false,
        });
        result.savedIncomes++;
      }
    } catch (error: any) {
      result.errors.push(`Error en "${t.description}": ${error.message}`);
    }
  }
  
  return result;
};

// Sugerir cuenta basado en el source detectado
export const suggestAccountForSource = (
  source: string,
  accounts: { id: string; name: string }[]
): string | null => {
  const sourceLower = source.toLowerCase();
  
  // Mapeo de sources a posibles nombres de cuenta
  const sourceMapping: { [key: string]: string[] } = {
    'airtm': ['airtm', 'air tm'],
    'dollar app': ['dollar', 'dollarapp', 'dollar app'],
    'bancolombia': ['bancolombia', 'banco colombia'],
    'davivienda': ['davivienda', 'davi'],
    'nequi': ['nequi'],
    'daviplata': ['daviplata', 'davi plata'],
    'paypal': ['paypal', 'pay pal'],
    'wise': ['wise', 'transferwise'],
  };
  
  // Buscar match en el mapeo
  for (const [sourceKey, accountNames] of Object.entries(sourceMapping)) {
    if (sourceLower.includes(sourceKey)) {
      // Buscar cuenta que coincida
      for (const account of accounts) {
        const accountLower = account.name.toLowerCase();
        for (const name of accountNames) {
          if (accountLower.includes(name)) {
            return account.id;
          }
        }
      }
    }
  }
  
  // Si no hay match, buscar coincidencia directa con el nombre del source
  for (const account of accounts) {
    if (account.name.toLowerCase().includes(sourceLower) || 
        sourceLower.includes(account.name.toLowerCase())) {
      return account.id;
    }
  }
  
  return null;
};
