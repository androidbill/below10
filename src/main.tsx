import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './ui/device';
import { App } from './ui/App';
import './ui/styles.css';
import { applyTheme, savedTheme } from './ui/theme';
import { keepUpToDate } from './ui/updates';

applyTheme(savedTheme());
keepUpToDate();
createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>);
