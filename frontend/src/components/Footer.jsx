import React from "react";
import "./Footer.css";

function Footer() {
  return (
    <footer className="footer">
      <p>Artwork Gallery, {new Date().getFullYear()}.</p>
    </footer>
  );
}

export default Footer;
