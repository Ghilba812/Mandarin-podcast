import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import './styles.css';
import { initMediaSession } from './player/mediaSession';
import { registerSW } from './pwa';
import { initActivity } from './player/activityTracker';

initMediaSession();
initActivity();
registerSW();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
