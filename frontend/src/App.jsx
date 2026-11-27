import React, { useState, useEffect, useCallback } from "react";
import Gallery from "./components/Gallery";
import Uploader from "./components/Uploader";
import Header from "./components/Header";
import Footer from "./components/Footer";
import UserAuth from "./components/UserAuth";
import SearchBar from "./components/SearchBar";
import SkeletonGrid from "./components/SkeletonCard";
import { useAuth } from "./context/AuthContext";
import { getArts } from "./api/api";
import "./styles/index.css";

const PAGE_SIZE = 12;

function App() {
  const { isAuthenticated, token, user } = useAuth();
  const [arts, setArts] = useState([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [showAuth, setShowAuth] = useState(false);
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState("recent");
  const [view, setView] = useState("gallery"); // "gallery" | "mine"

  const isMineView = view === "mine" && isAuthenticated;

  /* *
   * Trae una página de obras del backend y la mete en el estado.
   * append=false reemplaza la lista (primera carga o cambió el filtro),
   * append=true la agrega al final (botón "Cargar más").
   */
  const fetchPage = useCallback(
    async (pageToLoad, { append }) => {
      const params = { page: pageToLoad, limit: PAGE_SIZE, search, sort };
      if (isMineView && user) params.owner = user.id;

      const data = await getArts(params, token);
      setArts((prev) => (append ? [...prev, ...data.items] : data.items));
      setPage(data.page);
      setTotalPages(data.totalPages);
    },
    [search, sort, isMineView, user, token]
  );

  // Primera carga y cada vez que cambia un filtro (búsqueda, orden,
  // vista "Mis obras" o el login): se vuelve a la página 1.
  useEffect(() => {
    setLoading(true);
    setLoadError("");
    fetchPage(1, { append: false })
      .catch((err) => setLoadError(err.message))
      .finally(() => setLoading(false));
  }, [fetchPage]);

  const handleLoadMore = async () => {
    setLoadingMore(true);
    setLoadError("");
    try {
      await fetchPage(page + 1, { append: true });
    } catch (err) {
      setLoadError(err.message);
    } finally {
      setLoadingMore(false);
    }
  };

  /* * Después de subir una obra, se recarga la primera página para que la lista quede consistente con el filtro/orden activo. */
  const handleUpload = () => {
    setLoading(true);
    fetchPage(1, { append: false })
      .catch((err) => setLoadError(err.message))
      .finally(() => setLoading(false));
  };

  /* * Reemplaza una obra editada en la lista, en su mismo lugar. */
  const handleChanged = (updatedArt) =>
    setArts((prev) => prev.map((art) => (art._id === updatedArt._id ? updatedArt : art)));

  /* * Quita una obra eliminada de la lista. */
  const handleDeleted = (id) => setArts((prev) => prev.filter((art) => art._id !== id));

  return (
    <div className="app">
      <Header
        onOpenAuth={() => setShowAuth(true)}
        view={view}
        onChangeView={setView}
      />

      <main>
        {isAuthenticated ? (
          <Uploader onUpload={handleUpload} />
        ) : (
          <p className="cta-login">
            <button className="btn-link" onClick={() => setShowAuth(true)}>
              Inicia sesión
            </button>{" "}
            para subir tus propias obras.
          </p>
        )}

        <SearchBar search={search} onSearchChange={setSearch} sort={sort} onSortChange={setSort} />

        {loading && <SkeletonGrid count={PAGE_SIZE} />}
        {loadError && <p className="gallery-status gallery-status--error">{loadError}</p>}
        {!loading && !loadError && (
          <>
            <Gallery
              arts={arts}
              onChanged={handleChanged}
              onDeleted={handleDeleted}
              onRequireAuth={() => setShowAuth(true)}
              emptyMessage={
                isMineView
                  ? "Todavía no subiste ninguna obra."
                  : search
                  ? `No hay obras que coincidan con "${search}".`
                  : "Todavía no hay obras. ¡Sube la primera!"
              }
            />

            {page < totalPages && (
              <div className="load-more">
                <button className="btn-load-more" onClick={handleLoadMore} disabled={loadingMore}>
                  {loadingMore ? "Cargando..." : "Cargar más obras"}
                </button>
              </div>
            )}
          </>
        )}
      </main>

      <Footer />

      {showAuth && <UserAuth onClose={() => setShowAuth(false)} />}
    </div>
  );
}

export default App;
