import { supabase } from "@/lib/supabase";
import { movieSchema } from "@/schema/movie";

export const GET = async () => {
  const { data, error } = await supabase.from("movie").select("*").order("id");
  if (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
  return Response.json(
    data.map((m) => ({ ...m, releaseYear: m.release_year })),
  );
};

export const POST = async (request: Request) => {
  const body = await request.json();
  const result = movieSchema.safeParse(body);

  if (!result.success) {
    return Response.json(
      { error: result.error.issues[0].message },
      { status: 400 },
    );
  }

  const { data, error } = await supabase
    .from("movie")
    .insert(result.data)
    .select()
    .single();

  if (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }

  return Response.json(
    { ...data, releaseYear: data.release_year },
    { status: 201 },
  );
};
