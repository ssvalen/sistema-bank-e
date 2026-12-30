import './assets/fuente.css';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { loadRoot } from './entry';

const root = createRoot(document.getElementById('root')!);

void loadRoot(window.location.pathname).then((Root) =>
  root.render(
    <StrictMode>
      <Root />
    </StrictMode>,
  ),
);
