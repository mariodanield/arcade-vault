"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, useState } from "react";
import { useSession } from "@/components/session-provider";

// En las rutas con [id] la URL no se conoce al prerenderizar: la barra sale sin
// enlace activo y lo marca cuando llega la petición.
export function Nav() {
  return (
    <Suspense fallback={<NavBar pathname="" />}>
      <CurrentNav />
    </Suspense>
  );
}

function CurrentNav() {
  return <NavBar pathname={usePathname()} />;
}

function NavBar({ pathname }: { pathname: string }) {
  const { user, signOut } = useSession();
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);

  // El detalle y el reproductor cuentan como parte de la biblioteca.
  const inLibrary = pathname.startsWith("/games");
  const homeClass = pathname === "/" ? "active" : "";
  const libraryClass = inLibrary ? "active" : "";
  const hallClass = pathname === "/hall-of-fame" ? "active" : "";
  const aboutClass = pathname === "/about" ? "active" : "";
  const authClass = pathname === "/login" ? "active" : "";

  return (
    <>
      <nav className="av-nav">
        <Link href="/" className="logo" onClick={close}>
          <div className="logo-mark"></div>
          <div className="logo-text neon-cyan">
            ARCADE <span className="neon-magenta">VAULT</span>
          </div>
        </Link>
        <div className="links">
          <Link href="/" className={homeClass} onClick={close}>Inicio</Link>
          <Link href="/games" className={libraryClass} onClick={close}>Biblioteca</Link>
          <Link href="/hall-of-fame" className={hallClass} onClick={close}>Salón de la Fama</Link>
          <Link href="/about" className={aboutClass} onClick={close}>Acerca de</Link>
        </div>
        <div className="spacer"></div>
        <div className="coin-counter">
          <span className="coin"></span>
          <span>CRÉDITOS · 03</span>
        </div>
        {user ? (
          <button className="btn ghost auth-btn" onClick={signOut}>{user.name} ▾</button>
        ) : (
          <Link href="/login" className="btn auth-btn" onClick={close}>Iniciar Sesión</Link>
        )}
        <button className="btn ghost hamburger" onClick={() => setOpen(true)} aria-label="Menú">≡</button>
      </nav>

      <div className={"av-mobile-backdrop" + (open ? " open" : "")} onClick={close}></div>
      <aside className={"av-mobile-panel" + (open ? " open" : "")}>
        <div className="pixel neon-cyan" style={{ fontSize: 11, marginBottom: 16 }}>MENÚ</div>
        <Link href="/" className={homeClass} onClick={close}>Inicio</Link>
        <Link href="/games" className={libraryClass} onClick={close}>Biblioteca</Link>
        <Link href="/hall-of-fame" className={hallClass} onClick={close}>Salón de la Fama</Link>
        <Link href="/about" className={aboutClass} onClick={close}>Acerca de</Link>
        <Link href="/login" className={authClass} onClick={close}>{user ? "Cuenta" : "Iniciar Sesión"}</Link>
        <div style={{ flex: 1 }}></div>
        <div className="pixel" style={{ fontSize: 9, color: "var(--ink-faint)", letterSpacing: "0.16em" }}>CRÉDITOS · 03</div>
      </aside>
    </>
  );
}
