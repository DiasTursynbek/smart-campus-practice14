import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import P13App from './p13/P13App.tsx';
import './index.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <P13App />
  </StrictMode>
);
