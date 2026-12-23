"use client";
import { useEffect, useRef } from "react";
import { createAsteroids } from "@/lib/asteroides/engine";
export function AsteroidesScreen() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  // La limpieza también corre al ocultar la ruta: no queda ni bucle ni listeners.
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const game = createAsteroids(canvas, {
      onChange: () => {},
      onPauseToggle: () => {},
    });
    return () => game.destroy();
  }, []);
  return (
    <canvas
      ref={canvasRef}
      className="game-canvas"
      width={800}
      height={600}
      aria-label="Partida de Asteroides. Flechas para girar y propulsar, espacio para disparar."
    />
  );
}
