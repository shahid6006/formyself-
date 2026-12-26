import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';

// Register cache-first Service Worker for 100% offline launch & Android installability
if ('serviceWorker' in navigator && typeof window !== 'undefined') {
  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register('/sw.js', { scope: '/' })
      .catch(() => {
        // Silently ignore in restricted preview iframes that disallow service workers
      });
  });
}

createRoot(document.getElementById('root')!).render(<App />);
