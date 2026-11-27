import React, { useState, useEffect, useRef } from "react";
import "./SearchBar.css";

/* *
 * Input de búsqueda (con debounce) + selector de orden.
 *
 * El debounce evita mandar una petición al backend en cada tecla:
 * espera 400ms de silencio antes de avisarle a App.jsx que el texto
 * cambió. El input se maneja con estado local para que se sienta
 * instantáneo al escribir, aunque la búsqueda real se dispare después.
 *
 * @param {{
 *   search: string,
 *   onSearchChange: (value: string) => void,
 *   sort: "recent" | "likes",
 *   onSortChange: (value: string) => void,
 * }} props
 */
function SearchBar({ search, onSearchChange, sort, onSortChange }) {
  const [localSearch, setLocalSearch] = useState(search);
  const debounceRef = useRef(null);

  useEffect(() => {
    clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => onSearchChange(localSearch), 400);
    return () => clearTimeout(debounceRef.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [localSearch]);

  return (
    <div className="search-bar">
      <input
        type="search"
        placeholder="Buscar por título..."
        value={localSearch}
        onChange={(e) => setLocalSearch(e.target.value)}
        aria-label="Buscar obras por título"
      />
      <select value={sort} onChange={(e) => onSortChange(e.target.value)} aria-label="Ordenar obras">
        <option value="recent">Más recientes</option>
        <option value="likes">Más gustadas</option>
      </select>
    </div>
  );
}

export default SearchBar;
