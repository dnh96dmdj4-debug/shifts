import { z } from "zod";

export const scanSchema = z.object({
  token: z.string().trim().min(1, "Scan or paste a check-in code"),
  mode: z.enum(["in", "out"]),
});

export type ScanInput = z.infer<typeof scanSchema>;
