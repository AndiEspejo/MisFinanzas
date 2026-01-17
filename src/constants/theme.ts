// Tema oscuro por defecto para la app de finanzas

export const Colors = {
  // Colores primarios
  primary: '#6C63FF',
  primaryLight: '#8B85FF',
  primaryDark: '#4B44CC',
  
  // Colores de acento
  accent: '#00D9A5',
  accentLight: '#33E3B8',
  accentDark: '#00A67D',
  
  // Colores de fondo (tema oscuro)
  background: '#0D0D0D',
  backgroundSecondary: '#1A1A1A',
  backgroundTertiary: '#262626',
  card: '#1E1E1E',
  cardElevated: '#2A2A2A',
  
  // Texto
  text: '#FFFFFF',
  textSecondary: '#B3B3B3',
  textTertiary: '#808080',
  textInverse: '#0D0D0D',
  
  // Bordes
  border: '#333333',
  borderLight: '#404040',
  
  // Estados
  success: '#00D9A5',
  warning: '#FFB800',
  error: '#FF4757',
  info: '#3498DB',
  
  // Colores específicos para finanzas
  income: '#00D9A5',
  expense: '#FF4757',
  savings: '#3498DB',
  creditCard: '#9B59B6',
  
  // Overlay
  overlay: 'rgba(0, 0, 0, 0.5)',
  
  // Tabs
  tabActive: '#6C63FF',
  tabInactive: '#808080',
};

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
};

export const FontSize = {
  xs: 10,
  sm: 12,
  md: 14,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
  title: 28,
};

export const BorderRadius = {
  sm: 4,
  md: 8,
  lg: 12,
  xl: 16,
  xxl: 24,
  full: 9999,
};

export const Shadow = {
  small: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 2,
  },
  medium: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.30,
    shadowRadius: 4.65,
    elevation: 4,
  },
  large: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.37,
    shadowRadius: 7.49,
    elevation: 8,
  },
};

// Colores para tarjetas de crédito (gradientes)
export const CardColorGradients: Record<string, readonly [string, string, ...string[]]> = {
  purple: ['#6C63FF', '#4B44CC', '#3A35A8'],
  coral: ['#FF6B6B', '#E55A5A', '#CC4040'],
  turquoise: ['#4ECDC4', '#3DB9B0', '#2DA59C'],
  sky: ['#45B7D1', '#3AA5BE', '#2F93AB'],
  mint: ['#96CEB4', '#7EC4A0', '#66BA8C'],
  gold: ['#FFB800', '#E5A500', '#CC9200'],
  pink: ['#FF80AB', '#E56B96', '#CC5680'],
  violet: ['#7C4DFF', '#6B3DE5', '#5A2DCC'],
};

// Colores para tarjetas de crédito (lista simple para selector)
export const CardColors = [
  { id: 'purple', name: 'Morado', color: '#6C63FF' },
  { id: 'coral', name: 'Coral', color: '#FF6B6B' },
  { id: 'turquoise', name: 'Turquesa', color: '#4ECDC4' },
  { id: 'sky', name: 'Azul Cielo', color: '#45B7D1' },
  { id: 'mint', name: 'Menta', color: '#96CEB4' },
  { id: 'gold', name: 'Dorado', color: '#FFB800' },
  { id: 'pink', name: 'Rosa', color: '#FF80AB' },
  { id: 'violet', name: 'Violeta', color: '#7C4DFF' },
];

// Helper para obtener gradiente por ID
export const getCardColors = (colorId: string): readonly [string, string, ...string[]] => {
  return CardColorGradients[colorId] || CardColorGradients.purple;
};

export default {
  Colors,
  Spacing,
  FontSize,
  BorderRadius,
  Shadow,
  CardColors,
  CardColorGradients,
  getCardColors,
};
