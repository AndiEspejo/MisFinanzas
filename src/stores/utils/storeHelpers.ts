/**
 * Helpers para reducir código duplicado en stores
 * Wrapper genérico para acciones async con manejo de loading/error
 */

type SetState<T> = (partial: Partial<T>) => void;

interface AsyncState {
  isLoading: boolean;
  error: string | null;
}

interface AsyncOptions {
  throwOnError?: boolean;
  skipLoading?: boolean;
}

/**
 * Ejecuta una acción async con manejo automático de loading y error
 * Elimina el patrón repetitivo de try/catch en todos los stores
 * 
 * @example
 * await withAsyncState(set, 'Error al cargar', async () => {
 *   const data = await fetchData();
 *   set({ data });
 * });
 */
export const withAsyncState = async <T extends AsyncState, R>(
  set: SetState<T>,
  errorMessage: string,
  action: () => Promise<R>,
  options: AsyncOptions = {}
): Promise<R | null> => {
  const { throwOnError = false, skipLoading = false } = options;
  
  if (!skipLoading) {
    set({ isLoading: true, error: null } as Partial<T>);
  } else {
    set({ error: null } as Partial<T>);
  }
  
  try {
    const result = await action();
    if (!skipLoading) {
      set({ isLoading: false } as Partial<T>);
    }
    return result;
  } catch (error) {
    const message = error instanceof Error ? error.message : errorMessage;
    set({ error: message, isLoading: false } as Partial<T>);
    
    // Log solo en desarrollo, no en producción
    if (__DEV__) {
      console.error(`[Store Error] ${errorMessage}:`, error);
    }
    
    if (throwOnError) {
      throw error;
    }
    
    return null;
  }
};

/**
 * Ejecuta una acción async sin loading state (para operaciones silenciosas)
 */
export const withErrorHandling = async <T extends { error: string | null }, R>(
  set: SetState<T>,
  errorMessage: string,
  action: () => Promise<R>
): Promise<R | null> => {
  try {
    return await action();
  } catch (error) {
    const message = error instanceof Error ? error.message : errorMessage;
    set({ error: message } as Partial<T>);
    
    if (__DEV__) {
      console.error(`[Store Error] ${errorMessage}:`, error);
    }
    
    return null;
  }
};

/**
 * Crea un mensaje de error formateado
 */
export const formatError = (operation: string, details?: string): string => {
  return details ? `Error al ${operation}: ${details}` : `Error al ${operation}`;
};
