import { type ReactNode, useState } from 'react';
import { type Card, JOKERS } from '../game/cards';
import { STANDARD, type Rules } from '../game/rules';
import { CardView } from './CardView';

const KEY = 'b10-rules-2';
export function savedRules(): Rules {
  const saved = localStorage.getItem(KEY);
  if (saved) return { ...STANDARD, ...JSON.parse(saved) };
  // Choices saved before these rules came on by default: only decks and jokers carry over.
  const { decks = STANDARD.decks, jokers = STANDARD.jokers } = JSON.parse(localStorage.getItem('b10-rules') ?? '{}') as Partial<Rules>;
  return { ...STANDARD, decks, jokers };
}
export const saveRules = (rules: Rules) => localStorage.setItem(KEY, JSON.stringify(rules));

// Card ids are suit * 13 + rank, with suits in the order spades, hearts, diamonds, clubs.
const card = (rank: number, suit: number) => suit * 13 + rank - 1;

function Example({ cards, children }: { cards: Card[]; children: ReactNode }) {
  return (
    <div className="example">
      <div className="demo small">{cards.map((c) => <CardView key={c} card={c} />)}</div>
      <span>{children}</span>
    </div>
  );
}

const HELP = {
  doubles: <p>When you declare you may double the stakes. Win and everyone else gets 10 extra points. Get caught and you take 20 instead of 10.</p>,
  lastTurn: <p>When someone declares, every other player still gets one more turn before the hands are compared. Nobody else can declare.</p>,
  freeWin: <p>If you declare and nobody ties or beats you, nothing is added to your score. Off, you add your hand total as usual.</p>,
  zeroBonus: <p>Declare at 0 and win, and everyone else gets 10 points on top of their hand. A hand reaches 0 by being empty, or with jokers.</p>,
  decks: (
    <>
      <p>One deck has 52 cards, for 2 to 6 players.</p>
      <p>Two decks have 104 cards, for up to 8 players. With twice the cards, five or more of a kind can go together.</p>
      <Example cards={[card(7, 1), card(7, 0), card(7, 3), card(7, 2), 52 + card(7, 1)]}>Five Sevens</Example>
    </>
  ),
  runs: (
    <>
      <p>As well as cards of the same rank, you can throw three or more in a row of one suit. The highest lands on top.</p>
      <Example cards={[card(3, 0), card(4, 0), card(5, 0)]}>A run ✓</Example>
      <Example cards={[card(1, 1), card(2, 1), card(3, 1)]}>Ace is low ✓</Example>
      <Example cards={[card(12, 1), card(13, 1), card(1, 1)]}>Can't wrap round ✗</Example>
    </>
  ),
  jokers: (
    <>
      <p>Adds 4 jokers. What they count depends on how many you hold.</p>
      <Example cards={JOKERS.slice(0, 1)}>−1</Example>
      <Example cards={JOKERS.slice(0, 2)}>+4</Example>
      <Example cards={JOKERS.slice(0, 3)}>−6</Example>
      <Example cards={JOKERS}>+8</Example>
      <p>A hand never counts below 0. Jokers can be thrown together, but they aren't wild.</p>
    </>
  ),
};

export function HouseRules({ rules, onChange, players = 0 }: {
  rules: Rules;
  /** Left out for players who can see the rules but not change them. */
  onChange?: (rules: Rules) => void;
  /** How many are already at the table. */
  players?: number;
}) {
  const [help, setHelp] = useState<keyof typeof HELP | null>(null);
  const set = (change: Partial<Rules>) => onChange?.({ ...rules, ...change });

  const row = <T,>(id: keyof typeof HELP, name: string, note: string, value: T, options: [T, string, boolean?][], pick: (v: T) => void) => (
    <div className="rule">
      <div className="rule-row">
        <div className="rule-name">
          <b>{name}</b>
          <button className="ask" aria-label={`About ${name}`} aria-expanded={help === id} onClick={() => setHelp(help === id ? null : id)}>?</button>
          <small>{note}</small>
        </div>
        <div className="choice" role="group" aria-label={name}>
          {options.map(([option, text, blocked]) => (
            <button key={text} className={value === option ? 'on' : ''} aria-pressed={value === option} disabled={!onChange || blocked} onClick={() => pick(option)}>{text}</button>
          ))}
        </div>
      </div>
      {help === id && <div className="help">{HELP[id]}</div>}
    </div>
  );

  return (
    <section className="house" aria-label="House rules">
      <p className="eyebrow">House rules</p>
      {row('decks', 'Decks', rules.decks === 2 ? '104 cards · 8 players' : '52 cards · 6 players', rules.decks,
        [[1, '1', players > 6], [2, '2']] as [Rules['decks'], string, boolean?][], (decks) => set({ decks }))}
      {row('runs', 'Runs', '3+ in a row, same suit', rules.runs, [[false, 'Off'], [true, 'On']], (runs) => set({ runs }))}
      {row('jokers', 'Flip-flop jokers', 'odd lowers · even raises', rules.jokers, [[false, 'Off'], [true, 'On']], (jokers) => set({ jokers }))}
      {row('freeWin', 'Winner scores 0', 'declare and win: no points', rules.freeWin, [[false, 'Off'], [true, 'On']], (freeWin) => set({ freeWin }))}
      {row('zeroBonus', 'Zero declare', 'declare at 0: others +10', rules.zeroBonus, [[false, 'Off'], [true, 'On']], (zeroBonus) => set({ zeroBonus }))}
      {row('doubles', 'Double down', 'raise the stakes on a declare', !!rules.doubles, [[false, 'Off'], [true, 'On']], (doubles) => set({ doubles }))}
      {row('lastTurn', 'Last chance', 'others get one more turn', rules.lastTurn, [[false, 'Off'], [true, 'On']], (lastTurn) => set({ lastTurn }))}
    </section>
  );
}
