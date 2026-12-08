import { z } from "zod";

export const setupSchema = z.object({
  answers: z
    .array(
      z.object({
        questionId: z.string().min(1).max(100),
        question: z.string().min(1).max(1000),
        answer: z.string().trim().min(1, "Answer is required").max(2000),
      }),
    )
    .min(1, "At least one clarification answer is required").max(10),
});

export const stuckSchema = z.object({
  question: z.string().trim().max(2000).optional(),
  activeFilePath: z.string().trim().max(300).optional(),
  selectedCode: z.string().max(12000).optional(),
  terminalOutput: z.string().max(10000).optional(),
});
export const guidanceRequestSchema = z.object({
  stepIndex: z.number().int().nonnegative().optional(),
  refresh: z.boolean().optional().default(false),
});

export const stepGuidanceSchema = z.object({
  overview: z.string().min(1),
  article: z
    .object({
      headline: z.string().min(1),
      sections: z
        .array(
          z.object({
            heading: z.string().min(1),
            body: z.string().min(1),
          }),
        )
        .min(1)
        .max(4),
    })
    .nullish(),
  concepts: z
    .array(
      z.object({ term: z.string().min(1), explanation: z.string().min(1) }),
    )
    .max(4),
  actions: z
    .array(
      z.object({
        title: z.string().min(1),
        instruction: z.string().min(1),
        code: z.string().nullish(),
        codeExplanation: z.string().nullish(),
        codeBreakdown: z.array(z.object({ fragment: z.string().min(1), explanation: z.string().min(1) })).max(12).optional(),
      }),
    )
    .min(1)
    .max(6),
  check: z.string().min(1),
});

// Older saved guides remain readable; newly generated examples must explain
// individual parts of the code rather than only summarizing the whole snippet.
export const newStepGuidanceSchema = stepGuidanceSchema.superRefine((guide, ctx) => {
  guide.actions.forEach((action, index) => {
    if (action.code?.trim() && (action.codeBreakdown?.length ?? 0) < 2) {
      ctx.addIssue({ code: "custom", path: ["actions", index, "codeBreakdown"], message: "Explain at least two meaningful parts of each code example." });
    }
  });
});

export const projectWalkthroughSchema = z.object({
  overview: z.string().min(1),
  starter: z.string().min(1),
  files: z
    .array(
      z.object({ path: z.string().min(1), explanation: z.string().min(1) }),
    )
    .max(20),
  yourWork: z
    .array(
      z.object({
        feature: z.string().min(1),
        path: z.string().nullish(),
        description: z.string().min(1),
      }),
    )
    .min(1)
    .max(8),
});

export type SetupInput = z.infer<typeof setupSchema>;
export type StuckInput = z.infer<typeof stuckSchema>;
