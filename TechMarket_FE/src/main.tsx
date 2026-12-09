import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App';
import AppProviders from './app/providers';
import './index.css';

// sockjs-client expects the Node.js global alias when it is bundled for the browser.
const browserGlobal = globalThis as typeof globalThis & { global?: typeof globalThis };
browserGlobal.global ??= browserGlobal;

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <AppProviders>
        <App />
      </AppProviders>
    </BrowserRouter>
  </StrictMode>,
);
