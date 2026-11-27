import React, { useEffect } from "react";
import { createPortal } from "react-dom";
import "./Lightbox.css";

/* *
 * Overlay a pantalla completa que muestra una obra en su tamaño real.
 * Se cierra haciendo clic fuera de la imagen, con el botón "×" o con
 * la tecla Escape.
 *
 * @param {{ imageSrc: string, title: string, onClose: () => void }} props
 */
function Lightbox({ imageSrc, title, onClose }) {
  // Permite cerrar con la tecla Escape sin importar dónde esté el foco.
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  // Se monta con un portal directamente en <body>, fuera del árbol de
  // .gallery-item. Si se renderizara anidado ahí adentro, el "position:
  // fixed" de este overlay quedaría contenido por la tarjeta en vez de
  // por la ventana del navegador (cualquier ancestro con "transform"
  // activo —como el zoom en :hover de la tarjeta— se convierte en el
  // "containing block" de sus descendientes "fixed").
  return createPortal(
    <div
      className="lightbox-overlay"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={onClose}
    >
      <button className="lightbox-close" onClick={onClose} aria-label="Cerrar">
        ×
      </button>
      {/* stopPropagation: un clic sobre la imagen no debe cerrar el modal */}
      <img
        src={imageSrc}
        alt={title}
        className="lightbox-image"
        onClick={(e) => e.stopPropagation()}
      />
      <p className="lightbox-caption">{title}</p>
    </div>,
    document.body
  );
}

export default Lightbox;
