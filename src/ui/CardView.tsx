import type { CSSProperties } from 'react';
import { type Card, label } from '../game/cards';
import { CardFace } from './art/CardFace';

export function CardView({ card, selected, fresh, onClick, style }: {
  card: Card; selected?: boolean; fresh?: boolean; onClick?: () => void; style?: CSSProperties;
}) {
  const className = `card face${selected ? ' selected' : ''}`;
  const inner = (
    <>
      <CardFace card={card} />
      {fresh && <span className="new">NEW</span>}
    </>
  );
  return onClick ? (
    <button type="button" className={className} style={style} data-card={card} onClick={onClick} aria-pressed={selected} aria-label={label(card)}>{inner}</button>
  ) : (
    <span className={className} style={style} data-card={card} role="img" aria-label={label(card)}>{inner}</span>
  );
}

export const CardBack = () => <span className="card back" aria-hidden="true" />;
