export interface SaveFileDTO {
  projectId: string;
  path: string;
  content: string;
  language?: string;
}

export interface CreateEntryDTO {
  projectId: string;
  path: string;
  isDirectory: boolean;
  content?: string;
  language?: string;
}

export interface DeleteEntryDTO {
  projectId: string;
  path: string;
}
