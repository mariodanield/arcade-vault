"use client";

import { useEffect } from "react";

// No pinta nada: añade la clase "in" a los elementos ".reveal" al entrar en pantalla.
// Nunca la quita, así que lo ya revelado sigue visible si la ruta se oculta y se vuelve a mostrar.
export function RevealObserver() {
  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add("in");
            io.unobserve(e.target);
          }
        });
      },
      { threshold: 0.12 },
    );
    document.querySelectorAll(".reveal:not(.in)").forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);

  return null;
}
