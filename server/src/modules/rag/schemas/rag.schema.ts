import { z } from "zod";

export const sourceIdParamSchema = z.object({
  sourceId: z.string().uuid("Invalid source ID"),
});

export const uploadDocumentSchema = z
  .object({
    projectId: z.string().uuid("Invalid project ID").optional(),
    title: z.string().trim().min(2, "Title is required").max(120),
    content: z.string().trim().max(250_000).optional(),
    pdfBase64: z.string().trim().max(7_000_000).optional(),
  })
  .refine(
    (data) => Boolean(data.content && data.content.length >= 20) || Boolean(data.pdfBase64),
    {
      message: "Provide document text (at least 20 characters) or a PDF file.",
    },
  );

export const importGithubSchema = z.object({
  projectId: z.string().uuid("Invalid project ID").optional(),
  repoUrl: z
    .string()
    .trim()
    .url("Enter a valid GitHub repository URL")
    .refine(
      (url) => /^https?:\/\/(www\.)?github\.com\/[^/\s]+\/[^/\s#?]+/i.test(url),
      "URL must point to a GitHub repository (e.g. https://github.com/owner/repo)",
    ),
});

export const toggleSourceSchema = z.object({
  isActive: z.boolean(),
});
