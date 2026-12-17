import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { installCurveFallback } from '@/core';
import { CrashScreen, reloadForUpdate } from '@/ui/common/CrashScreen';
import { App } from './App';
import { bootstrap } from './bootstrap';
import './styles.css';

// A file of the previous version failed to load: the app was updated while the tab was open.
window.addEventListener('vite:preloadError', (event) => {
  if (reloadForUpdate()) event.preventDefault();
});

declare global {
  interface Window {
    /** Set once the app has drawn something: the start-up message in index.html stops. */
    __mtReady?: boolean;
    __mtBootTimer?: number;
  }
}

const ready = () => {
  window.__mtReady = true;
  clearTimeout(window.__mtBootTimer);
};

const root = createRoot(document.getElementById('root')!);
try {
  // Browsers on an older Chromium (some Opera versions) lack Ed25519 and X25519.
  if (await installCurveFallback()) console.info('Using the JavaScript Ed25519/X25519 fallback');
  const { runtime, device } = await bootstrap();
  ready();
  root.render(
    <StrictMode>
      <App runtime={runtime} device={device} />
    </StrictMode>,
  );
} catch (error) {
  console.error(error);
  ready();
  root.render(<CrashScreen error={error} />);
}
