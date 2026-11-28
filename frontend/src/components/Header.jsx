import React, { useState, useEffect } from "react";
import { useAuth } from "../context/AuthContext";
import "./Header.css";

/* *
 * Encabezado del sitio. En pantallas anchas muestra la navegación en línea;
 * en celulares (<= 640px) la navegación se esconde detrás de un botón de
 * hamburguesa que abre un menú desplegable.
 *
 * Incluye el selector "Galería" / "Mis obras" (este último solo con sesión),
 * el nombre del usuario y el botón de cerrar/iniciar sesión.
 *
 * @param {{
 *   onOpenAuth: () => void,
 *   view: "gallery" | "mine",
 *   onChangeView: (view: "gallery" | "mine") => void,
 * }} props
 */
function Header({ onOpenAuth, view, onChangeView }) {
  const { user, isAuthenticated, logout } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);

  const closeMenu = () => setMenuOpen(false);

  // Con el menú abierto: Escape lo cierra.
  useEffect(() => {
    if (!menuOpen) return undefined;
    const handleKeyDown = (e) => {
      if (e.key === "Escape") setMenuOpen(false);
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [menuOpen]);

  // Si la pantalla pasa a ser ancha (por ejemplo, al girar una tablet),
  // se cierra el menú para que no reaparezca abierto al volver a angosta.
  useEffect(() => {
    const mediaQuery = window.matchMedia("(min-width: 641px)");
    const handleChange = (e) => {
      if (e.matches) setMenuOpen(false);
    };
    if (mediaQuery.addEventListener) {
      mediaQuery.addEventListener("change", handleChange);
      return () => mediaQuery.removeEventListener("change", handleChange);
    }
    // Safari antiguo (iOS < 14)
    mediaQuery.addListener(handleChange);
    return () => mediaQuery.removeListener(handleChange);
  }, []);

  const handleChangeView = (nextView) => {
    onChangeView(nextView);
    closeMenu();
  };

  return (
    <header className="header">
      <h1>Artwork Gallery</h1>

      <button
        type="button"
        className={`header-toggle ${menuOpen ? "header-toggle--open" : ""}`}
        onClick={() => setMenuOpen((open) => !open)}
        aria-label={menuOpen ? "Cerrar menú" : "Abrir menú"}
        aria-expanded={menuOpen}
        aria-controls="main-nav"
      >
        <span />
        <span />
        <span />
      </button>

      {/* Fondo invisible: un toque fuera del menú lo cierra (solo existe en móvil). */}
      {menuOpen && <div className="header-backdrop" onClick={closeMenu} aria-hidden="true" />}

      <nav id="main-nav" className={`header-nav ${menuOpen ? "header-nav--open" : ""}`}>
                {isAuthenticated && (
          <>
            <button
              className={`nav-link ${view === "gallery" ? "nav-link--active" : ""}`}
              onClick={() => handleChangeView("gallery")}
            >
              Galería
            </button>

            <button
              className={`nav-link ${view === "mine" ? "nav-link--active" : ""}`}
              onClick={() => handleChangeView("mine")}
            >
              Mis obras
            </button>
          </>
        )}
        {isAuthenticated ? (
          <div className="header-session">
            <span>
              Hola, <strong>{user.username}</strong>
            </span>
            <button
              className="btn-link"
              onClick={() => {
                logout();
                closeMenu();
              }}
            >
              Cerrar sesión
            </button>
          </div>
        ) : (
          <button
            className="btn-link"
            onClick={() => {
              onOpenAuth();
              closeMenu();
            }}
          >
            Iniciar sesión
          </button>
        )}
      </nav>
    </header>
  );
}

export default Header;
