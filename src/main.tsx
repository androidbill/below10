import '@fontsource-variable/fraunces';
import '@fontsource-variable/outfit';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './ui/App';
import './ui/styles.css';
import { applyBack, applyFelt, savedBack, savedFelt } from './ui/theme';
import { keepUpToDate } from './ui/updates';

applyFelt(savedFelt());
applyBack(savedBack());
keepUpToDate();
createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>);
