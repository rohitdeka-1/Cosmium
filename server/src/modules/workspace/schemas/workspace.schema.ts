import { z } from "zod";

const pathField = z
  .string()
  .trim()
  .min(1, "Path is required")
  .max(300, "Path is too long")
  .refine((val) => !val.includes(".."), "Invalid path: '..' is not allowed");

export const saveFileSchema = z.object({
  path: pathField,
  content: z.string(),
  language: z.string().trim().min(1).max(30).optional(),
});

export const createEntrySchema = z.object({
  path: pathField,
  isDirectory: z.boolean().default(false),
  content: z.string().optional(),
  language: z.string().trim().min(1).max(30).optional(),
});

export const deleteEntrySchema = z.object({
  path: pathField,
});

export type SaveFileInput = z.infer<typeof saveFileSchema>;
export type CreateEntryInput = z.infer<typeof createEntrySchema>;
export type DeleteEntryInput = z.infer<typeof deleteEntrySchema>;
