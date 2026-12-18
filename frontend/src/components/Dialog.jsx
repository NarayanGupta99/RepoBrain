import { useEffect, useRef } from 'react';
import { X } from 'lucide-react';

export function Dialog({ label, children, close, className = '' }) {
  const ref = useRef();
  useEffect(() => {
    const dialog = ref.current;
    dialog.showModal();
    dialog.querySelector('[data-focus]')?.focus();
    return () => dialog.close();
  }, []);

  return (
    <dialog
      ref={ref}
      className={'dialog ' + className}
      aria-label={label}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      <div className="dialog-body">{children}</div>
    </dialog>
  );
}

export function DialogTitle({ children, close }) {
  return (
    <div className="dialog-heading">
      <h2>{children}</h2>
      <button className="icon-btn" onClick={close} aria-label="Close">
        <X size={18} />
      </button>
    </div>
  );
}
