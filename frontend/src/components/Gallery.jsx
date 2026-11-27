import React, { useState } from "react";
import { deleteArt, updateArt, toggleLike, resolveImageUrl } from "../api/api";
import { useAuth } from "../context/AuthContext";
import Lightbox from "./Lightbox";
import ConfirmModal from "./ConfirmModal";
import { LikeIcon, ShareIcon, ViewIcon } from "./icons";
import "./Gallery.css";

/* *
 * Una sola tarjeta de la galería. Se separó de Gallery para poder
 * manejar su propio estado (edición, lightbox, feedback de compartir)
 * sin afectar al resto de la lista.
 *
 * @param {{
 *   art: object,
 *   onChanged: (art: object) => void,
 *   onDeleted: (id: string) => void,
 *   onRequireAuth: () => void,
 * }} props
 */
function GalleryItem({ art, onChanged, onDeleted, onRequireAuth }) {
  const { user, token, isAuthenticated } = useAuth();
  const [editing, setEditing] = useState(false);
  const [title, setTitle] = useState(art.title);
  const [file, setFile] = useState(null);
  const [busy, setBusy] = useState(false);
  const [likeBusy, setLikeBusy] = useState(false);
  const [error, setError] = useState("");
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [shareStatus, setShareStatus] = useState("idle"); // "idle" | "copied"
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  const imageSrc = resolveImageUrl(art.imageUrl);
  const isOwner = user && art.owner && (art.owner._id === user.id || art.owner === user.id);

  /* *
   * Da o quita el "me gusta". Si nadie inició sesión, en vez de fallar
   * silenciosamente se le abre el panel de login/registro.
   */
  const handleLike = async () => {
    if (!isAuthenticated) {
      onRequireAuth();
      return;
    }
    setLikeBusy(true);
    try {
      const updated = await toggleLike(art._id, token);
      onChanged(updated);
    } catch (err) {
      setError(err.message);
    } finally {
      setLikeBusy(false);
    }
  };

  /* *
   * Comparte un enlace directo a la imagen. En navegadores/dispositivos
   * con soporte para la Web Share API (sobre todo móviles) abre el
   * selector nativo de compartir; en el resto, copia el enlace al
   * portapapeles y muestra una confirmación breve.
   */
  const handleShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: art.title,
          text: "Mira esta obra en Artwork Gallery",
          url: imageSrc,
        });
        return;
      } catch {
        // El usuario canceló el diálogo nativo: no hace falta avisar ni hacer fallback.
        return;
      }
    }

    try {
      await navigator.clipboard.writeText(imageSrc);
      setShareStatus("copied");
      setTimeout(() => setShareStatus("idle"), 2000);
    } catch {
      setError("No se pudo copiar el enlace. Copia la URL manualmente.");
    }
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const formData = new FormData();
      formData.append("title", title);
      if (file) formData.append("image", file);
      const updated = await updateArt(art._id, formData, token);
      onChanged(updated);
      setEditing(false);
      setFile(null);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async () => {
    setConfirmingDelete(false);
    setBusy(true);
    try {
      await deleteArt(art._id, token);
      onDeleted(art._id);
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  if (editing) {
    return (
      <div className="gallery-item gallery-item--editing">
        <form onSubmit={handleSaveEdit}>
          <input value={title} onChange={(e) => setTitle(e.target.value)} required />
          <label className="file-input file-input--compact">
            {file ? file.name : "Cambiar imagen (opcional)"}
            <input type="file" accept="image/*" onChange={(e) => setFile(e.target.files[0] || null)} />
          </label>
          {error && <p className="uploader-error">{error}</p>}
          <div className="gallery-edit-actions">
            <button type="submit" disabled={busy}>
              {busy ? "Guardando..." : "Guardar"}
            </button>
            <button type="button" onClick={() => setEditing(false)} disabled={busy}>
              Cancelar
            </button>
          </div>
        </form>
      </div>
    );
  }

  return (
    <div className="gallery-item">
      <button
        className="gallery-image-btn"
        onClick={() => setLightboxOpen(true)}
        title="Ver en tamaño completo"
      >
        <span className="gallery-image-frame">
          <img src={imageSrc} alt={art.title} loading="lazy" />
        </span>
      </button>
      <h3>{art.title}</h3>
      {art.owner?.username && <p className="gallery-author">por {art.owner.username}</p>}

      <div className="gallery-actions">
        <button
          className={`icon-btn icon-btn--like ${art.likedByMe ? "icon-btn--active" : ""}`}
          onClick={handleLike}
          disabled={likeBusy}
          title={art.likedByMe ? "Quitar me gusta" : "Me gusta"}
        >
          <LikeIcon className="icon-glyph" />
          <span className="icon-btn-count">{art.likesCount}</span>
        </button>

        <button
          className={`icon-btn icon-btn--share ${shareStatus === "copied" ? "icon-btn--active" : ""}`}
          onClick={handleShare}
          title="Compartir enlace"
        >
          <ShareIcon className="icon-glyph" />
        </button>

        <button
          className="icon-btn icon-btn--view"
          onClick={() => setLightboxOpen(true)}
          title="Ver en tamaño completo"
        >
          <ViewIcon className="icon-glyph" />
        </button>
      </div>

      {shareStatus === "copied" && <p className="gallery-hint">Enlace copiado al portapapeles</p>}
      {error && <p className="uploader-error">{error}</p>}

      {isOwner && (
        <div className="gallery-owner-actions">
          <button className="btn-edit" onClick={() => setEditing(true)}>
            Editar
          </button>
          <button className="btn-delete" onClick={() => setConfirmingDelete(true)} disabled={busy}>
            {busy ? "Eliminando..." : "Eliminar"}
          </button>
        </div>
      )}

      {lightboxOpen && (
        <Lightbox imageSrc={imageSrc} title={art.title} onClose={() => setLightboxOpen(false)} />
      )}

      {confirmingDelete && (
        <ConfirmModal
          title="Eliminar obra"
          message={`¿Eliminar "${art.title}"? Esta acción no se puede deshacer.`}
          confirmLabel="Eliminar"
          danger
          onConfirm={handleDelete}
          onCancel={() => setConfirmingDelete(false)}
        />
      )}
    </div>
  );
}

/* *
 * Grilla con todas las obras de la galería.
 *
 * @param {{
 *   arts: object[],
 *   onChanged: (art: object) => void,
 *   onDeleted: (id: string) => void,
 *   onRequireAuth: () => void,
 *   emptyMessage?: string,
 * }} props
 */
function Gallery({ arts, onChanged, onDeleted, onRequireAuth, emptyMessage }) {
  if (arts.length === 0) {
    return (
      <div className="gallery-empty">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.2" aria-hidden="true">
          <rect x="3" y="4" width="18" height="15" rx="1.5" />
          <circle cx="8.5" cy="9.5" r="1.5" />
          <path d="M21 15l-5.5-5.5a1 1 0 0 0-1.4 0L4 19" />
        </svg>
        <p>{emptyMessage || "Todavía no hay obras. ¡Sube la primera!"}</p>
      </div>
    );
  }

  return (
    <div className="gallery" id="gallery">
      {arts.map((art) => (
        <GalleryItem
          key={art._id}
          art={art}
          onChanged={onChanged}
          onDeleted={onDeleted}
          onRequireAuth={onRequireAuth}
        />
      ))}
    </div>
  );
}

export default Gallery;
