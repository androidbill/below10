import { useState } from 'react';
import type { Screen } from './App';
import { Avatar } from './art/Avatar';
import { Icon, type IconName } from './art/Icon';
import { CardView } from './CardView';
import { MenuButton } from './Menu';
import { AVATARS, type AvatarId } from './players';
import { TOUR, levelFor, progress, rankName } from './progress';
import { RUDE_NAME, isRude } from '../net/names';
import { Sheet } from './Sheet';
import { play } from './sounds';
import { Tutorial } from './Tutorial';

export function ProfileSheet({ name, avatar, onSave, onClose }: { name: string; avatar: AvatarId; onSave: (name: string, avatar: AvatarId) => void; onClose: () => void }) {
  const [draft, setDraft] = useState(name);
  const [face, setFace] = useState(avatar);
  const rude = isRude(draft);
  const save = () => {
    if (rude) return;
    onSave(draft.trim(), face);
    onClose();
  };
  return (
    <Sheet title="Your player" onClose={onClose}>
      <label className="field">
        Your name
        <input value={draft} maxLength={16} placeholder="Type a name" onChange={(e) => setDraft(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') save(); }} />
      </label>
      {rude && <p className="error" role="alert">{RUDE_NAME}</p>}
      <div className="avatar-grid" role="group" aria-label="Your character">
        {AVATARS.map((a) => (
          <button key={a} className={a === face ? 'on' : ''} aria-label={a} aria-pressed={a === face} onClick={() => { play('select'); setFace(a); }}><Avatar id={a} /></button>
        ))}
      </div>
      <button className="btn gold" disabled={rude} onClick={save}>Done</button>
    </Sheet>
  );
}

export function PlayerChip({ name, avatar, onClick }: { name: string; avatar: AvatarId; onClick: () => void }) {
  const [{ level, into, step }] = useState(() => levelFor(progress().xp));
  return (
    <button className="player-chip" onClick={onClick} aria-label="Your player">
      <Avatar id={avatar} />
      <span className="who">
        <b>{name || 'Tap to add your name'}</b>
        <small>Level {level} · {rankName(level)}</small>
        <i className="bar"><i style={{ width: `${(into / step) * 100}%` }} /></i>
      </span>
    </button>
  );
}

/** A new player is shown the ropes once; anyone who has played here before is not. */
const needsLesson = () => !['b10-taught', 'b10-name', 'b10-stats', 'b10-solo'].some((k) => localStorage.getItem(k) !== null);

export function Home({ name, avatar, onProfile, go, onContinue, error }: {
  name: string;
  avatar: AvatarId;
  onProfile: (name: string, avatar: AvatarId) => void;
  go: (screen: Screen) => void;
  onContinue?: () => void;
  error: string;
}) {
  const [editing, setEditing] = useState(false);
  const [lesson, setLesson] = useState(needsLesson);
  const [stars] = useState(() => progress().stars);
  const cleared = TOUR.filter((v) => stars[v.id]).length;

  const tile = (icon: IconName, title: string, note: string, run: () => void, kind = '') => (
    <button className={`tile ${kind}`} onClick={() => { play('tap'); run(); }}>
      <i><Icon name={icon} /></i>
      <span><b>{title}</b><small>{note}</small></span>
      <Icon name="next" />
    </button>
  );

  return (
    <main className="page home">
      <header className="topbar">
        <PlayerChip name={name} avatar={avatar} onClick={() => setEditing(true)} />
        <MenuButton />
      </header>

      <div className="hero">
        <div className="hero-cards" aria-hidden="true">
          {[0, 13, 26, 39].map((c, i) => <CardView key={c} card={c} style={{ '--i': i - 1.5 } as React.CSSProperties} />)}
        </div>
        <h1 className="logo">Below <em>10</em></h1>
        <p className="tagline">Go low. Declare. Don't get caught.</p>
      </div>

      <nav className="tiles">
        {onContinue && tile('play', 'Continue', 'Your game is waiting', onContinue, 'gold')}
        {tile('trophy', 'The Tour', cleared === TOUR.length ? 'Every table conquered' : `Next: ${TOUR[cleared]?.name ?? TOUR[0].name} · ${cleared}/${TOUR.length}`, () => go('tour'), onContinue ? '' : 'gold')}
        {tile('people', 'Play with friends', 'Private tables with a five-letter code', () => go('friends'))}
        {tile('bolt', 'Quick game', 'Your rules, your bots, works offline', () => go('quick'))}
      </nav>
      {error && <p className="error centre" role="alert">{error}</p>}

      {editing && <ProfileSheet name={name} avatar={avatar} onSave={onProfile} onClose={() => setEditing(false)} />}
      {lesson && <Tutorial onClose={() => { localStorage.setItem('b10-taught', '1'); setLesson(false); }} />}
    </main>
  );
}
