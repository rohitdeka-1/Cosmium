import { z } from "zod";

export const runCodeSchema = z.object({
  entryFilePath: z.string().trim().min(1).max(300).optional(),
  language: z.string().trim().min(1).max(30).optional(),
  stdin: z.string().max(10000).optional(),
});

export type RunCodeInput = z.infer<typeof runCodeSchema>;
