import { type ReactNode, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Icon } from './art/Icon';

/** A panel that slides up from the bottom (or sits centred on a big screen). */
export function Sheet({ title, onClose, onBack, children, className = '' }: {
  title: string; onClose: () => void; onBack?: () => void; children: ReactNode; className?: string;
}) {
  useEffect(() => {
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    addEventListener('keydown', key);
    return () => removeEventListener('keydown', key);
  }, [onClose]);
  return createPortal(
    <div className="scrim" onClick={onClose}>
      <div className={`sheet ${className}`} role="dialog" aria-modal="true" aria-label={title} onClick={(e) => e.stopPropagation()}>
        <div className="sheet-head">
          {onBack ? <button className="round ghost-btn" aria-label="Back" onClick={onBack}><Icon name="back" /></button> : <span />}
          <h2>{title}</h2>
          <button className="round ghost-btn" aria-label="Close" onClick={onClose}><Icon name="close" /></button>
        </div>
        <div className="sheet-body">{children}</div>
      </div>
    </div>,
    document.body,
  );
}

export function Confirm({ title, text, yes, onYes, onNo }: { title: string; text: string; yes: string; onYes: () => void; onNo: () => void }) {
  return (
    <Sheet title={title} onClose={onNo} className="confirm">
      <p className="centre muted">{text}</p>
      <button className="btn danger" onClick={onYes}>{yes}</button>
      <button className="btn" onClick={onNo}>Stay</button>
    </Sheet>
  );
}
