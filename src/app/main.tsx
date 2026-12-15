import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import { createRuntime } from './createRuntime';
import './styles.css';

// Until the identity module lands (M1), everyone is a local guest.
const session = { userId: 'guest', tenant: 'local' };

const runtime = createRuntime();
await runtime.start();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App runtime={runtime} session={session} />
  </StrictMode>,
);
