import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { CrashScreen, reloadForUpdate } from '@/ui/common/CrashScreen';
import { App } from './App';
import { bootstrap } from './bootstrap';
import './styles.css';

// A file of the previous version failed to load: the app was updated while the tab was open.
window.addEventListener('vite:preloadError', (event) => {
  if (reloadForUpdate()) event.preventDefault();
});

const root = createRoot(document.getElementById('root')!);
try {
  const { runtime, device } = await bootstrap();
  root.render(
    <StrictMode>
      <App runtime={runtime} device={device} />
    </StrictMode>,
  );
} catch (error) {
  console.error(error);
  root.render(<CrashScreen error={error} />);
}
