import { Suspense } from "react";
import { supabase } from "@/lib/supabase";
import type { Movie } from "@/data/movie";

export default function Home() {
  return (
    <main className="catalog-main" id="movies">
      <section className="catalog-intro" aria-labelledby="catalog-title">
        <p className="eyebrow">THE SILVER SCREEN, IN ONE PLACE</p>
        <h1 id="catalog-title">
          Stories worth <span>rewatching.</span>
        </h1>
        <p className="intro-copy">
          A thoughtfully collected catalogue of films, the people who brought them to life, and the years they premiered.
        </p>
        <a className="browse-link" href="#movie-list">
          Explore the collection <span aria-hidden="true">↓</span>
        </a>
      </section>

      <Suspense fallback={<MovieCollectionLoading />}>
        <MovieCollection />
      </Suspense>
    </main>
  );
}

async function MovieCollection() {
  const { data, error } = await supabase
    .from("movie")
    .select("id, title, actors, releaseYear")
    .order("releaseYear", { ascending: false });

  const movies = (data ?? []) as Movie[];

  return (
    <section className="movie-section" id="movie-list" aria-labelledby="movie-heading">
      <div className="section-heading">
        <div>
          <p className="eyebrow">THE COLLECTION</p>
          <h2 id="movie-heading">Films on the shelf</h2>
        </div>
        <span className="film-count">{movies.length.toString().padStart(2, "0")} FILMS</span>
      </div>

      {error ? (
        <p className="empty-state" role="status">
          The film collection is temporarily unavailable. Please try again soon.
        </p>
      ) : movies.length === 0 ? (
        <p className="empty-state">No films in the collection yet. Check back soon.</p>
      ) : (
        <div className="movie-grid">
          {movies.map((movie, index) => (
            <article className="movie-card" key={movie.id}>
              <div className={`movie-art movie-art-${index % 6}`} aria-hidden="true">
                <span className="art-index">NO. {(index + 1).toString().padStart(2, "0")}</span>
                <span className="art-mark">{movie.title.slice(0, 1).toUpperCase()}</span>
                <span className="art-caption">A FILM IN THE COLLECTION</span>
              </div>
              <div className="movie-details">
                <div className="movie-title-row">
                  <h3>{movie.title}</h3>
                  <span className="movie-year">{movie.releaseYear}</span>
                </div>
                <p className="cast-label">STARRING</p>
                <p className="movie-actors">
                  {movie.actors?.length ? movie.actors.join(", ") : "Cast details unavailable"}
                </p>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}

function MovieCollectionLoading() {
  return (
    <section className="movie-section" id="movie-list" aria-labelledby="movie-heading">
      <div className="section-heading">
        <div>
          <p className="eyebrow">THE COLLECTION</p>
          <h2 id="movie-heading">Films on the shelf</h2>
        </div>
      </div>
      <p className="empty-state" role="status">Loading the film collection…</p>
    </section>
  );
}
