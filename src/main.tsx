import {createRoot} from 'react-dom/client';
import {registerSW} from 'virtual:pwa-register';
import './fonts.css';
import App from './App.tsx';
import {I18nProvider} from './i18n/I18nContext';
import './index.css';
import {shouldRegisterServiceWorker} from './utils/platform';

if (shouldRegisterServiceWorker()) {
  const scheduleSW = () => {
    const start = () => {
      registerSW({immediate: true});
    };
    const ric = (window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: {timeout: number}) => number;
    }).requestIdleCallback;
    if (typeof ric === 'function') {
      ric(start, {timeout: 3000});
    } else {
      window.setTimeout(start, 1500);
    }
  };
  if (document.readyState === 'complete') {
    scheduleSW();
  } else {
    window.addEventListener('load', scheduleSW, {once: true});
  }
}

createRoot(document.getElementById('root')!).render(
  <I18nProvider>
    <App />
  </I18nProvider>,
);
