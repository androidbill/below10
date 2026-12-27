import { useState } from 'react';
import { Icon, type IconName } from './art/Icon';
import { APP_NAME, APP_VERSION, install, isApple, isInstalled, refresh, shareApp } from './device';
import { Looks } from './Looks';
import { musicOn, setMusicOn } from './music';
import { Sheet } from './Sheet';
import { buzz, buzzOn, play, setBuzzOn, setSoundOn, soundOn } from './sounds';
import { StatsPanel } from './StatsPanel';
import { Tutorial } from './Tutorial';

export type Panel = 'menu' | 'looks' | 'rules' | 'about' | 'stats' | 'install' | null;

const TITLES = { menu: 'Menu', looks: 'Table & cards', rules: 'How to play', about: APP_NAME, stats: 'My record', install: `Install ${APP_NAME}` };

function Toggle({ label, on, icon, onClick }: { label: string; on: boolean; icon: IconName; onClick: () => void }) {
  return (
    <button className="line" onClick={onClick} aria-pressed={on}>
      <Icon name={icon} />
      <span>{label}</span>
      <i className={`switch${on ? ' on' : ''}`} />
    </button>
  );
}

export function Panels({ panel, setPanel, onHome, onLeave }: {
  panel: Panel; setPanel: (p: Panel) => void; onHome?: () => void; onLeave?: () => void;
}) {
  const [note, setNote] = useState('');
  const [sound, setSound] = useState(soundOn);
  const [music, setMusic] = useState(musicOn);
  const [vibrate, setVibrate] = useState(buzzOn);
  if (!panel) return null;
  const close = () => { setNote(''); setPanel(null); };
  if (panel === 'rules') return <Tutorial onClose={close} />;

  const link = (label: string, icon: IconName, run: () => void) => (
    <button className="line" onClick={run}><Icon name={icon} /><span>{label}</span><Icon name="next" className="muted" /></button>
  );
  const share = async () => {
    const outcome = await shareApp();
    setNote(outcome === 'copied' ? 'Link copied' : outcome === 'failed' ? "Couldn't share. Copy the address instead." : '');
  };

  return (
    <Sheet title={TITLES[panel]} onClose={close} onBack={panel === 'menu' ? undefined : () => setPanel('menu')}>
      {panel === 'menu' && (
        <div className="lines">
          {onHome && link('Main menu', 'back', () => { close(); onHome(); })}
          <Toggle label="Sound effects" icon={sound ? 'sound' : 'mute'} on={sound} onClick={() => { setSoundOn(!sound); setSound(!sound); if (!sound) play('play'); }} />
          <Toggle label="Music" icon={music ? 'sound' : 'mute'} on={music} onClick={() => { setMusicOn(!music); setMusic(!music); }} />
          {'vibrate' in navigator && <Toggle label="Vibration" icon="bolt" on={vibrate} onClick={() => { setBuzzOn(!vibrate); setVibrate(!vibrate); if (!vibrate) buzz(80); }} />}
          {link('Table & cards', 'brush', () => setPanel('looks'))}
          {link('How to play', 'help', () => setPanel('rules'))}
          {link('My record', 'chart', () => setPanel('stats'))}
          {!isInstalled() && link('Install app', 'install', async () => { if (!(await install())) setPanel('install'); else close(); })}
          {link('Share the game', 'share', share)}
          {note && <p className="muted centre" role="status">{note}</p>}
          {link('Refresh', 'refresh', () => void refresh())}
          {link('About', 'info', () => setPanel('about'))}
          {onLeave && <button className="line warn" onClick={() => { close(); onLeave(); }}><Icon name="exit" /><span>Leave game</span></button>}
        </div>
      )}
      {panel === 'looks' && <Looks />}
      {panel === 'stats' && <StatsPanel />}
      {panel === 'install' && (
        <p>{isApple() ? <>In Safari, tap the <b>Share</b> button, then <b>Add to Home Screen</b>.</> : <>Open your browser's menu (<b>⋮</b>), then choose <b>Install app</b> or <b>Add to Home screen</b>.</>}</p>
      )}
      {panel === 'about' && (
        <div className="centre">
          <img src={`${import.meta.env.BASE_URL}icon-192.png`} alt="" width="96" height="96" className="app-icon" />
          <p className="muted">Version {APP_VERSION}</p>
          <p>Created by Bill Parsons</p>
        </div>
      )}
    </Sheet>
  );
}

export function MenuButton({ onHome, onLeave }: { onHome?: () => void; onLeave?: () => void }) {
  const [panel, setPanel] = useState<Panel>(null);
  return (
    <>
      <button className="round" aria-label="Menu" onClick={() => { play('tap'); setPanel('menu'); }}><Icon name="menu" /></button>
      <Panels panel={panel} setPanel={setPanel} onHome={onHome} onLeave={onLeave} />
    </>
  );
}
