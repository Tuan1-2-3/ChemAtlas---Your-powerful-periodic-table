import {createRoot} from 'react-dom/client';
import {registerSW} from 'virtual:pwa-register';
import 'katex/dist/katex.min.css';
import App from './App.tsx';
import {I18nProvider} from './i18n/I18nContext';
import './index.css';
import {shouldRegisterServiceWorker} from './utils/platform';

if (shouldRegisterServiceWorker()) {
  registerSW({immediate: true});
}

createRoot(document.getElementById('root')!).render(
  <I18nProvider>
    <App />
  </I18nProvider>,
);
