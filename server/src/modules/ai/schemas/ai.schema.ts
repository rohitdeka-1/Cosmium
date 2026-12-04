import { z } from "zod";

export const setupSchema = z.object({
  answers: z
    .array(
      z.object({
        questionId: z.string().min(1),
        question: z.string().min(1),
        answer: z.string().trim().min(1, "Answer is required"),
      })
    )
    .min(1, "At least one clarification answer is required"),
});

export const stuckSchema = z.object({
  question: z.string().trim().max(2000).optional(),
  activeFilePath: z.string().trim().max(300).optional(),
  terminalOutput: z.string().max(10000).optional(),
});

export type SetupInput = z.infer<typeof setupSchema>;
export type StuckInput = z.infer<typeof stuckSchema>;
