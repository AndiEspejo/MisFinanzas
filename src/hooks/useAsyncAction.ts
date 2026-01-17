/**
 * Custom hook para manejar acciones async con loading/error states
 * Útil para componentes que necesitan ejecutar operaciones async
 */

import { useState, useCallback } from 'react';

interface AsyncActionState<T> {
  data: T | null;
  isLoading: boolean;
  error: string | null;
}

interface UseAsyncActionReturn<T, Args extends unknown[]> {
  data: T | null;
  isLoading: boolean;
  error: string | null;
  execute: (...args: Args) => Promise<T | null>;
  reset: () => void;
  setError: (error: string | null) => void;
}

/**
 * Hook para ejecutar acciones async con manejo de estado
 * 
 * @example
 * const { data, isLoading, error, execute } = useAsyncAction(
 *   async (id: string) => await fetchUser(id)
 * );
 * 
 * // En un handler
 * const user = await execute('123');
 */
export function useAsyncAction<T, Args extends unknown[] = []>(
  asyncFn: (...args: Args) => Promise<T>,
  options?: {
    onSuccess?: (data: T) => void;
    onError?: (error: Error) => void;
    errorMessage?: string;
  }
): UseAsyncActionReturn<T, Args> {
  const [state, setState] = useState<AsyncActionState<T>>({
    data: null,
    isLoading: false,
    error: null,
  });

  const execute = useCallback(
    async (...args: Args): Promise<T | null> => {
      setState(prev => ({ ...prev, isLoading: true, error: null }));

      try {
        const result = await asyncFn(...args);
        setState({ data: result, isLoading: false, error: null });
        options?.onSuccess?.(result);
        return result;
      } catch (err) {
        const error = err instanceof Error ? err : new Error('Unknown error');
        const errorMessage = options?.errorMessage || error.message;
        
        setState(prev => ({ ...prev, isLoading: false, error: errorMessage }));
        options?.onError?.(error);
        
        return null;
      }
    },
    [asyncFn, options]
  );

  const reset = useCallback(() => {
    setState({ data: null, isLoading: false, error: null });
  }, []);

  const setError = useCallback((error: string | null) => {
    setState(prev => ({ ...prev, error }));
  }, []);

  return {
    data: state.data,
    isLoading: state.isLoading,
    error: state.error,
    execute,
    reset,
    setError,
  };
}

/**
 * Hook simplificado para loading state
 */
export function useLoading(initialState = false) {
  const [isLoading, setIsLoading] = useState(initialState);

  const withLoading = useCallback(
    async <T>(fn: () => Promise<T>): Promise<T> => {
      setIsLoading(true);
      try {
        return await fn();
      } finally {
        setIsLoading(false);
      }
    },
    []
  );

  return { isLoading, setIsLoading, withLoading };
}
