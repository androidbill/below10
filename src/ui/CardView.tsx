import { type Card, RANKS, SUITS, isJoker, label, rankOf, suitOf } from '../game/cards';
import { CardArt, hasArt } from './CardArt';

export function CardView({ card, selected, fresh, onClick }: { card: Card; selected?: boolean; fresh?: boolean; onClick?: () => void }) {
  const red = suitOf(card) === 1 || suitOf(card) === 2;
  const joker = isJoker(card);
  const className = `card${red ? ' red' : ''}${joker ? ' joker' : ''}${selected ? ' selected' : ''}`;
  const face = (
    <>
      <span className="corner">{joker ? <>JK</> : <>{RANKS[rankOf(card)]}<br />{SUITS[suitOf(card)]}</>}</span>
      {hasArt(rankOf(card)) ? <CardArt rank={rankOf(card)} /> : <span className="pip">{SUITS[suitOf(card)]}</span>}
      {fresh && <span className="new">NEW</span>}
    </>
  );
  return onClick ? (
    <button className={className} data-card={card} onClick={onClick} aria-pressed={selected} aria-label={label(card)}>{face}</button>
  ) : (
    <span className={className} data-card={card} role="img" aria-label={label(card)}>{face}</span>
  );
}
