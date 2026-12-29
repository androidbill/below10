import '@fontsource-variable/fraunces';
import '@fontsource-variable/outfit';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './ui/App';
import './ui/styles.css';
import { applyBack, applyFace, savedFace, applyFelt, savedBack, savedFelt } from './ui/theme';
import { keepUpToDate } from './ui/updates';

applyFelt(savedFelt());
applyBack(savedBack());
applyFace(savedFace());
keepUpToDate();
createRoot(document.getElementById('root')!).render(<StrictMode><App /><span className="version-tag">v{__APP_VERSION__}</span></StrictMode>);
