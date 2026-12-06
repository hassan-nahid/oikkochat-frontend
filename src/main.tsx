import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import { RouterProvider } from 'react-router/dom';
import { router } from './routes/routes.tsx';
import { Provider } from 'react-redux';
import { store } from './store';
import { Toaster } from 'sonner';
import { AccentThemeProvider } from './context/AccentThemeContext';
import { Capacitor } from '@capacitor/core';
import { initPerformanceMode } from './lib/performanceMode';

initPerformanceMode();
if (Capacitor.getPlatform() === 'android') {
  document.documentElement.classList.add('oikko-android-native');
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Provider store={store}>
      <AccentThemeProvider>
        <RouterProvider router={router} />
        <Toaster
          position="top-right"
          theme="dark"
          richColors
          toastOptions={{
            style: {
              background: 'rgba(12, 19, 25, 0.92)',
              border: '1px solid rgba(255, 255, 255, 0.09)',
              backdropFilter: 'blur(20px)',
              color: '#eef3f6',
              borderRadius: '16px',
            },
          }}
        />
      </AccentThemeProvider>
    </Provider>
  </StrictMode>
);

if ('serviceWorker' in navigator && import.meta.env.PROD && !Capacitor.isNativePlatform()) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => undefined);
  });
}
