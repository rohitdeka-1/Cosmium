import { z } from "zod";

export const createProjectSchema = z.object({
    topic: z
        .string()
        .trim()
        .min(3, "Topic must be at least 3 characters")
        .max(500, "Topic is too long"),
    title: z
        .string()
        .trim()
        .min(2, "Title must be at least 2 characters")
        .max(100, "Title is too long")
        .optional(),
    language: z
        .string()
        .trim()
        .min(1)
        .max(30)
        .optional(),
});

export const updateProjectStateSchema = z.object({
    state: z.enum([
        "CLARIFYING",
        "PLANNING",
        "SCAFFOLDING",
        "GUIDED_STEP",
        "CHECKING",
        "COMPLETED",
    ]),
    currentStepIndex: z.number().int().min(0).optional(),
});

export const projectIdParamSchema = z.object({
    projectId: z.string().uuid("Invalid project ID"),
});

export type CreateProjectInput = z.infer<typeof createProjectSchema>;
export type UpdateProjectStateInput = z.infer<typeof updateProjectStateSchema>;