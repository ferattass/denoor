import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { App } from './app/App';
import { Providers } from './app/providers';
import { guncellemeyiIzle } from './lib/guncelleme';
import './styles.css';

// Sunucuya yeni surum cikinca kasa kendini yeniler (bosta oldugu an).
guncellemeyiIzle();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <Providers>
        <App />
      </Providers>
    </BrowserRouter>
  </StrictMode>,
);
