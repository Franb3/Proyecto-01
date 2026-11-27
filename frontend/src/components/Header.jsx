import React from "react";
import { useAuth } from "../context/AuthContext";
import "./Header.css";

/* *
 * Encabezado del sitio. Muestra el nombre del usuario logueado y un
 * botón para cerrar sesión, o un botón para abrir el panel de
 * login/registro si nadie ha iniciado sesión. También tiene el
 * selector "Galería" / "Mis obras" (este último solo si hay sesión).
 *
 * @param {{
 *   onOpenAuth: () => void,
 *   view: "gallery" | "mine",
 *   onChangeView: (view: "gallery" | "mine") => void,
 * }} props
 */
function Header({ onOpenAuth, view, onChangeView }) {
  const { user, isAuthenticated, logout } = useAuth();

  return (
    <header className="header">
      <h1>Artwork Gallery</h1>
      <nav className="header-nav">
        <button
          className={`nav-link ${view === "gallery" ? "nav-link--active" : ""}`}
          onClick={() => onChangeView("gallery")}
        >
          Galería
        </button>

        {isAuthenticated && (
          <button
            className={`nav-link ${view === "mine" ? "nav-link--active" : ""}`}
            onClick={() => onChangeView("mine")}
          >
            Mis obras
          </button>
        )}

        {isAuthenticated ? (
          <div className="header-session">
            <span>
              Hola, <strong>{user.username}</strong>
            </span>
            <button className="btn-link" onClick={logout}>
              Cerrar sesión
            </button>
          </div>
        ) : (
          <button className="btn-link" onClick={onOpenAuth}>
            Iniciar sesión
          </button>
        )}
      </nav>
    </header>
  );
}

export default Header;
