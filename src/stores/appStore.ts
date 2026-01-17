import { create } from 'zustand';
import * as SecureStore from 'expo-secure-store';
import { checkBiometricSupport, authenticate, BiometricSupport } from '../services/auth';
import { initDatabase } from '../services/database';
import { requestNotificationPermissions } from '../services/notifications';
import { Currency } from '../types/finance';

interface AppState {
  isAuthenticated: boolean;
  isInitialized: boolean;
  isLoading: boolean;
  biometricSupport: BiometricSupport | null;
  biometricEnabled: boolean;
  preferredCurrency: Currency;
  notificationDaysBefore: number;
  error: string | null;

  // Actions
  initialize: () => Promise<void>;
  authenticateUser: () => Promise<boolean>;
  setBiometricEnabled: (enabled: boolean) => Promise<void>;
  setPreferredCurrency: (currency: Currency) => Promise<void>;
  setNotificationDaysBefore: (days: number) => Promise<void>;
  logout: () => void;
}

const BIOMETRIC_ENABLED_KEY = 'biometric_enabled';
const PREFERRED_CURRENCY_KEY = 'preferred_currency';
const NOTIFICATION_DAYS_KEY = 'notification_days_before';

export const useAppStore = create<AppState>((set, get) => ({
  isAuthenticated: false,
  isInitialized: false,
  isLoading: true,
  biometricSupport: null,
  biometricEnabled: true, // Habilitado por defecto
  preferredCurrency: 'COP',
  notificationDaysBefore: 3,
  error: null,

  initialize: async () => {
    set({ isLoading: true, error: null });
    try {
      // CRITICAL PATH: Solo lo esencial para mostrar UI
      // 1. Inicializar base de datos (requerido)
      await initDatabase();

      // 2. Verificar soporte biométrico (requerido para auth)
      const biometricSupport = await checkBiometricSupport();
      
      // 3. Cargar solo biometric setting (para saber si autenticar)
      const savedBiometric = await SecureStore.getItemAsync(BIOMETRIC_ENABLED_KEY);
      const biometricEnabled = savedBiometric !== 'false';

      // Marcar app como inicializada para mostrar UI inmediatamente
      set({ 
        biometricSupport,
        biometricEnabled,
        isInitialized: true,
      });

      // NON-BLOCKING: Cargar settings secundarios en paralelo
      Promise.all([
        SecureStore.getItemAsync(PREFERRED_CURRENCY_KEY),
        SecureStore.getItemAsync(NOTIFICATION_DAYS_KEY),
      ]).then(([savedCurrency, savedDays]) => {
        set({
          preferredCurrency: (savedCurrency as Currency) || 'COP',
          notificationDaysBefore: savedDays ? parseInt(savedDays, 10) : 3,
        });
      }).catch(() => {
        // Ignorar errores de settings secundarios
      });

      // NON-BLOCKING: Solicitar permisos de notificaciones sin esperar
      requestNotificationPermissions().catch(() => {
        // No bloquear si falla - el usuario puede dar permisos después
      });

      set({ isLoading: false });

      // Si biométricos están habilitados y disponibles, autenticar
      if (biometricEnabled && biometricSupport.available) {
        await get().authenticateUser();
      } else {
        // Si no hay biométricos, permitir acceso directo
        set({ isAuthenticated: true });
      }
    } catch (error) {
      set({
        error: 'Error al inicializar la app',
        isLoading: false,
        isInitialized: true,
        isAuthenticated: false, // SEGURIDAD: Denegar acceso si hay error
      });
      if (__DEV__) {
        console.error('Error initializing app:', error);
      }
    }
  },

  authenticateUser: async () => {
    const { biometricSupport, biometricEnabled } = get();

    if (!biometricEnabled || !biometricSupport?.available) {
      set({ isAuthenticated: true });
      return true;
    }

    set({ isLoading: true });
    try {
      const result = await authenticate();
      set({ isAuthenticated: result.success, isLoading: false });
      return result.success;
    } catch (error) {
      set({ isAuthenticated: false, isLoading: false });
      return false;
    }
  },

  setBiometricEnabled: async (enabled: boolean) => {
    try {
      await SecureStore.setItemAsync(BIOMETRIC_ENABLED_KEY, enabled ? 'true' : 'false');
      set({ biometricEnabled: enabled });
    } catch (error) {
      console.error('Error saving biometric setting:', error);
    }
  },

  setPreferredCurrency: async (currency: Currency) => {
    try {
      await SecureStore.setItemAsync(PREFERRED_CURRENCY_KEY, currency);
      set({ preferredCurrency: currency });
    } catch (error) {
      console.error('Error saving currency setting:', error);
    }
  },

  setNotificationDaysBefore: async (days: number) => {
    try {
      await SecureStore.setItemAsync(NOTIFICATION_DAYS_KEY, days.toString());
      set({ notificationDaysBefore: days });
    } catch (error) {
      console.error('Error saving notification days setting:', error);
    }
  },

  logout: () => {
    set({ isAuthenticated: false });
  },
}));
