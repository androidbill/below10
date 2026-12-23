import { useState } from 'react';
import { DECLARE_MAX, PENALTY, SCORE_LIMIT, TURNS_EACH } from '../game/engine';
import { THEMES, type ThemeId, applyTheme, savedTheme } from './theme';

type Panel = 'menu' | 'themes' | 'rules' | null;

export function Menu({ onLeave }: { onLeave?: () => void }) {
  const [panel, setPanel] = useState<Panel>(null);
  const [theme, setTheme] = useState<ThemeId>(savedTheme);
  const choose = (id: ThemeId) => { applyTheme(id); setTheme(id); };

  return (
    <>
      <button className="burger" aria-label="Menu" onClick={() => setPanel('menu')}><span /><span /><span /></button>
      {panel && (
        <div className="scrim" onClick={() => setPanel(null)}>
          <div className="sheet" role="dialog" onClick={(e) => e.stopPropagation()}>
            {panel === 'menu' && (
              <>
                <h2>Menu</h2>
                <button onClick={() => setPanel('themes')}>Themes</button>
                <button onClick={() => setPanel('rules')}>How to play</button>
                {onLeave && <button onClick={() => { setPanel(null); onLeave(); }}>Leave game</button>}
              </>
            )}
            {panel === 'themes' && (
              <>
                <h2>Themes</h2>
                {THEMES.map((t) => (
                  <button key={t.id} className={t.id === theme ? 'selected' : ''} aria-pressed={t.id === theme} onClick={() => choose(t.id)}>
                    <i className="swatch" style={{ background: `linear-gradient(135deg, ${t.swatch[0]} 50%, ${t.swatch[1]} 50%)` }} />
                    {t.name}
                  </button>
                ))}
              </>
            )}
            {panel === 'rules' && (
              <div className="rules">
                <h2>How to play</h2>
                <p>Everyone starts with 7 cards. Ace counts 1, number cards count their number, and J, Q and K count 10. Get your total low.</p>
                <p><b>Your turn:</b> take the top card of the deck or the discard pile, then throw one card, or several of the same rank. You can't throw back the single card you just took from the pile.</p>
                <p><b>Declare:</b> with {DECLARE_MAX} or less, you may declare before drawing. If anyone ties or beats you, you add {PENALTY} penalty points.</p>
                <p><b>Scoring:</b> after each round everyone adds their hand total. Over {SCORE_LIMIT} and you're out. If nobody declares in {TURNS_EACH} turns each, the lowest hand wins the round.</p>
              </div>
            )}
            <button className="quiet" onClick={() => setPanel(null)}>Close</button>
          </div>
        </div>
      )}
    </>
  );
}
