import { type Card, RANKS, SUITS, label, rankOf, suitOf } from '../game/cards';

export function CardView({ card, selected, onClick }: { card: Card; selected?: boolean; onClick?: () => void }) {
  const red = suitOf(card) === 1 || suitOf(card) === 2;
  const className = `card${red ? ' red' : ''}${selected ? ' selected' : ''}`;
  const face = (
    <>
      <span className="corner">{RANKS[rankOf(card)]}<br />{SUITS[suitOf(card)]}</span>
      <span className="pip">{SUITS[suitOf(card)]}</span>
    </>
  );
  return onClick ? (
    <button className={className} onClick={onClick} aria-pressed={selected} aria-label={label(card)}>{face}</button>
  ) : (
    <span className={className} role="img" aria-label={label(card)}>{face}</span>
  );
}
