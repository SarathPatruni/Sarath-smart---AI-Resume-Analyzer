import { Check, X } from 'lucide-react';
import { useEffect, useRef } from 'react';

interface HelpModalProps {
  open: boolean;
  onClose: () => void;
}

export default function HelpModal({ open, onClose }: HelpModalProps) {
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const modalRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!open) return;

    closeButtonRef.current?.focus();
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') onClose();
      if (event.key === 'Tab' && modalRef.current) {
        const focusable = modalRef.current.querySelectorAll<HTMLElement>(
          'button:not([disabled]), [href], input:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
        );
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last?.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first?.focus();
        }
      }
    }
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="modal-backdrop" onMouseDown={(event) => {
      if (event.target === event.currentTarget) onClose();
    }}>
      <section
        className="help-modal"
        ref={modalRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="help-modal-title"
      >
        <div className="modal-header">
          <div>
            <span className="eyebrow">A BETTER MATCH STARTS HERE</span>
            <h2 id="help-modal-title">Write a clear job description</h2>
          </div>
          <button
            ref={closeButtonRef}
            className="icon-button"
            type="button"
            aria-label="Close job description tips"
            onClick={onClose}
          >
            <X size={19} />
          </button>
        </div>
        <p className="modal-intro">
          The more specific the role requirements, the more useful your comparison will be.
        </p>
        <ul className="tip-list">
          <li><Check size={16} /> Include the role title and what the person will do.</li>
          <li><Check size={16} /> List essential skills, tools, and experience levels.</li>
          <li><Check size={16} /> Separate required qualifications from nice-to-haves.</li>
          <li><Check size={16} /> Keep the wording job-related and avoid personal criteria.</li>
        </ul>
        <button className="button modal-done" type="button" onClick={onClose}>
          Got it
        </button>
      </section>
    </div>
  );
}
