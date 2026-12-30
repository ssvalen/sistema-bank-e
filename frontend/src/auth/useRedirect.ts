import { useMutation } from '@tanstack/react-query';
import { useEffect } from 'react';
import { useAttemptStore } from '../payments/attempts';

/** Sale hacia Keycloak sin perder los pagos sin confirmar. */
export function useRedirect(leave: (beforeLeaving: () => void) => Promise<void>) {
  const store = useAttemptStore();
  const { mutate, reset, isPending, isError } = useMutation({
    mutationFn: () => leave(store.leaveForLogin),
    onError: store.stay,
  });

  useEffect(() => {
    // Al retroceder, el navegador puede mostrar la página tal como estaba al salir.
    const restore = (event: PageTransitionEvent) => {
      if (!event.persisted) return;
      store.stay();
      reset();
    };
    window.addEventListener('pageshow', restore);
    return () => window.removeEventListener('pageshow', restore);
  }, [store, reset]);

  return { redirect: () => mutate(), isPending, isError };
}
