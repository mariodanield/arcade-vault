"use client";
import { useEffect, useRef, type RefObject } from "react";
import {
  createAsteroids,
  type AsteroidsGame,
  type AsteroidsSnapshot,
} from "@/lib/asteroides/engine";
interface Props {
  gameRef: RefObject<AsteroidsGame | null>;
  paused: boolean;
  // Las tres deben ser estables: recrear las dos primeras reinicia la partida.
  onChange: (snapshot: AsteroidsSnapshot) => void;
  onPauseToggle: () => void; // tecla P o Escape
  onFocusLost: () => void;
}
export function AsteroidesScreen({
  gameRef,
  paused,
  onChange,
  onPauseToggle,
  onFocusLost,
}: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  // La limpieza también corre al ocultar la ruta: no queda ni bucle ni listeners.
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const game = createAsteroids(canvas, { onChange, onPauseToggle });
    gameRef.current = game;
    return () => {
      game.destroy();
      gameRef.current = null;
    };
  }, [gameRef, onChange, onPauseToggle]);
  // Pausa al ocultar la pestaña o perder el foco. Volver no reanuda.
  useEffect(() => {
    const onVisibility = () => {
      if (document.hidden) onFocusLost();
    };
    window.addEventListener("blur", onFocusLost);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      window.removeEventListener("blur", onFocusLost);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [onFocusLost]);
  useEffect(() => {
    gameRef.current?.setPaused(paused);
  }, [gameRef, paused]);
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
