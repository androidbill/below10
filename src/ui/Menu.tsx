import { useState } from 'react';
import { DECLARE_MAX, PENALTY, SCORE_LIMIT, TURNS_EACH } from '../game/engine';
import { APP_NAME, APP_VERSION, install, isApple, isInstalled, refresh, shareApp } from './device';
import { musicOn, setMusicOn } from './music';
import { buzz, buzzOn, play, setBuzzOn, setSoundOn, soundOn } from './sounds';
import { stats } from './stats';
import { screenReport } from './tablet';
import { CARD_BACKS, THEMES, type ThemeId, applyBack, applyTheme, savedBack, savedTheme } from './theme';

type Panel = 'menu' | 'themes' | 'backs' | 'rules' | 'about' | 'stats' | 'install' | null;

export function Menu({ onLeave }: { onLeave?: () => void }) {
  const [panel, setPanel] = useState<Panel>(null);
  const [theme, setTheme] = useState<ThemeId>(savedTheme);
  const choose = (id: ThemeId) => { applyTheme(id); setTheme(id); };
  const [back, setBack] = useState(savedBack);
  const chooseBack = (id: string) => { applyBack(id); setBack(id); };
  const [shareNote, setShareNote] = useState('');
  const [sound, setSound] = useState(soundOn);
  const [music, setMusic] = useState(musicOn);
  const [vibrate, setVibrate] = useState(buzzOn);
  const toggleMusic = () => { setMusicOn(!music); setMusic(!music); };
  const toggleVibrate = () => { setBuzzOn(!vibrate); setVibrate(!vibrate); if (!vibrate) buzz(80); };
  const toggleSound = () => { setSoundOn(!sound); setSound(!sound); if (!sound) play('play'); };
  const share = async () => {
    const outcome = await shareApp();
    setShareNote(outcome === 'copied' ? 'Link copied' : outcome === 'failed' ? "Couldn't share. Copy the address instead." : '');
  };

  return (
    <>
      <button className="burger" aria-label="Menu" onClick={() => { setShareNote(''); setPanel('menu'); }}><span /><span /><span /></button>
      {panel && (
        <div className="scrim" onClick={() => setPanel(null)}>
          <div className="sheet" role="dialog" onClick={(e) => e.stopPropagation()}>
            {panel === 'menu' && (
              <>
                <h2>Menu</h2>
                <button onClick={() => setPanel('themes')}>Themes</button>
                <button onClick={() => setPanel('backs')}>Card backs</button>
                <button onClick={() => setPanel('rules')}>How to play</button>
                <button onClick={() => setPanel('stats')}>My stats</button>
                <button onClick={toggleSound} aria-pressed={sound}>Sound: {sound ? 'On' : 'Off'}</button>
                <button onClick={toggleMusic} aria-pressed={music}>Music: {music ? 'On' : 'Off'}</button>
                {'vibrate' in navigator && <button onClick={toggleVibrate} aria-pressed={vibrate}>Vibration: {vibrate ? 'On' : 'Off'}</button>}
                {!isInstalled() && <button onClick={async () => { if (!(await install())) setPanel('install'); else setPanel(null); }}>Install app</button>}
                <button onClick={share}>Share</button>
                {shareNote && <p className="small center" role="status">{shareNote}</p>}
                <button onClick={() => void refresh()}>Refresh</button>
                <button onClick={() => setPanel('about')}>About</button>
                {onLeave && <button onClick={() => { setPanel(null); onLeave(); }}>Leave game</button>}
              </>
            )}
            {panel === 'themes' && (
              <>
                <h2>Themes</h2>
                {(['dark', 'light'] as const).map((mode) => (
                  <section key={mode}>
                    <p className="group">{mode === 'dark' ? 'Dark' : 'Light'}</p>
                    <div className="choices">
                      {THEMES.filter((t) => t.mode === mode).map((t) => (
                        <button key={t.id} className={t.id === theme ? 'selected' : ''} aria-pressed={t.id === theme} onClick={() => choose(t.id)}>
                          <i className="swatch" style={{ background: `linear-gradient(135deg, ${t.bg} 50%, ${t.accent} 50%)` }} />
                          {t.name}
                        </button>
                      ))}
                    </div>
                  </section>
                ))}
              </>
            )}
            {panel === 'backs' && (
              <>
                <h2>Card backs</h2>
                <div className="backs">
                  {CARD_BACKS.map((b) => (
                    <button key={b.id} data-back={b.id} className={b.id === back ? 'selected' : ''} aria-pressed={b.id === back} onClick={() => chooseBack(b.id)}>
                      <i className="card back" />
                      {b.name}
                    </button>
                  ))}
                </div>
              </>
            )}
            {panel === 'stats' && (
              <>
                <h2>My stats</h2>
                <dl className="stats">
                  {([['Games played', stats().games], ['Games won', stats().wins], ['Win streak', stats().streak], ['Best streak', stats().best], ['Good declares', stats().declares], ['Times caught', stats().caught]] as const).map(([label, n]) => (
                    <div key={label}><dt>{label}</dt><dd>{n}</dd></div>
                  ))}
                </dl>
              </>
            )}
            {panel === 'rules' && (
              <div className="rules">
                <h2>How to play</h2>
                <p>Everyone starts with 7 cards. Ace counts 1, number cards count their number, and J, Q and K count 10. Get your total low.</p>
                <p><b>Your turn:</b> take the top card of the deck or the discard pile, then throw one card, or several of the same rank. You can't throw back the single card you just took from the pile.</p>
                <p><b>Declare:</b> with {DECLARE_MAX} or less, you may declare before drawing. If anyone ties or beats you, you add {PENALTY} penalty points.</p>
                <p><b>House rules</b> are chosen before a game. <b>2 decks</b> seats up to 8. <b>Runs</b> lets you throw 3 or more in a row of one suit, Ace low. <b>Flip-flop jokers</b> adds 4 jokers that count −1, +4, −6 or +8 for one, two, three or four held. <b>Winner scores 0</b> adds nothing for a winning declare. <b>Zero declare</b> gives everyone else +20 when you declare at 0 and win. <b>Last chance</b> gives everyone else one more turn after a declare.</p>
                <p><b>Scoring:</b> after each round everyone adds their hand total. Go over the match total ({SCORE_LIMIT} unless changed) and you're out. If nobody declares in {TURNS_EACH} turns each, the lowest hand wins the round.</p>
              </div>
            )}
            {panel === 'install' && (
              <div className="rules">
                <h2>Install {APP_NAME}</h2>
                {isApple() ? (
                  <p>In Safari, tap the <b>Share</b> button, then <b>Add to Home Screen</b>.</p>
                ) : (
                  <p>Open your browser's menu (<b>⋮</b>), then choose <b>Install app</b> or <b>Add to Home screen</b>.</p>
                )}
              </div>
            )}
            {panel === 'about' && (
              <div className="about">
                <img src={`${import.meta.env.BASE_URL}icon-192.png`} alt="" width="96" height="96" />
                <h2>{APP_NAME}</h2>
                <p className="small">Version {APP_VERSION}</p>
                <p>Created by: Bill Parsons</p>
                <p className="small">{screenReport()}</p>
              </div>
            )}
            <button className="quiet" onClick={() => setPanel(null)}>Close</button>
          </div>
        </div>
      )}
    </>
  );
}
