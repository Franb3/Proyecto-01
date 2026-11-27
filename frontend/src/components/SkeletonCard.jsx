import React from "react";
import "./SkeletonCard.css";

/* *
 * Una tarjeta "fantasma" con animación de shimmer, del mismo tamaño y
 * forma que una GalleryItem real. Se muestra mientras se carga la
 * primera página de la galería, en vez de un simple texto "Cargando...".
 */
function SkeletonCard() {
  return (
    <div className="skeleton-card" aria-hidden="true">
      <div className="skeleton-shimmer skeleton-image" />
      <div className="skeleton-shimmer skeleton-line skeleton-line--title" />
      <div className="skeleton-shimmer skeleton-line skeleton-line--author" />
      <div className="skeleton-actions">
        <div className="skeleton-shimmer skeleton-pill" />
        <div className="skeleton-shimmer skeleton-pill" />
        <div className="skeleton-shimmer skeleton-pill" />
      </div>
    </div>
  );
}

/* *
 * Grilla de varias SkeletonCard, para que coincida visualmente con
 * la grilla real de la galería mientras carga.
 * @param {{ count?: number }} props
 */
function SkeletonGrid({ count = 8 }) {
  return (
    <div className="gallery" aria-live="polite" aria-busy="true">
      {Array.from({ length: count }).map((_, i) => (
        <SkeletonCard key={i} />
      ))}
    </div>
  );
}

export default SkeletonGrid;
