import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { APP_VERSION } from './ui/device';
import { App } from './ui/App';
import './ui/styles.css';
import { fitTablet } from './ui/tablet';
import { applyBack, applyTheme, savedBack, savedTheme } from './ui/theme';
import { keepUpToDate } from './ui/updates';

fitTablet();
applyTheme(savedTheme());
applyBack(savedBack());
keepUpToDate();
createRoot(document.getElementById('root')!).render(<StrictMode><span className="version">v{APP_VERSION}</span>
    <App /></StrictMode>);
