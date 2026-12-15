import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import { bootstrap } from './bootstrap';
import './styles.css';

const { runtime, device } = await bootstrap();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App runtime={runtime} device={device} />
  </StrictMode>,
);
