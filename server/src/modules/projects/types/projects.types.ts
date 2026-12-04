import type { ProjectState } from "../../../generated/prisma/enums.ts";

// Clarifying questions shown before the IDE opens
export interface ClarificationQuestion {
    id: string;
    question: string;
    options: string[];
}

export interface ClarificationAnswer {
    questionId: string;
    question: string;
    answer: string;
}

export interface ClarificationData {
    questions: ClarificationQuestion[];
    answers?: ClarificationAnswer[];
}

export interface StepCard {
    index: number;
    title: string;
    instruction: string;
    targetFile?: string;
    expectedOutcome: string;
    hint?: string;
}

export interface CurriculumPlan {
    overview: string;
    folderStructure: string[];
    steps: StepCard[];
}

// DTOs for projects.service.ts
export interface CreateProjectDTO {
    userId: string;
    topic: string;
    title?: string;
    language?: string;
}

export interface UpdateProjectStateDTO {
    state: ProjectState;
    currentStepIndex?: number;
}