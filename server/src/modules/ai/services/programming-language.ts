import type { ClarificationQuestion } from "../../projects/types/projects.types.ts";

export const LANGUAGE_QUESTION_ID = "cosmium-programming-language";

const languagePatterns: Array<[string, RegExp]> = [
  ["typescript", /\b(?:typescript|type\s*script|ts)\b/i],
  ["javascript", /\b(?:javascript|java\s*script|node(?:\.js|js)?|js)\b/i],
  ["python", /\b(?:python|python3|py)\b/i],
  ["c++", /\bcpp\b|(?:^|[^\w])c\+\+(?=$|[^\w+])/i],
  ["c#", /(?:^|[^\w])c#(?=$|[^\w#])/i],
  ["java", /\bjava\b/i],
  ["c", /(?:^|[^\w+#])c(?=$|[^\w+#])/i],
  [
    "go",
    /^\s*go\s*$|\b(?:golang|go language|go programming)\b|\b(?:in|learn|using) go\b/i,
  ],
  ["rust", /\brust\b/i],
  ["ruby", /\bruby\b/i],
  ["php", /\bphp\b/i],
  ["swift", /\bswift\b/i],
  ["kotlin", /\bkotlin\b/i],
  ["bash", /\bbash\b/i],
];

export function findExplicitLanguage(text: string): string | null {
  const matches = languagePatterns.filter(([, pattern]) => pattern.test(text));
  const withoutNode = text.replace(/\bnode(?:\.js|js)?\b/gi, "");
  if (
    matches.length === 2 &&
    matches.some(([language]) => language === "typescript") &&
    matches.some(([language]) => language === "javascript") &&
    !/\b(?:javascript|java\s*script|js)\b/i.test(withoutNode)
  )
    return "typescript";
  return matches.length === 1 ? matches[0][0] : null;
}

export function ensureLanguageQuestion(topic: string, questions: ClarificationQuestion[]
): ClarificationQuestion[] {
  if (findExplicitLanguage(topic)) return questions;
  const withoutDuplicates = questions.filter(
    (question) =>
      question.id !== LANGUAGE_QUESTION_ID &&
      !/\b(?:programming|coding)\s+language\b|\bwhich language\b|\bpreferred language\b/i.test(
        question.question,
      ),
  );
  return [
    {
      id: LANGUAGE_QUESTION_ID,
      question: "Which programming language would you like to use?",
      options: [
        "Python",
        "JavaScript",
        "TypeScript",
        "C++",
        "Java",
        "C",
        "Go",
        "Rust",
      ],
    },
    ...withoutDuplicates,
  ];
}
