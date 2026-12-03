import { supabase } from "@/lib/supabase";
import { movieSchema } from "@/schema/movie";

interface RouteProps {
  params: Promise<{ id: string }>;
}

export const PATCH = async (request: Request, { params }: RouteProps) => {
  const body = await request.json();
  const result = movieSchema.safeParse(body);
  const { id } = await params;

  if (!result.success) {
    return Response.json(
      { error: result.error.issues[0].message },
      { status: 400 },
    );
  }

  const { data, error } = await supabase
    .from("movie")
    .update({ ...result.data, release_year: result.data.releaseYear })
    .eq("id", id)
    .select();

  if (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }

  if (data.length === 0) {
    return Response.json({ error: "No movie with that id." }, { status: 404 });
  }

  return Response.json({ ...data[0], releaseYear: data[0].release_year });
};

export const DELETE = async (request: Request, { params }: RouteProps) => {
  const { id } = await params;
  const { data, error } = await supabase
    .from("movie")
    .delete()
    .eq("id", id)
    .select();

  if (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }

  if (data.length === 0) {
    return Response.json({ error: "No movie with that id." }, { status: 404 });
  }

  return Response.json({ message: "Deleted." });
};
