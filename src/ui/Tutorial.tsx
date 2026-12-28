import { type ReactNode, useState } from 'react';
import { DECLARE_MAX, PENALTY, SCORE_LIMIT, TURNS_EACH } from '../game/engine';
import { CardBack, CardView } from './CardView';
import { Sheet } from './Sheet';

const c = (rank: number, suit: number) => suit * 13 + rank - 1;
const Row = ({ cards }: { cards: number[] }) => <div className="demo">{cards.map((x) => <CardView key={x} card={x} />)}</div>;

const STEPS: { title: string; art: ReactNode; text: ReactNode }[] = [
  {
    title: 'Get low',
    art: <Row cards={[c(1, 0), c(4, 1), c(9, 3), c(13, 2)]} />,
    text: <>Everyone holds 7 cards. Ace is <b>1</b>, numbers count as shown, and J, Q, K are <b>10</b>. You want the smallest total at the table.</>,
  },
  {
    title: 'Draw, then throw',
    art: <div className="demo"><CardBack /><CardView card={c(3, 1)} /></div>,
    text: <>On your turn take the top of the <b>deck</b> or the <b>pile</b>, then throw. You can't throw straight back the single card you took from the pile.</>,
  },
  {
    title: 'Throw matches together',
    art: <Row cards={[c(12, 0), c(12, 1), c(12, 2)]} />,
    text: <>Cards of the <b>same rank</b> leave your hand in one go. Three Queens is 30 points gone.</>,
  },
  {
    title: 'Declare… carefully',
    art: <Row cards={[c(1, 2), c(2, 0), c(3, 3)]} />,
    text: <>At <b>{DECLARE_MAX} or less</b> you may declare before drawing. Lowest alone wins the round. If anyone ties or beats you, you take <b>+{PENALTY}</b>.</>,
  },
];

export function Tutorial({ onClose }: { onClose: () => void }) {
  const [step, setStep] = useState(0);
  const last = step === STEPS.length - 1;
  const { title, art, text } = STEPS[step];
  return (
    <Sheet title="How to play" onClose={onClose} className="tutorial">
      <div className="lesson" key={step}>
        {art}
        <h3>{title}</h3>
        <p>{text}</p>
      </div>
      <div className="pips" aria-hidden="true">{STEPS.map((s, i) => <i key={s.title} className={i === step ? 'on' : ''} />)}</div>
      <button className="btn gold" onClick={() => (last ? onClose() : setStep(step + 1))}>{last ? "Let's play" : 'Next'}</button>
      <details>
        <summary>Full rules</summary>
        <p>Over a match your hand total is added after each round. Go over the match total ({SCORE_LIMIT} unless changed) and you're out; the last player standing wins. If nobody declares in {TURNS_EACH} turns each, the lowest hand takes the round.</p>
        <p><b>House rules</b> are chosen before a game. <b>2 decks</b> seats up to 8. <b>Runs</b> lets you throw 3 or more in a row of one suit, Ace low. <b>Flip-flop jokers</b> adds 4 jokers that count −1, +4, −6 or +8 for one, two, three or four held. <b>Winner scores 0</b> adds nothing for a winning declare. <b>Zero declare</b> gives everyone else +10 when you declare at 0 and win. <b>Last chance</b> gives everyone else one more turn after a declare. <b>Double down</b> lets a declarer raise the stakes: win and everyone else gets +10, get caught and you take 20. Runs, Winner scores 0, Zero declare, Last chance and Double down start switched on.</p>
      </details>
    </Sheet>
  );
}
