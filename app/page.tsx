"use client";

import { useEffect, useState } from "react";
import type { Movie } from "@/data/movie";

export default function Home() {
  const [movies, setMovies] = useState<Movie[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    const controller = new AbortController();

    async function loadMovies() {
      try {
        const response = await fetch("/api/movies", {
          signal: controller.signal,
        });
        if (!response.ok) throw new Error("Movie request failed");
        setMovies((await response.json()) as Movie[]);
      } catch {
        if (!controller.signal.aborted) setError(true);
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }

    loadMovies();
    return () => controller.abort();
  }, []);

  return (
    <main id="movies">
      <h1>Movie List</h1>
      {loading ? (
        <p role="status">Loading movies...</p>
      ) : error ? (
        <p role="status">Unable to load movies.</p>
      ) : movies.length === 0 ? (
        <p>No movies found.</p>
      ) : (
        <table>
          <thead>
            <tr>
              <th scope="col">Title</th>
              <th scope="col">Actors</th>
              <th scope="col">Release year</th>
            </tr>
          </thead>
          <tbody>
            {movies.map((movie) => (
              <tr key={movie.id}>
                <td>{movie.title}</td>
                <td>{movie.actors.join(", ")}</td>
                <td>{movie.releaseYear}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </main>
  );
}
