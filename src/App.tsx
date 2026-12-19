/// <reference types="vite/client" />
import "./services";
import "./dashboard.css";
import { useEffect } from 'react';

export default function App() {
  useEffect(() => {
    if (document.getElementById('dashboard-script')) return;
    const script = document.createElement('script');
    script.id = 'diary-script';
    script.src = './diary.js';
    const dashboard = document.createElement('script');
    dashboard.id = 'dashboard-script';
    dashboard.src = './dashboard.js';
    dashboard.onload = () => document.body.append(script);
    document.body.append(dashboard);
    if (import.meta.env.PROD && 'serviceWorker' in navigator) {
      navigator.serviceWorker.register('./sw.js').catch(console.warn);
    }
  }, []);

  return <>
    <main id="app" />
    <div id="sheet" className="ov" hidden role="dialog" aria-modal="true" />
  </>;
}
