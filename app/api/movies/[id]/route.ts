import { supabase } from "@/lib/supabase";
import { movieSchema } from "@/schema/movie";

interface RouteProps {
  params: Promise<{ id: string }>;
}

export const PATCH = async (request: Request, { params }: RouteProps) => {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const result = movieSchema.safeParse(body);
  const { id } = await params;

  if (!result.success) {
    return Response.json(
      { error: result.error.issues[0]?.message ?? "Invalid request payload." },
      { status: 400 },
    );
  }

  const { releaseYear, ...restData } = result.data;
  const updatePayload =
    releaseYear !== undefined ? { ...restData, release_year: releaseYear } : restData;

  const { data, error } = await supabase
    .from("movie")
    .update(updatePayload)
    .eq("id", id)
    .select();

  if (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }

  if (!data || data.length === 0) {
    return Response.json({ error: "No movie with that id." }, { status: 404 });
  }

  return Response.json({ ...data[0], releaseYear: data[0].release_year });
};

export const DELETE = async (_request: Request, { params }: RouteProps) => {
  const { id } = await params;

  const { data, error } = await supabase
    .from("movie")
    .delete()
    .eq("id", id)
    .select();

  if (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }

  if (!data || data.length === 0) {
    return Response.json({ error: "No movie with that id." }, { status: 404 });
  }

  return Response.json({ message: "Deleted." });
};