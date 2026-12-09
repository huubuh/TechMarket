import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { ConfigProvider } from 'antd';
import App from './App';
import AppProviders from './app/providers';
import { createAntdTheme } from './app/antdTheme';
import { useAuthStore } from './features/auth/authStore';
import './index.css';

useAuthStore.getState().initAuthFromStorage();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ConfigProvider theme={createAntdTheme()}>
      <BrowserRouter>
        <AppProviders>
          <App />
        </AppProviders>
      </BrowserRouter>
    </ConfigProvider>
  </StrictMode>,
);
