import React, { useEffect } from "react";
import { createPortal } from "react-dom";
import "./ConfirmModal.css";

/* *
 * Modal de confirmación genérico, en el mismo estilo visual que el
 * resto de la app (en vez del window.confirm() nativo del navegador,
 * que se ve fuera de lugar y no se puede personalizar).
 *
 * Se monta con un portal a document.body por la misma razón que
 * Lightbox: evita quedar "atrapado" por el transform de la tarjeta
 * que lo abre.
 *
 * @param {{
 *   title: string,
 *   message: string,
 *   confirmLabel?: string,
 *   danger?: boolean,
 *   onConfirm: () => void,
 *   onCancel: () => void,
 * }} props
 */
function ConfirmModal({ title, message, confirmLabel = "Confirmar", danger = false, onConfirm, onCancel }) {
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === "Escape") onCancel();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onCancel]);

  return createPortal(
    <div className="confirm-overlay" role="alertdialog" aria-modal="true" aria-label={title} onClick={onCancel}>
      <div className="confirm-card" onClick={(e) => e.stopPropagation()}>
        <h3>{title}</h3>
        <p>{message}</p>
        <div className="confirm-actions">
          <button className="confirm-cancel" onClick={onCancel}>
            Cancelar
          </button>
          <button className={`confirm-ok ${danger ? "confirm-ok--danger" : ""}`} onClick={onConfirm}>
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}

export default ConfirmModal;
