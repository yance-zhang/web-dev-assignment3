"use client";

/**
 * Authors: Yanqi Zhang, Geinei Ko, Xiongxian Lei
 * Date: December 3, 2026
 * Description: This client-side Next.js page serves as the main interactive portal for the Internet
 * Movies Rental Company (IMR) movie database management application. For inputs, it accepts movie
 * form fields entered by the user—specifically the movie title, a comma-separated list of actors,
 * and a four-digit release year—along with user actions to create, edit, or delete records. During
 * processing, the component validates all user inputs on the client side to prevent malformed
 * submissions, communicates asynchronously with the Next.js REST API endpoints (/api/movies and
 * /api/movies/[id]), and synchronizes local React state with the Supabase database. For outputs,
 * it renders a responsive, accessible movie directory table alongside interactive forms, real-time
 * validation error messages, loading indicators, and confirmation feedback banners.
 */

import { useEffect, useState, type FormEvent } from "react";
import type { Movie } from "@/data/movie";

// Extend the database Movie interface to include the camelCase releaseYear returned by the API
interface MovieItem extends Movie {
  releaseYear?: number;
}

// Shape of the controlled form inputs for adding or editing a movie
interface MovieFormState {
  title: string;
  actorsText: string;
  releaseYear: string;
}

// Field-level validation error messages
interface FormErrors {
  title?: string;
  actorsText?: string;
  releaseYear?: string;
}

const INITIAL_FORM_STATE: MovieFormState = {
  title: "",
  actorsText: "",
  releaseYear: "",
};

export default function Home() {
  // ============================================================================
  // 1. Component State Management
  // ============================================================================
  const [movies, setMovies] = useState<MovieItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [fetchError, setFetchError] = useState<string | null>(null);

  // Add-movie form state and validation
  const [isAddFormOpen, setIsAddFormOpen] = useState<boolean>(false);
  const [addForm, setAddForm] = useState<MovieFormState>(INITIAL_FORM_STATE);
  const [addErrors, setAddErrors] = useState<FormErrors>({});
  const [isSubmittingAdd, setIsSubmittingAdd] = useState<boolean>(false);

  // Inline edit-movie state and validation
  const [editingMovieId, setEditingMovieId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<MovieFormState>(INITIAL_FORM_STATE);
  const [editErrors, setEditErrors] = useState<FormErrors>({});
  const [isSubmittingEdit, setIsSubmittingEdit] = useState<boolean>(false);

  // Inline delete confirmation and feedback banner state
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  // ============================================================================
  // 2. Initial Data Fetching (GET /api/movies)
  // ============================================================================
  useEffect(() => {
    const controller = new AbortController();

    async function loadMovies() {
      try {
        const response = await fetch("/api/movies", {
          signal: controller.signal,
        });
        if (!response.ok) {
          throw new Error("Failed to load movies from the server.");
        }
        const data = (await response.json()) as MovieItem[];
        setMovies(data);
      } catch (err) {
        if (!controller.signal.aborted) {
          setFetchError(
            err instanceof Error ? err.message : "Unable to load movies."
          );
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    loadMovies();
    return () => controller.abort();
  }, []);

  // Helper to resolve release year regardless of snake_case or camelCase API payload
  const getDisplayYear = (movie: MovieItem): number => {
    return movie.releaseYear ?? movie.release_year;
  };

  // ============================================================================
  // 3. Client-Side Input Validation (Aligned with Zod schema in schema/movie.ts)
  // ============================================================================
  const validateMovieForm = (
    form: MovieFormState
  ): {
    isValid: boolean;
    errors: FormErrors;
    parsedActors: string[];
    parsedYear: number;
  } => {
    const errors: FormErrors = {};
    const trimmedTitle = form.title.trim();

    // Validate Title: required, non-empty, and max 60 characters
    if (!trimmedTitle) {
      errors.title = "Movie title is required.";
    } else if (trimmedTitle.length > 60) {
      errors.title = "Movie title must be 60 characters or fewer.";
    }

    // Validate Actors: split by comma, trim whitespace, and enforce max 100 chars per actor
    const parsedActors = form.actorsText
      .split(",")
      .map((actor) => actor.trim())
      .filter((actor) => actor.length > 0);

    if (parsedActors.length === 0) {
      errors.actorsText =
        "Please enter at least one actor (separate multiple actors with commas).";
    } else if (parsedActors.some((actor) => actor.length > 100)) {
      errors.actorsText = "Each actor name must be 100 characters or fewer.";
    }

    // Validate Release Year: must be a valid 4-digit integer between 1800 and 2100
    const trimmedYear = form.releaseYear.trim();
    const parsedYear = Number(trimmedYear);

    if (!trimmedYear) {
      errors.releaseYear = "Release year is required.";
    } else if (!/^\d{4}$/.test(trimmedYear) || Number.isNaN(parsedYear)) {
      errors.releaseYear = "Release year must be a valid 4-digit number.";
    } else if (parsedYear < 1800 || parsedYear > 2100) {
      errors.releaseYear = "Release year must be between 1800 and 2100.";
    }

    return {
      isValid: Object.keys(errors).length === 0,
      errors,
      parsedActors,
      parsedYear,
    };
  };

  // ============================================================================
  // 4. Create Movie Handler (POST /api/movies)
  // ============================================================================
  const handleAddSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFeedback(null);

    const { isValid, errors, parsedActors, parsedYear } =
      validateMovieForm(addForm);

    if (!isValid) {
      setAddErrors(errors);
      return;
    }

    setAddErrors({});
    setIsSubmittingAdd(true);

    try {
      const response = await fetch("/api/movies", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: addForm.title.trim(),
          actors: parsedActors,
          releaseYear: parsedYear,
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Failed to add movie.");
      }

      // Append newly created movie to state and reset form
      setMovies((prev) => [...prev, result as MovieItem]);
      setAddForm(INITIAL_FORM_STATE);
      setIsAddFormOpen(false);
      setFeedback({
        type: "success",
        message: `"${result.title}" has been added to the movie collection.`,
      });
    } catch (err) {
      setFeedback({
        type: "error",
        message:
          err instanceof Error
            ? err.message
            : "An unexpected error occurred while adding the movie.",
      });
    } finally {
      setIsSubmittingAdd(false);
    }
  };

  // ============================================================================
  // 5. Edit Movie Handlers (PATCH /api/movies/[id])
  // ============================================================================
  const startEditing = (movie: MovieItem) => {
    setFeedback(null);
    setConfirmDeleteId(null);
    setEditErrors({});
    setEditingMovieId(movie.id);
    setEditForm({
      title: movie.title,
      actorsText: movie.actors.join(", "),
      releaseYear: String(getDisplayYear(movie)),
    });
  };

  const cancelEditing = () => {
    setEditingMovieId(null);
    setEditErrors({});
  };

  const handleEditSubmit = async (movieId: string) => {
    setFeedback(null);

    const { isValid, errors, parsedActors, parsedYear } =
      validateMovieForm(editForm);

    if (!isValid) {
      setEditErrors(errors);
      return;
    }

    setEditErrors({});
    setIsSubmittingEdit(true);

    try {
      const response = await fetch(`/api/movies/${movieId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: editForm.title.trim(),
          actors: parsedActors,
          releaseYear: parsedYear,
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Failed to update movie.");
      }

      // Update modified movie in local state
      setMovies((prev) =>
        prev.map((m) => (m.id === movieId ? (result as MovieItem) : m))
      );
      setEditingMovieId(null);
      setFeedback({
        type: "success",
        message: `"${result.title}" has been updated successfully.`,
      });
    } catch (err) {
      setFeedback({
        type: "error",
        message:
          err instanceof Error
            ? err.message
            : "An unexpected error occurred while updating the movie.",
      });
    } finally {
      setIsSubmittingEdit(false);
    }
  };

  // ============================================================================
  // 6. Delete Movie Handler (DELETE /api/movies/[id])
  // ============================================================================
  const handleDeleteMovie = async (movie: MovieItem) => {
    setFeedback(null);
    setDeletingId(movie.id);

    try {
      const response = await fetch(`/api/movies/${movie.id}`, {
        method: "DELETE",
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Failed to delete movie.");
      }

      setMovies((prev) => prev.filter((m) => m.id !== movie.id));
      setConfirmDeleteId(null);
      setFeedback({
        type: "success",
        message: `"${movie.title}" has been removed from the database.`,
      });
    } catch (err) {
      setFeedback({
        type: "error",
        message:
          err instanceof Error
            ? err.message
            : "An unexpected error occurred while deleting the movie.",
      });
    } finally {
      setDeletingId(null);
    }
  };

  // ============================================================================
  // 7. Page UI Rendering
  // ============================================================================
  return (
    <main id="movies">
      {/* Header Toolbar */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-neutral-900">Movie List</h1>
          <p className="mt-1 text-sm text-neutral-600">
            Manage the Internet Movies Rental Company (IMR) catalog.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setFeedback(null);
            setAddErrors({});
            setIsAddFormOpen((prev) => !prev);
          }}
          className="cursor-pointer rounded bg-neutral-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-neutral-700"
        >
          {isAddFormOpen ? "Close Form" : "+ Add Movie"}
        </button>
      </div>

      {/* Status & Feedback Banner */}
      {feedback && (
        <div
          role="status"
          className={`mb-6 flex items-center justify-between rounded border px-4 py-3 text-sm ${
            feedback.type === "success"
              ? "border-emerald-300 bg-emerald-50 text-emerald-900"
              : "border-red-300 bg-red-50 text-red-900"
          }`}
        >
          <span>{feedback.message}</span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            aria-label="Dismiss message"
            className="ml-4 cursor-pointer font-semibold underline"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Collapsible Add Movie Form */}
      {isAddFormOpen && (
        <section
          aria-label="Add new movie"
          className="mb-8 rounded border border-neutral-300 bg-neutral-50 p-5"
        >
          <h2 className="mb-4 text-lg font-semibold text-neutral-900">
            Add a New Movie
          </h2>
          <form onSubmit={handleAddSubmit} noValidate className="space-y-4">
            <div>
              <label
                htmlFor="add-title"
                className="mb-1 block text-sm font-medium text-neutral-800"
              >
                Title <span className="text-red-600">*</span>
              </label>
              <input
                id="add-title"
                type="text"
                placeholder="e.g., Inception"
                value={addForm.title}
                onChange={(e) =>
                  setAddForm((prev) => ({ ...prev, title: e.target.value }))
                }
                className="w-full rounded border border-neutral-300 bg-white px-3 py-2 text-sm focus:border-neutral-800 focus:outline-none"
              />
              {addErrors.title && (
                <p className="mt-1 text-xs text-red-600">{addErrors.title}</p>
              )}
            </div>

            <div>
              <label
                htmlFor="add-actors"
                className="mb-1 block text-sm font-medium text-neutral-800"
              >
                Actors (comma-separated) <span className="text-red-600">*</span>
              </label>
              <input
                id="add-actors"
                type="text"
                placeholder="e.g., Leonardo DiCaprio, Joseph Gordon-Levitt"
                value={addForm.actorsText}
                onChange={(e) =>
                  setAddForm((prev) => ({
                    ...prev,
                    actorsText: e.target.value,
                  }))
                }
                className="w-full rounded border border-neutral-300 bg-white px-3 py-2 text-sm focus:border-neutral-800 focus:outline-none"
              />
              {addErrors.actorsText && (
                <p className="mt-1 text-xs text-red-600">
                  {addErrors.actorsText}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="add-year"
                className="mb-1 block text-sm font-medium text-neutral-800"
              >
                Release Year <span className="text-red-600">*</span>
              </label>
              <input
                id="add-year"
                type="text"
                inputMode="numeric"
                placeholder="e.g., 2010"
                value={addForm.releaseYear}
                onChange={(e) =>
                  setAddForm((prev) => ({
                    ...prev,
                    releaseYear: e.target.value,
                  }))
                }
                className="w-full max-w-xs rounded border border-neutral-300 bg-white px-3 py-2 text-sm focus:border-neutral-800 focus:outline-none"
              />
              {addErrors.releaseYear && (
                <p className="mt-1 text-xs text-red-600">
                  {addErrors.releaseYear}
                </p>
              )}
            </div>

            <div className="flex items-center gap-3 pt-1">
              <button
                type="submit"
                disabled={isSubmittingAdd}
                className="cursor-pointer rounded bg-neutral-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-neutral-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isSubmittingAdd ? "Saving..." : "Save Movie"}
              </button>
              <button
                type="button"
                disabled={isSubmittingAdd}
                onClick={() => {
                  setIsAddFormOpen(false);
                  setAddErrors({});
                }}
                className="cursor-pointer rounded border border-neutral-300 bg-white px-4 py-2 text-sm font-medium text-neutral-700 transition hover:bg-neutral-100"
              >
                Cancel
              </button>
            </div>
          </form>
        </section>
      )}

      {/* Movies Data Table */}
      {loading ? (
        <p role="status" className="text-sm text-neutral-600">
          Loading movies...
        </p>
      ) : fetchError ? (
        <div
          role="status"
          className="rounded border border-red-300 bg-red-50 p-4 text-sm text-red-800"
        >
          {fetchError}
        </div>
      ) : movies.length === 0 ? (
        <p className="rounded border border-neutral-200 bg-neutral-50 p-6 text-center text-sm text-neutral-600">
          No movies found. Click &ldquo;+ Add Movie&rdquo; above to create the
          first entry.
        </p>
      ) : (
        <div className="overflow-x-auto">
          <table>
            <thead>
              <tr className="bg-neutral-100">
                <th scope="col">Title</th>
                <th scope="col">Actors</th>
                <th scope="col">Release year</th>
                <th scope="col" className="w-48">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody>
              {movies.map((movie) => {
                const isEditing = editingMovieId === movie.id;
                const isConfirmingDelete = confirmDeleteId === movie.id;
                const isDeleting = deletingId === movie.id;

                return (
                  <tr key={movie.id} className="align-top">
                    {/* Title Column */}
                    <td>
                      {isEditing ? (
                        <div>
                          <input
                            type="text"
                            aria-label="Edit movie title"
                            value={editForm.title}
                            onChange={(e) =>
                              setEditForm((prev) => ({
                                ...prev,
                                title: e.target.value,
                              }))
                            }
                            className="w-full rounded border border-neutral-400 px-2 py-1 text-sm"
                          />
                          {editErrors.title && (
                            <p className="mt-1 text-xs text-red-600">
                              {editErrors.title}
                            </p>
                          )}
                        </div>
                      ) : (
                        <span className="font-medium">{movie.title}</span>
                      )}
                    </td>

                    {/* Actors Column */}
                    <td>
                      {isEditing ? (
                        <div>
                          <input
                            type="text"
                            aria-label="Edit actors"
                            value={editForm.actorsText}
                            onChange={(e) =>
                              setEditForm((prev) => ({
                                ...prev,
                                actorsText: e.target.value,
                              }))
                            }
                            className="w-full rounded border border-neutral-400 px-2 py-1 text-sm"
                          />
                          {editErrors.actorsText && (
                            <p className="mt-1 text-xs text-red-600">
                              {editErrors.actorsText}
                            </p>
                          )}
                        </div>
                      ) : (
                        movie.actors.join(", ")
                      )}
                    </td>

                    {/* Release Year Column */}
                    <td>
                      {isEditing ? (
                        <div>
                          <input
                            type="text"
                            inputMode="numeric"
                            aria-label="Edit release year"
                            value={editForm.releaseYear}
                            onChange={(e) =>
                              setEditForm((prev) => ({
                                ...prev,
                                releaseYear: e.target.value,
                              }))
                            }
                            className="w-24 rounded border border-neutral-400 px-2 py-1 text-sm"
                          />
                          {editErrors.releaseYear && (
                            <p className="mt-1 text-xs text-red-600">
                              {editErrors.releaseYear}
                            </p>
                          )}
                        </div>
                      ) : (
                        getDisplayYear(movie)
                      )}
                    </td>

                    {/* Actions Column (Edit & Delete) */}
                    <td>
                      {isEditing ? (
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            disabled={isSubmittingEdit}
                            onClick={() => handleEditSubmit(movie.id)}
                            className="cursor-pointer rounded bg-neutral-900 px-2.5 py-1 text-xs font-medium text-white hover:bg-neutral-700 disabled:opacity-50"
                          >
                            {isSubmittingEdit ? "Saving..." : "Save"}
                          </button>
                          <button
                            type="button"
                            disabled={isSubmittingEdit}
                            onClick={cancelEditing}
                            className="cursor-pointer rounded border border-neutral-300 px-2.5 py-1 text-xs font-medium text-neutral-700 hover:bg-neutral-100"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : isConfirmingDelete ? (
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            disabled={isDeleting}
                            onClick={() => handleDeleteMovie(movie)}
                            className="cursor-pointer rounded bg-red-600 px-2.5 py-1 text-xs font-medium text-white hover:bg-red-700 disabled:opacity-50"
                          >
                            {isDeleting ? "Deleting..." : "Confirm"}
                          </button>
                          <button
                            type="button"
                            disabled={isDeleting}
                            onClick={() => setConfirmDeleteId(null)}
                            className="cursor-pointer rounded border border-neutral-300 px-2.5 py-1 text-xs font-medium text-neutral-700 hover:bg-neutral-100"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={() => startEditing(movie)}
                            className="cursor-pointer rounded border border-neutral-300 bg-white px-2.5 py-1 text-xs font-medium text-neutral-800 hover:bg-neutral-100"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setFeedback(null);
                              setConfirmDeleteId(movie.id);
                            }}
                            className="cursor-pointer rounded border border-red-200 bg-red-50 px-2.5 py-1 text-xs font-medium text-red-700 hover:bg-red-100"
                          >
                            Delete
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </main>
  );
}