"use client";
import Link from "next/link";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { saveScore } from "@/app/actions/scores";
import { AsteroidesScreen } from "@/components/asteroides-screen";
import { useSession } from "@/components/session-provider";
import type { AsteroidsGame, AsteroidsSnapshot } from "@/lib/asteroides/engine";
import type { Game } from "@/lib/games";
import { normalizeName, type SaveScoreResult } from "@/lib/scores";
export function GamePlayer({ game }: { game: Game }) {
  // La ruta se oculta sin desmontarse al salir: cambiar la clave descarta la partida.
  const [run, setRun] = useState(0);
  useLayoutEffect(() => () => setRun((r) => r + 1), []);
  return <Match key={run} game={game} />;
}
type SaveState = "idle" | "saving" | "saved" | "invalid" | "save-failed";

const SAVE_ERRORS: Partial<Record<SaveState, string>> = {
  invalid: "Revisa el nombre: de 1 a 10 caracteres.",
  "save-failed": "No se pudo guardar la puntuación. Vuelve a intentarlo.",
};

const NEW_MATCH: AsteroidsSnapshot = {
  score: 0,
  lives: 3,
  level: 1,
  tripleShot: 0,
  over: false,
};
function Match({ game }: { game: Game }) {
  const { user } = useSession();
  // Asteroides se juega de verdad: su marcador lo dicta el motor. El resto se simula.
  const real = game.id === "asteroides";
  const gameRef = useRef<AsteroidsGame>(null);
  const [snapshot, setSnapshot] = useState(NEW_MATCH);
  const [simScore, setSimScore] = useState(0);
  const [paused, setPaused] = useState(false);
  const [ended, setEnded] = useState(false); // botón FIN
  const [saveState, setSaveState] = useState<SaveState>("idle");
  const matchRef = useRef(0); // descarta la respuesta de una partida ya reiniciada
  const [editedName, setEditedName] = useState<string | null>(null);
  const score = real ? snapshot.score : simScore;
  const lives = real ? snapshot.lives : 3;
  const level = real ? snapshot.level : 1 + Math.floor(simScore / 2500);
  const over = ended || snapshot.over;
  // Las iniciales escritas mandan; si no, el usuario de la sesión actual.
  const name = editedName ?? user?.name ?? "INVITADO";
  const togglePause = useCallback(() => setPaused((p) => !p), []);
  const pause = useCallback(() => setPaused(true), []);
  useEffect(() => {
    if (real || over || paused) return;
    const t = setInterval(
      () => setSimScore((s) => s + Math.floor(10 + Math.random() * 90)),
      220,
    );
    return () => clearInterval(t);
  }, [real, over, paused]);
  const save = async () => {
    // Los juegos simulados no guardan nada.
    if (!real) return setSaveState("saved");
    const match = matchRef.current;
    setSaveState("saving");
    let result: SaveScoreResult;
    try {
      result = await saveScore(game.id, name, score);
    } catch {
      result = { ok: false, reason: "save-failed" };
    }
    if (match !== matchRef.current) return;
    setSaveState(result.ok ? "saved" : result.reason);
  };

  const restart = () => {
    matchRef.current++;
    setSimScore(0);
    setSnapshot(NEW_MATCH);
    gameRef.current?.restart();
    setPaused(false);
    setEnded(false);
    setSaveState("idle");
  };
  return (
    <div className="av-player fade-in">
      <div className="player-hud">
        <div style={{ display: "flex", gap: 24, flexWrap: "wrap" }}>
          <div className="hud-stat">
            <div className="l">Jugador</div>
            <div className="v" style={{ color: "var(--ink)" }}>
              {name}
            </div>
          </div>
          <div className="hud-stat">
            <div className="l">Puntuación</div>
            <div className="v">{score.toLocaleString("es-ES")}</div>
          </div>
          <div className="hud-stat lives">
            <div className="l">Vidas</div>
            <div className="v">{"♥ ".repeat(lives).trim() || "—"}</div>
          </div>
          <div className="hud-stat level">
            <div className="l">Nivel</div>
            <div className="v">{String(level).padStart(2, "0")}</div>
          </div>
          {snapshot.tripleShot > 0 && (
            <div className="hud-stat triple">
              <div className="l">3X</div>
              <div className="v">{snapshot.tripleShot.toFixed(1)}s</div>
            </div>
          )}
        </div>
        <div className="hud-actions">
          <button className="btn yellow" onClick={() => setPaused((p) => !p)}>
            {paused ? "REANUDAR" : "PAUSA"}
          </button>
          <button className="btn magenta" onClick={() => setEnded(true)}>
            FIN
          </button>
          <Link href={`/games/${game.id}`} className="btn ghost">
            SALIR
          </Link>
        </div>
      </div>
      <div className={real ? "crt fit-height" : "crt"}>
        <div className="crt-screen">
          {game.id === "asteroides" ? (
            <AsteroidesScreen
              gameRef={gameRef}
              paused={paused || ended}
              onChange={setSnapshot}
              onPauseToggle={togglePause}
              onFocusLost={pause}
            />
          ) : (
            <div className="game-arena">
              <div className="grid-floor"></div>
              <div className="enemy e1"></div>
              <div className="enemy e2"></div>
              <div className="enemy e3"></div>
              <div className="player-ship"></div>
            </div>
          )}
          {paused && !(real && over) && (
            <div
              className="crt-content"
              style={{ background: "rgba(0,0,0,0.6)", zIndex: 5 }}
            >
              <div>
                <div className="pixel neon-yellow" style={{ fontSize: 22 }}>
                  EN PAUSA
                </div>
                <div
                  className="mono"
                  style={{
                    fontSize: 11,
                    color: "var(--ink-dim)",
                    marginTop: 10,
                    letterSpacing: "0.16em",
                  }}
                >
                  PULSA REANUDAR PARA CONTINUAR
                </div>
              </div>
            </div>
          )}
        </div>
        <div className="crt-bottom">
          <span className="led">SEÑAL OK</span>
          <span>{game.title} · CRT-83 · 60 HZ</span>
          <span>CARGA · 1MB</span>
        </div>
      </div>
      {/* Solo se ve en pantallas táctiles (ver globals.css). */}
      {real && (
        <p className="keyboard-notice">
          Asteroides se juega con teclado. Conecta uno o entra desde un
          ordenador.
        </p>
      )}
      {over && (
        <div className="modal-bd">
          <div className="modal">
            <h2>FIN DEL JUEGO</h2>
            <div className="final-label">PUNTUACIÓN FINAL</div>
            <div className="final">{score.toLocaleString("es-ES")}</div>
            {saveState === "saved" ? (
              <div className="toast-saved" role="status">▸ PUNTUACIÓN GUARDADA_</div>
            ) : (
              <>
                <div className="input-row">
                  <input
                    value={name}
                    onChange={(e) =>
                      setEditedName(e.target.value.toUpperCase().slice(0, 10))
                    }
                    disabled={saveState === "saving"}
                    placeholder="TUS INICIALES"
                    aria-label="Tus iniciales"
                  />
                  <button
                    className="btn yellow"
                    onClick={save}
                    disabled={
                      saveState === "saving" ||
                      (real && (score === 0 || !normalizeName(name)))
                    }
                  >
                    {saveState === "saving" ? "GUARDANDO…" : "GUARDAR PUNTUACIÓN"}
                  </button>
                </div>
                {SAVE_ERRORS[saveState] && (
                  <p className="save-error" role="alert">
                    {SAVE_ERRORS[saveState]}
                  </p>
                )}
              </>
            )}
            <div className="actions">
              <button className="btn" onClick={restart}>
                JUGAR DE NUEVO
              </button>
              <Link href="/games" className="btn magenta">
                VOLVER AL VAULT
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
