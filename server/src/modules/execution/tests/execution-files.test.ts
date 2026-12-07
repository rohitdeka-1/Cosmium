import { test } from "node:test";
import assert from "node:assert/strict";
import {
  ensureLanguageQuestion,
  findExplicitLanguage,
} from "../../ai/services/programming-language.ts";
import { prepareExecutionFiles } from "../services/execution-files.ts";

const existing = [
  { id: "q1", question: "What is your experience?", options: ["Beginner"] },
];
test("an unspecified or ambiguous language gets a question without duplicating it", () => {
  const questions = ensureLanguageQuestion("Learn segment trees", existing);
  assert.equal(questions[0].id, "cosmium-programming-language");
  assert.deepEqual(
    ensureLanguageQuestion("Learn segment trees", questions),
    questions,
  );
  assert.equal(
    ensureLanguageQuestion("Learn in Python and Java", existing)[0].id,
    "cosmium-programming-language",
  );
  assert.deepEqual(
    ensureLanguageQuestion("Learn segment trees in C++", existing),
    existing,
  );
  assert.equal(
    findExplicitLanguage("Learn TypeScript with Node.js"),
    "typescript",
  );
  assert.equal(findExplicitLanguage("Learn Go"), "go");
});

test("JavaScript and TypeScript bundle workspace imports but not configuration files", async () => {
  const files = [
    {
      path: "src/main.ts",
      content: 'import { answer } from "./helper"; console.log(answer)',
    },
    { path: "src/helper.ts", content: "export const answer: number = 42" },
    { path: "package.json", content: '{"name":"test"}' },
  ];
  const result = await prepareExecutionFiles("typescript", files[0], files);
  assert.equal(result.length, 1);
  assert.equal(result[0].name, "main");
  assert.match(result[0].content, /42/);
  assert.doesNotMatch(result[0].content, /package\.json/);
  const js = await prepareExecutionFiles(
    "javascript",
    { path: "index.js", content: 'console.log("ok")' },
    [{ path: "index.js", content: 'console.log("ok")' }],
  );
  assert.equal(js[0].name, "main.js");
});

test("Python retains modules and compiled programs do not submit config files", async () => {
  const python = [
    { path: "src/main.py", content: "import helper" },
    { path: "src/helper.py", content: "value = 42" },
  ];
  assert.deepEqual(
    (await prepareExecutionFiles("python", python[0], python)).map(
      (file) => file.name,
    ),
    ["src/main.py", "src/helper.py"],
  );
  const cpp = [
    { path: "src/main.cpp", content: "int main() {}" },
    { path: "package.json", content: "{}" },
  ];
  assert.deepEqual(await prepareExecutionFiles("c++", cpp[0], cpp), [
    { name: "main", content: "int main() {}" },
  ]);
  assert.deepEqual(
    await prepareExecutionFiles(
      "java",
      { path: "src/Main.java", content: "class Main {}" },
      [],
    ),
    [{ name: "Main", content: "class Main {}" }],
  );
});
