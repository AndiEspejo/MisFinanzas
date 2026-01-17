import { Category } from '../types/finance';

// Re-export Category type
export type { Category };

export const CATEGORIES: Category[] = [
  { id: 'alimentacion', name: 'Alimentación', icon: '🍽️', color: '#FF6B6B' },
  { id: 'transporte', name: 'Transporte', icon: '🚗', color: '#4ECDC4' },
  { id: 'vivienda', name: 'Vivienda', icon: '🏠', color: '#45B7D1' },
  { id: 'servicios', name: 'Servicios Públicos', icon: '💡', color: '#96CEB4' },
  { id: 'salud', name: 'Salud', icon: '⚕️', color: '#FF8A80' },
  { id: 'educacion', name: 'Educación', icon: '📚', color: '#7C4DFF' },
  { id: 'entretenimiento', name: 'Entretenimiento', icon: '🎬', color: '#FF80AB' },
  { id: 'ropa', name: 'Ropa y Calzado', icon: '👔', color: '#EA80FC' },
  { id: 'cuidado_personal', name: 'Cuidado Personal', icon: '💇', color: '#B388FF' },
  { id: 'mascotas', name: 'Mascotas', icon: '🐾', color: '#8C9EFF' },
  { id: 'hogar', name: 'Hogar', icon: '🛋️', color: '#82B1FF' },
  { id: 'tecnologia', name: 'Tecnología', icon: '📱', color: '#80D8FF' },
  { id: 'viajes', name: 'Viajes', icon: '✈️', color: '#84FFFF' },
  { id: 'regalos', name: 'Regalos y Donaciones', icon: '🎁', color: '#A7FFEB' },
  { id: 'seguros', name: 'Seguros', icon: '🛡️', color: '#B9F6CA' },
  { id: 'impuestos', name: 'Impuestos', icon: '📋', color: '#CCFF90' },
  { id: 'deudas', name: 'Deudas y Préstamos', icon: '💳', color: '#F4FF81' },
  { id: 'ahorro', name: 'Ahorro e Inversiones', icon: '💰', color: '#FFFF8D' },
  { id: 'familia', name: 'Niños/Familia', icon: '👶', color: '#FFE57F' },
  { id: 'suscripciones', name: 'Suscripciones', icon: '📦', color: '#FFD180' },
  { id: 'trabajo', name: 'Trabajo/Negocios', icon: '💼', color: '#FFAB91' },
  { id: 'otros', name: 'Otros', icon: '📌', color: '#BCAAA4' },
];

export const getCategoryById = (id: string): Category | undefined => {
  return CATEGORIES.find(cat => cat.id === id);
};

export const getCategoryColor = (id: string): string => {
  return getCategoryById(id)?.color || '#808080';
};

export const getCategoryIcon = (id: string): string => {
  return getCategoryById(id)?.icon || '📌';
};

export const getCategoryName = (id: string): string => {
  return getCategoryById(id)?.name || 'Sin categoría';
};
