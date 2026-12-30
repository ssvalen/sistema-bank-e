import Typography from '@mui/material/Typography';
import { useQuery } from '@tanstack/react-query';
import { useEffect, useRef, type ReactNode } from 'react';
import { portalQueries } from './portalApi';

// La primera pantalla deja el foco al principio de la página, como cualquier otra.
let opened = false;

/** Título de una pantalla. Al cambiar de pantalla recibe el foco para que se anuncie. */
export function PortalHeading({ title, children }: { title: string; children?: ReactNode }) {
  const heading = useRef<HTMLHeadingElement>(null);
  const { data: info } = useQuery({ ...portalQueries.info, enabled: false });
  const entity = info?.entityName ?? 'Gestión de préstamos';

  useEffect(() => {
    document.title = `${title} - ${entity}`;
  }, [title, entity]);

  useEffect(() => {
    if (opened) {
      document.documentElement.scrollTop = 0;
      heading.current?.focus({ preventScroll: true });
    }
    opened = true;
  }, [title]);

  return (
    <div>
      <Typography component="h1" variant="h1" ref={heading} tabIndex={-1}>
        {title}
      </Typography>
      {children && <Typography sx={{ mt: 1, color: 'text.secondary', maxWidth: '60ch' }}>{children}</Typography>}
    </div>
  );
}
