import { useState, type FormEvent } from "react";
import { streamHelp, type Message, type Project } from "../api";
import { getError } from "../components/Shared";

export function useProjectHelp(
  project: Project | null,
  token: string,
  activePath: string,
  flush: () => Promise<void>,
  setError: (message: string) => void,
) {
  const [helpOpen, setHelpOpen] = useState(false);
  const [helpText, setHelpText] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
  const [asking, setAsking] = useState(false);
  async function ask(e: FormEvent) {
    e.preventDefault();
    if (!project || asking || !helpText.trim()) return;
    const question = helpText.trim();
    setHelpText("");
    setError("");
    setAsking(true);
    try {
      await flush();
      setMessages((prev) => [
        ...prev,
        { id: crypto.randomUUID(), role: "USER", content: question },
        { id: "stream", role: "ASSISTANT", content: "" },
      ]);
      await streamHelp(
        project.id,
        token,
        { question, activeFilePath: activePath },
        (chunk) =>
          setMessages((prev) =>
            prev.map((m) =>
              m.id === "stream" ? { ...m, content: m.content + chunk } : m,
            ),
          ),
      );
      setMessages((prev) =>
        prev.map((m) =>
          m.id === "stream" ? { ...m, id: crypto.randomUUID() } : m,
        ),
      );
    } catch (e) {
      setMessages((prev) => prev.filter((m) => m.id !== "stream" || m.content));
      setError(getError(e));
    } finally {
      setAsking(false);
    }
  }
  return { helpOpen, setHelpOpen, helpText, setHelpText, messages, setMessages, asking, ask };
}
