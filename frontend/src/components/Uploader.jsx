import React, { useState } from "react";
import { createArt } from "../api/api";
import { useAuth } from "../context/AuthContext";
import "./Uploader.css";

/* *
 * Formulario de subida de una obra nueva. Envía un archivo real
 * (multipart/form-data) al backend, no una URL de texto.
 *
 * @param {{ onUpload: (art: object) => void }} props
 */
function Uploader({ onUpload }) {
  const { token } = useAuth();
  const [title, setTitle] = useState("");
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleFileChange = (e) => {
    const selected = e.target.files[0];
    setFile(selected || null);
    setPreview(selected ? URL.createObjectURL(selected) : null);
  };

  const resetForm = () => {
    setTitle("");
    setFile(null);
    setPreview(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!file) {
      setError("Selecciona una imagen para subir");
      return;
    }

    const formData = new FormData();
    formData.append("title", title);
    formData.append("image", file);

    setLoading(true);
    try {
      const newArt = await createArt(formData, token);
      onUpload(newArt);
      resetForm();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <form className="uploader" onSubmit={handleSubmit} id="upload">
      <h2>Subir una obra</h2>

      <input
        className="formt"
        type="text"
        placeholder="Título"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        required
      />

      <label className="file-input">
        {file ? file.name : "Elegir imagen (JPG, PNG, GIF o WEBP, máx. 10MB)"}
        <input type="file" accept="image/jpeg,image/png,image/gif,image/webp" onChange={handleFileChange} />
      </label>

      {preview && <img className="uploader-preview" src={preview} alt="Vista previa" />}

      {error && <p className="uploader-error">{error}</p>}

      <button type="submit" disabled={loading}>
        {loading ? "Subiendo..." : "Subir"}
      </button>
    </form>
  );
}

export default Uploader;
