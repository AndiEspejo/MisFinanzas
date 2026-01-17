/**
 * Detector de categorías basado en keywords
 * Asigna categorías a transacciones según su descripción
 */

import { CategoryMatch } from '../../types/csv';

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
    'fiverr', 'upwork', 'freelancer', 'toptal', 'payoneer'
  ],
  transferencias: [
    'transferencia', 'transfer', 'wire', 'zelle', 'venmo', 'cashapp',
    'paypal', 'wise', 'remitly', 'xoom', 'western union', 'moneygram',
    'airtm', 'dollar app', 'nequi', 'daviplata', 'pse'
  ],
};

/**
 * Detectar categoría basada en la descripción
 */
export const detectCategory = (description: string): CategoryMatch => {
  const lowerDesc = description.toLowerCase();
  
  let bestMatch: CategoryMatch = { categoryId: 'otros', confidence: 0 };
  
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

/**
 * Detectar si es una transferencia entre cuentas
 */
export const isTransfer = (description: string): boolean => {
  const lowerDesc = description.toLowerCase();
  const transferKeywords = CATEGORY_KEYWORDS.transferencias;
  return transferKeywords.some(keyword => lowerDesc.includes(keyword.toLowerCase()));
};

/**
 * Obtener todas las keywords de una categoría
 */
export const getCategoryKeywords = (categoryId: string): string[] => {
  return CATEGORY_KEYWORDS[categoryId] || [];
};

/**
 * Verificar si una descripción coincide con una categoría específica
 */
export const matchesCategory = (description: string, categoryId: string): boolean => {
  const keywords = CATEGORY_KEYWORDS[categoryId];
  if (!keywords) return false;
  
  const lowerDesc = description.toLowerCase();
  return keywords.some(keyword => lowerDesc.includes(keyword.toLowerCase()));
};
