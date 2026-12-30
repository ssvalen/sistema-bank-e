import { QueryClient } from '@tanstack/react-query';
import { isOutcomeUnknown } from './errors';

// networkMode 'always' evita que una operación quede en pausa sin conexión y se envíe sola después.
export function createQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        networkMode: 'always',
        retry: (failures, error) => failures < 1 && isOutcomeUnknown(error),
      },
      mutations: { networkMode: 'always', retry: false },
    },
  });
}
