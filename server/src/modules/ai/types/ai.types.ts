import type {
  ClarificationAnswer,
  ClarificationQuestion,
  CurriculumPlan,
} from "../../projects/types/projects.types.ts";

export interface ClarifyResponse {
  questions: ClarificationQuestion[];
}

export interface SetupRequestDTO {
  answers: ClarificationAnswer[];
}

export interface GeneratedFileSpec {
  path: string;
  isDirectory?: boolean;
  content?: string;
  language?: string;
}

export interface SetupGeneratedPayload {
  title: string;
  curriculumPlan: CurriculumPlan;
  files: GeneratedFileSpec[];
}

export interface StuckRequestDTO {
  question?: string;
  activeFilePath?: string;
  selectedCode?: string;
  terminalOutput?: string;
}
