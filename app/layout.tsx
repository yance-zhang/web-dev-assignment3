import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import "./globals.css";

export const metadata: Metadata = {
  title: "Reel & Reverie — Film Collection",
  description:
    "A thoughtfully collected catalogue of films, their cast, and premiere years.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        <header className="site-header">
          <Link className="brand" href="/" aria-label="Reel and Reverie home">
            <span className="brand-icon">
              R<span>✳</span>
            </span>
            <span>
              REEL <i>&</i> REVERIE
            </span>
          </Link>
          <nav className="site-nav" aria-label="Main navigation">
            <Link className="nav-current" href="/">
              The collection
            </Link>
            <a href="#about">About</a>
            <a href="#contact">Contact</a>
          </nav>
          <a className="header-note" href="#movie-list">
            A LITTLE FILM INSPIRATION <span aria-hidden="true">↗</span>
          </a>
        </header>
        {children}
        <footer className="site-footer" id="about">
          <div className="footer-main">
            <div className="footer-brand-block">
              <Link className="brand footer-brand" href="/">
                REEL <i>&</i> REVERIE
              </Link>
              <p>
                For the love of a good story.
                <br />A small independent film catalogue.
              </p>
            </div>
            <div className="footer-column">
              <p className="footer-label">COMPANY</p>
              <a href="#about">About us</a>
              <a href="#movie-list">Our collection</a>
            </div>
            <div className="footer-column" id="contact">
              <p className="footer-label">SAY HELLO</p>
              <a href="mailto:hello@reelandreverie.com">
                hello@reelandreverie.com
              </a>
              <span>Edmonton, Alberta</span>
            </div>
            <div className="footer-signoff">
              Stay for
              <br />
              <em>the credits.</em> <span aria-hidden="true">✳</span>
            </div>
          </div>
          <div className="footer-bottom">
            <Suspense fallback={<span>© REEL & REVERIE</span>}>
              <CurrentYear />
            </Suspense>
            <span>MADE FOR PEOPLE WHO LOVE FILM</span>
            <a href="#movies">BACK TO TOP ↑</a>
          </div>
        </footer>
      </body>
    </html>
  );
}

async function CurrentYear() {
  await connection();
  return <span>© {new Date().getFullYear()} REEL & REVERIE</span>;
}
