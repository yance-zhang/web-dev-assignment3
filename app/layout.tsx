import type { Metadata } from "next";
import type { ReactNode } from "react";
import Link from "next/link";
import "./globals.css";

export const metadata: Metadata = {
  title: "Movie Collection",
  description: "A list of movies, actors, and release years.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        <header className="site-header">
          <nav className="site-nav" aria-label="Main navigation">
            <Link href="/">Home</Link>
            <Link href="/#movies">Movies</Link>
            <Link href="/#about">About</Link>
            <Link href="/#contact">Contact</Link>
          </nav>
        </header>
        {children}
        <footer className="site-footer" id="about">
          <section>
            <h2>Company</h2>
            <p>Reel &amp; Reverie</p>
          </section>
          <section id="contact">
            <h2>Contact</h2>
            <a href="mailto:hello@reelandreverie.com">
              hello@reelandreverie.com
            </a>
          </section>
        </footer>
      </body>
    </html>
  );
}
