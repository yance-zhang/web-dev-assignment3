import { NextRequest, NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";
import { movieSchema } from "@/schema/movie";

// Retrieve all movies from Supabase ordered by ID
export async function GET(_request: NextRequest) {
  const { data, error } = await supabase
    .from("movie")
    .select("*")
    .order("id", { ascending: true });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const movies = (data ?? []).map((item) => ({
    ...item,
    releaseYear: item.release_year,
  }));

  return NextResponse.json(movies);
}

export async function POST(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const result = movieSchema.safeParse(body);
  if (!result.success) {
    return NextResponse.json(
      { error: result.error.issues[0]?.message ?? "Invalid request payload." },
      { status: 400 },
    );
  }

  const { releaseYear, ...restData } = result.data;
  const insertPayload =
    releaseYear !== undefined ? { ...restData, release_year: releaseYear } : restData;

  const { data, error } = await supabase
    .from("movie")
    .insert(insertPayload)
    .select()
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json(
    { ...data, releaseYear: data.release_year },
    { status: 201 },
  );
}