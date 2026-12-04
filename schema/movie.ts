import { z } from "zod";

export const movieSchema = z.object({
  title: z
    .string()
    .min(1, { error: "Input the movie name" })
    .max(60, { error: "Keep it under 60 chartacters" }),
  releaseYear: z
    .number()
    .min(1800, { error: "Invalid year" })
    .max(2100, { error: "Invalid year" }),
  actors: z.array(
    z
      .string()
      .min(1, { error: "Input actor name" })
      .max(100, { error: "Keep it under 100 chartacters" }),
  ),
});

export type MovieInput = z.infer<typeof movieSchema>;
