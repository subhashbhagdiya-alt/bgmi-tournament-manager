import React, { Suspense, lazy } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import { liveEnabled } from './env.js';
import './app.css';

// Live mode (real Supabase backend) loads only when the env vars are set; otherwise the offline demo runs.
const LiveApp = lazy(() => import('./live/LiveApp.jsx'));

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    {liveEnabled ? <Suspense fallback={null}><LiveApp /></Suspense> : <App />}
  </React.StrictMode>,
);
