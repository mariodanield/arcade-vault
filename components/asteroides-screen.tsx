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
  onChange: (snapshot: AsteroidsSnapshot) => void; // debe ser estable: recrearlo reinicia la partida
}
export function AsteroidesScreen({ gameRef, paused, onChange }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  // La limpieza también corre al ocultar la ruta: no queda ni bucle ni listeners.
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const game = createAsteroids(canvas, { onChange, onPauseToggle: () => {} });
    gameRef.current = game;
    return () => {
      game.destroy();
      gameRef.current = null;
    };
  }, [gameRef, onChange]);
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
