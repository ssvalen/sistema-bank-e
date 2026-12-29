import { lazy, Suspense, type ComponentType } from 'react';
import { Loading } from '../shared/Feedback';

export class PageLoadError extends Error {}

/** Página que se descarga al abrirla, con su propio estado de carga. */
export function lazyPage(load: () => Promise<ComponentType>): ComponentType {
  const Page = lazy(() =>
    load().then(
      (component) => ({ default: component }),
      () => {
        throw new PageLoadError();
      },
    ),
  );
  return function LazyPage() {
    return (
      <Suspense fallback={<Loading label="Cargando página" rows={6} />}>
        <Page />
      </Suspense>
    );
  };
}
