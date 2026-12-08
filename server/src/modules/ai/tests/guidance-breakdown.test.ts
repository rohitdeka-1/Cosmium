import assert from "node:assert/strict";
import { test } from "node:test";
import { guidanceRequestSchema, newStepGuidanceSchema, stepGuidanceSchema } from "../schemas/ai.schema.ts";

const guide = {
  overview: "Add a job to the queue.", concepts: [], check: "Check the job ID.",
  actions: [{ title: "Add a job", instruction: "Call the queue.", code: "await queue.add('send-email', req.body)", codeExplanation: "Adds a job." }],
};

test("new examples require a breakdown while older saved guides remain readable", () => {
  assert.equal(stepGuidanceSchema.safeParse(guide).success, true);
  assert.equal(newStepGuidanceSchema.safeParse(guide).success, false);
  const detailed = { ...guide, actions: [{ ...guide.actions[0], codeBreakdown: [
    { fragment: "'send-email'", explanation: "The job name identifies the work." },
    { fragment: "req.body", explanation: "The request body becomes the job data." },
  ] }] };
  assert.equal(newStepGuidanceSchema.safeParse(detailed).success, true);
  assert.equal(newStepGuidanceSchema.safeParse({ ...guide, actions: [{ title: "Open the file", instruction: "Open server.ts" }] }).success, true);
});

test("guide refresh must be an explicit boolean", () => {
  assert.equal(guidanceRequestSchema.parse({ stepIndex: 0 }).refresh, false);
  assert.equal(guidanceRequestSchema.parse({ stepIndex: 0, refresh: true }).refresh, true);
  assert.equal(guidanceRequestSchema.safeParse({ refresh: "true" }).success, false);
});
