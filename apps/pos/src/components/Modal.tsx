import { useEffect, type ReactNode } from 'react';

interface ModalProps {
  title: string;
  onClose: () => void;
  children: ReactNode;
  /** Alt kisimdaki buton satiri */
  actions?: ReactNode;
  /** Odeme gibi kritik islemlerde disari tiklayarak kapanmasin */
  locked?: boolean;
}

export function Modal({ title, onClose, children, actions, locked }: ModalProps) {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !locked) onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose, locked]);

  return (
    <div
      className="modal-backdrop"
      onClick={(event) => {
        if (!locked && event.target === event.currentTarget) onClose();
      }}
    >
      <div className="modal" role="dialog" aria-modal="true" aria-label={title}>
        <h3 className="modal__title">{title}</h3>
        {children}
        {actions && <div className="modal__actions">{actions}</div>}
      </div>
    </div>
  );
}

/** Sebep isteyen onay kutusu — iptal, ikram, iade gibi islemler icin */
export function ReasonPrompt({
  title,
  label,
  confirmLabel,
  onConfirm,
  onClose,
  value,
  onChange,
  busy,
}: {
  title: string;
  label: string;
  confirmLabel: string;
  onConfirm: () => void;
  onClose: () => void;
  value: string;
  onChange: (value: string) => void;
  busy?: boolean;
}) {
  return (
    <Modal
      title={title}
      onClose={onClose}
      actions={
        <>
          <button type="button" className="btn" onClick={onClose}>
            Vazgec
          </button>
          <button
            type="button"
            className="btn btn--primary"
            disabled={value.trim().length < 2 || busy}
            onClick={onConfirm}
          >
            {confirmLabel}
          </button>
        </>
      }
    >
      <div className="field">
        <label htmlFor="reason">{label}</label>
        <input
          id="reason"
          className="input"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          autoFocus
        />
      </div>
    </Modal>
  );
}
