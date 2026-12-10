import { GoogleGenAI } from "@google/genai";
import { extractText } from "unpdf";
import prisma from "../../../config/database.ts";
import envConfig from "../../../config/envConfig.ts";
import {
  KnowledgeSourceType,
  PlanTier,
  UserRole,
} from "../../../generated/prisma/enums.ts";

const EMBEDDING_MODEL = "text-embedding-004";
const MAX_CHUNKS_PER_SOURCE = 100;
const CHUNK_SIZE = 1200;
const CHUNK_OVERLAP = 150;
const MAX_GITHUB_FILES = 25;
const MAX_GITHUB_TOTAL_BYTES = 140_000;

export class RagError extends Error {
  status: number;
  constructor(message: string, status = 400) {
    super(message);
    this.status = status;
  }
}

const getAiClient = (): GoogleGenAI | null => {
  if (envConfig.GOOGLE_CLOUD_PROJECT) {
    return new GoogleGenAI({
      vertexai: true,
      project: envConfig.GOOGLE_CLOUD_PROJECT,
      location: envConfig.GOOGLE_CLOUD_LOCATION,
    });
  }
  if (envConfig.GEMINI_API_KEY) {
    return new GoogleGenAI({ apiKey: envConfig.GEMINI_API_KEY });
  }
  return null;
};

/**
 * Checks whether the user's plan (or ADMIN role) allows Documents or GitHub RAG.
 */
const assertRagAccess = async (
  userId: string,
  requiredType: KnowledgeSourceType,
): Promise<void> => {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { plan: true, role: true },
  });
  if (!user) {
    throw new RagError("User not found", 404);
  }
  if (user.role === UserRole.ADMIN) return;

  if (requiredType === KnowledgeSourceType.DOCUMENT) {
    if (user.plan !== PlanTier.SCHOLAR && user.plan !== PlanTier.MASTER) {
      throw new RagError(
        "Document RAG is available on Scholar and Master plans.",
        403,
      );
    }
    return;
  }

  if (user.plan !== PlanTier.MASTER) {
    throw new RagError(
      "GitHub repository explanation RAG is available on the Master plan.",
      403,
    );
  }
};

/**
 * Splits long text into overlapping chunks so embeddings capture full context.
 */
export const chunkText = (
  text: string,
  label?: string,
): Array<{ label?: string; content: string }> => {
  const clean = text.replace(/\r\n/g, "\n").trim();
  if (!clean) return [];

  const chunks: Array<{ label?: string; content: string }> = [];
  let start = 0;

  while (start < clean.length && chunks.length < MAX_CHUNKS_PER_SOURCE) {
    let end = Math.min(start + CHUNK_SIZE, clean.length);
    if (end < clean.length) {
      const lastNewline = clean.lastIndexOf("\n", end);
      if (lastNewline > start + CHUNK_SIZE * 0.5) {
        end = lastNewline;
      }
    }

    const slice = clean.slice(start, end).trim();
    if (slice) {
      chunks.push({ label, content: slice });
    }
    if (end >= clean.length) break;
    start = Math.max(end - CHUNK_OVERLAP, start + 1);
  }

  return chunks;
};

/**
 * Generates an embedding vector with Gemini, or returns [] if unavailable.
 */
const embedText = async (text: string): Promise<number[]> => {
  const ai = getAiClient();
  if (!ai) return [];

  try {
    const response = await ai.models.embedContent({
      model: EMBEDDING_MODEL,
      contents: text.slice(0, 6000),
    });
    return response.embeddings?.[0]?.values ?? [];
  } catch {
    return [];
  }
};

const toVectorLiteral = (values: number[]): string => `[${values.join(",")}]`;

let pgvectorReady = false;

/**
 * Ensures the pgvector extension is enabled in PostgreSQL.
 */
const ensurePgVectorExtension = async (): Promise<void> => {
  if (pgvectorReady) return;
  await prisma.$executeRawUnsafe(`CREATE EXTENSION IF NOT EXISTS vector`);
  pgvectorReady = true;
};

const saveSourceWithChunks = async (
  userId: string,
  type: KnowledgeSourceType,
  title: string,
  chunks: Array<{ label?: string; content: string }>,
  sourceUrl?: string,
  projectId?: string,
) => {
  if (chunks.length === 0) {
    throw new RagError("No readable text found to index.", 400);
  }
  if (projectId) {
    const owned = await prisma.project.findFirst({
      where: { id: projectId, userId },
      select: { id: true },
    });
    if (!owned) {
      throw new RagError("Project not found", 404);
    }
  }

  await ensurePgVectorExtension();

  const limited = chunks.slice(0, MAX_CHUNKS_PER_SOURCE);
  const embeddings = await Promise.all(
    limited.map((chunk) =>
      embedText(chunk.label ? `${chunk.label}\n${chunk.content}` : chunk.content),
    ),
  );

  const source = await prisma.knowledgeSource.create({
    data: {
      userId,
      projectId: projectId ?? null,
      type,
      title,
      sourceUrl,
      chunkCount: limited.length,
      chunks: {
        create: limited.map((chunk, index) => ({
          chunkIndex: index,
          label: chunk.label ?? null,
          content: chunk.content,
        })),
      },
    },
    select: {
      id: true,
      projectId: true,
      type: true,
      title: true,
      sourceUrl: true,
      isActive: true,
      chunkCount: true,
      createdAt: true,
      chunks: {
        select: { id: true, chunkIndex: true },
        orderBy: { chunkIndex: "asc" },
      },
    },
  });

  // Store each 768-d embedding into the pgvector column.
  await Promise.all(
    source.chunks.map(async (chunkRow, index) => {
      const vec = embeddings[index];
      if (!vec || vec.length === 0) return;
      const vectorLiteral = toVectorLiteral(vec);
      await prisma.$executeRaw`
        UPDATE knowledge_chunks
        SET embedding = ${vectorLiteral}::vector
        WHERE id = ${chunkRow.id}
      `;
    }),
  );

  const { chunks: _chunks, ...sourceSummary } = source;
  return sourceSummary;
};

export const uploadDocumentSource = async (
  userId: string,
  input: { projectId?: string; title: string; content?: string; pdfBase64?: string },
) => {
  await assertRagAccess(userId, KnowledgeSourceType.DOCUMENT);

  let text = input.content?.trim() ?? "";
  if (input.pdfBase64) {
    const cleanBase64 = input.pdfBase64.replace(/^data:[^;]+;base64,/, "");
    const buffer = Buffer.from(cleanBase64, "base64");
    const extracted = await extractText(new Uint8Array(buffer), {
      mergePages: true,
    });
    text = Array.isArray(extracted.text)
      ? extracted.text.join("\n")
      : String(extracted.text ?? "");
  }

  const chunks = chunkText(text, input.title);
  return saveSourceWithChunks(
    userId,
    KnowledgeSourceType.DOCUMENT,
    input.title,
    chunks,
    undefined,
    input.projectId,
  );
};

const ALLOWED_GITHUB_EXT =
  /\.(ts|tsx|js|jsx|mjs|cjs|py|go|rs|java|c|cpp|h|hpp|cs|rb|php|md|txt|json|yaml|yml|toml|sql|prisma)$/i;
const IGNORED_GITHUB_PATH =
  /(^|\/)(node_modules|dist|build|coverage|\.git|\.next|vendor|__pycache__)(\/|$)|package-lock\.json|yarn\.lock|pnpm-lock\.yaml/i;

const parseGithubRepo = (repoUrl: string) => {
  const match = repoUrl.match(
    /^https?:\/\/(?:www\.)?github\.com\/([^/\s]+)\/([^/\s#?]+)/i,
  );
  if (!match) {
    throw new RagError("Invalid GitHub repository URL.", 400);
  }
  return {
    owner: match[1]!,
    repo: match[2]!.replace(/\.git$/i, ""),
  };
};

export const importGithubRepoSource = async (
  userId: string,
  repoUrl: string,
  projectId?: string,
) => {
  await assertRagAccess(userId, KnowledgeSourceType.GITHUB_REPO);

  const { owner, repo } = parseGithubRepo(repoUrl);
  const ghHeaders = {
    Accept: "application/vnd.github+json",
    "User-Agent": "Cosmium-RAG",
  };

  const repoRes = await fetch(
    `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`,
    { headers: ghHeaders },
  );
  if (!repoRes.ok) {
    throw new RagError(
      "Could not access GitHub repository. Make sure it exists and is public.",
      400,
    );
  }
  const repoInfo = (await repoRes.json()) as {
    default_branch?: string;
    description?: string;
    full_name?: string;
  };
  const branch = repoInfo.default_branch || "main";

  const treeRes = await fetch(
    `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/git/trees/${encodeURIComponent(branch)}?recursive=1`,
    { headers: ghHeaders },
  );
  if (!treeRes.ok) {
    throw new RagError("Failed to read repository file tree from GitHub.", 502);
  }
  const treeData = (await treeRes.json()) as {
    tree?: Array<{ path?: string; type?: string; size?: number }>;
  };

  const candidateFiles = (treeData.tree ?? [])
    .filter(
      (item) =>
        item.type === "blob" &&
        item.path &&
        ALLOWED_GITHUB_EXT.test(item.path) &&
        !IGNORED_GITHUB_PATH.test(item.path) &&
        (item.size ?? 0) <= 35_000,
    )
    .sort((a, b) => {
      const score = (p: string) =>
        /^readme/i.test(p) ? 0 : p === "package.json" ? 1 : p.startsWith("src/") ? 2 : 3;
      return score(a.path!) - score(b.path!);
    })
    .slice(0, MAX_GITHUB_FILES);

  if (candidateFiles.length === 0) {
    throw new RagError("No readable code or markdown files found in this repo.", 400);
  }

  const chunks: Array<{ label?: string; content: string }> = [];
  if (repoInfo.description) {
    chunks.push({
      label: "Repository Overview",
      content: `${repoInfo.full_name ?? `${owner}/${repo}`}\n${repoInfo.description}`,
    });
  }

  let totalBytes = 0;
  for (const file of candidateFiles) {
    if (totalBytes >= MAX_GITHUB_TOTAL_BYTES) break;
    const rawUrl = `https://raw.githubusercontent.com/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/${encodeURIComponent(branch)}/${file.path}`;
    const rawRes = await fetch(rawUrl);
    if (!rawRes.ok) continue;
    const content = await rawRes.text();
    totalBytes += content.length;
    chunks.push(...chunkText(content, file.path));
  }

  return saveSourceWithChunks(
    userId,
    KnowledgeSourceType.GITHUB_REPO,
    `${owner}/${repo}`,
    chunks,
    `https://github.com/${owner}/${repo}`,
    projectId,
  );
};

export const listUserKnowledgeSources = async (userId: string) => {
  return prisma.knowledgeSource.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      type: true,
      title: true,
      sourceUrl: true,
      isActive: true,
      chunkCount: true,
      createdAt: true,
    },
  });
};

export const toggleUserKnowledgeSource = async (
  userId: string,
  sourceId: string,
  isActive: boolean,
) => {
  const existing = await prisma.knowledgeSource.findFirst({
    where: { id: sourceId, userId },
    select: { id: true },
  });
  if (!existing) {
    throw new RagError("Knowledge source not found", 404);
  }

  return prisma.knowledgeSource.update({
    where: { id: sourceId },
    data: { isActive },
    select: {
      id: true,
      type: true,       
      title: true,
      sourceUrl: true,
      isActive: true,
      chunkCount: true,
      createdAt: true,
    },
  });
};

export const deleteUserKnowledgeSource = async (
  userId: string,
  sourceId: string,
) => {
  const existing = await prisma.knowledgeSource.findFirst({
    where: { id: sourceId, userId },
    select: { id: true },
  });
  if (!existing) {
    throw new RagError("Knowledge source not found", 404);
  }

  await prisma.knowledgeSource.delete({ where: { id: sourceId } });
  return { id: sourceId };
};

interface VectorMatchRow {
  label: string | null;
  content: string;
  sourceTitle: string;
}

/**
 * Retrieves top-K relevant chunks using pgvector's native cosine distance (<=>).
 * Returns "" immediately for FREE/LEARNER users or when no sources are active.
 */
export const retrieveRagContext = async (
  userId: string,
  projectId: string,
  query: string,
  topK = 5,
): Promise<string> => {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { plan: true, role: true },
  });
  if (
    !user ||
    (user.role !== UserRole.ADMIN &&
      user.plan !== PlanTier.SCHOLAR &&
      user.plan !== PlanTier.MASTER)
  ) {
    return "";
  }

  const allowedTypes: KnowledgeSourceType[] =
    user.role === UserRole.ADMIN || user.plan === PlanTier.MASTER
      ? [KnowledgeSourceType.DOCUMENT, KnowledgeSourceType.GITHUB_REPO]
      : [KnowledgeSourceType.DOCUMENT];

  const queryEmbedding = await embedText(query);
  if (queryEmbedding.length === 0) {
    return "";
  }

  await ensurePgVectorExtension();
  const vectorLiteral = toVectorLiteral(queryEmbedding);

  const matches = await prisma.$queryRaw<VectorMatchRow[]>`
    SELECT
      c.label,
      c.content,
      s.title AS "sourceTitle"
    FROM knowledge_chunks c
    JOIN knowledge_sources s ON s.id = c."sourceId"
    WHERE s."userId" = ${userId}
      AND s."projectId" = ${projectId}
      AND s."isActive" = true
      AND s.type = ANY(${allowedTypes}::"KnowledgeSourceType"[])
      AND c.embedding IS NOT NULL
    ORDER BY c.embedding <=> ${vectorLiteral}::vector ASC
    LIMIT ${topK}
  `;

  if (matches.length === 0) return "";

  const formatted = matches
    .map((row, index) => {
      const tag = row.label ? `${row.sourceTitle} | ${row.label}` : row.sourceTitle;
      return `[${index + 1}] (${tag})\n${row.content}`;
    })
    .join("\n\n");

  return `\n--- GROUNDED KNOWLEDGE BASE (USER'S UPLOADED DOCS / GITHUB REPO) ---\nUse these retrieved excerpts to ground your explanation and code accurately:\n\n${formatted}\n`;
};
