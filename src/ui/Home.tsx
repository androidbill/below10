import { useState, useRef } from 'react';
import type { Screen } from './App';
import { Avatar } from './art/Avatar';
import { Icon, type IconName } from './art/Icon';
import { CardView } from './CardView';
import { useFit } from './effects';
import { MenuButton } from './Menu';
import { AVATARS, type AvatarId } from './players';
import { daily, ordinal, twistFor } from './daily';
import { dayNumber } from './day';
import { STAGES, bestRun, run } from './gauntlet';
import { MISSION_XP, TOUR, levelFor, progress, rankName, streakNow, todaysMissions, unlockHint } from './progress';
import { EARNED, unlocked } from './theme';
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
        {AVATARS.map((a) => {
          const locked = !!EARNED[a] && !unlocked(EARNED[a]!);
          return (
            <button key={a} className={a === face ? 'on' : ''} disabled={locked} aria-label={locked ? `${a}, ${unlockHint(EARNED[a]!)}` : a} aria-pressed={a === face}
              onClick={() => { play('select'); setFace(a); }}>
              <Avatar id={a} />
              {locked && <small>{unlockHint(EARNED[a]!)}</small>}
            </button>
          );
        })}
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
  const [p] = useState(progress);
  const cleared = TOUR.filter((v) => p.stars[v.id]).length;
  const day = dayNumber();
  const today = daily(day);
  const streak = streakNow(p, day);
  const missions = todaysMissions(p, day);
  const current = run();

  const tile = (icon: IconName, title: string, note: string, run: () => void, kind = '') => (
    <button className={`tile ${kind}`} onClick={() => { play('tap'); run(); }}>
      <i><Icon name={icon} /></i>
      <span><b>{title}</b><small>{note}</small></span>
      <Icon name="next" />
    </button>
  );

  const body = useRef<HTMLDivElement>(null);
  useFit(body);

  const result = today?.result;
  const dealNote = !today ? `Day ${day} · ${twistFor(day).name} · one try`
    : !result ? 'In progress: finish your attempt'
      : result === 'quit' ? 'Given up. New cards tomorrow' : `${today.marks.join('')} ${ordinal(result.place)} with ${result.score} pts`;

  return (
    <main className="page home">
      <header className="topbar">
        <PlayerChip name={name} avatar={avatar} onClick={() => setEditing(true)} />
        <span className={`streak${streak ? ' on' : ''}`} title="Days in a row. One missed day is forgiven."><b>🔥 {streak}</b><small>streak</small></span>
        <MenuButton />
      </header>

      <div className="fit-box">
      <div className="fit" ref={body}>
      <div className="hero">
        <div className="hero-cards" aria-hidden="true">
          {[0, 13, 26, 39].map((c, i) => <CardView key={c} card={c} style={{ '--i': i - 1.5 } as React.CSSProperties} />)}
        </div>
        <h1 className="logo">Below <em>10</em></h1>
        <p className="tagline">Go low. Declare. Don't get caught.</p>
      </div>

      <nav className="tiles">
        {onContinue && tile('play', 'Continue', 'Your game is waiting', onContinue, 'gold')}
        {tile('star', 'Daily Deal', dealNote, () => go('daily'), !today && !onContinue ? 'gold' : '')}
        {tile('trophy', 'The Tour', cleared === TOUR.length ? 'Every table conquered' : `Next: ${TOUR[cleared]?.name ?? TOUR[0].name} · ${cleared}/${TOUR.length}`, () => go('tour'))}
        {tile('bolt', 'The Gauntlet', current && !current.over ? `Run in progress: fight ${current.stage + 1} of ${STAGES.length}` : bestRun() ? `Best run: ${bestRun()} of ${STAGES.length}` : 'Win, pick a perk, keep going', () => go('gauntlet'))}
        {tile('people', 'Play with friends', 'Private tables and your league', () => go('friends'))}
        {tile('play', 'Quick game', 'Your rules, your bots, works offline', () => go('quick'))}
      </nav>

      <section className="panel missions" aria-label="Today's missions">
        <p className="eyebrow">Today's missions · {MISSION_XP} XP each</p>
        <ul>
          {missions.map((m) => (
            <li key={m.id} className={m.done >= m.goal ? 'done' : ''}>
              <span>{m.text}</span>
              <b>{m.done >= m.goal ? <Icon name="check" /> : `${m.done}/${m.goal}`}</b>
            </li>
          ))}
        </ul>
      </section>
      {error && <p className="error centre" role="alert">{error}</p>}
      </div>
      </div>

      {editing && <ProfileSheet name={name} avatar={avatar} onSave={onProfile} onClose={() => setEditing(false)} />}
      {lesson && <Tutorial onClose={() => { localStorage.setItem('b10-taught', '1'); setLesson(false); }} />}
    </main>
  );
}
