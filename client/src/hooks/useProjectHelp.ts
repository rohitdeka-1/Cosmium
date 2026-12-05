import { useState, type FormEvent } from "react";
import { streamHelp, type Message, type Project, type SelectedCode } from "../api";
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
  const [selectedCode, setSelectedCode] = useState<SelectedCode | null>(null);
  function askAboutSelection(path: string, code: string) {
    if (code.length > 12000) {
      setError("Please select 12,000 characters or fewer to ask about.");
      return;
    }
    setSelectedCode({ path, code });
    setHelpOpen(true);
  }
  async function ask(e: FormEvent) {
    e.preventDefault();
    if (!project || asking || !helpText.trim()) return;
    const question = helpText.trim();
    setHelpText("");
    setError("");
    setAsking(true);
    let buffered = "";
    let timer: ReturnType<typeof setTimeout> | null = null;
    const publish = () => {
      if (timer) clearTimeout(timer);
      timer = null;
      const chunk = buffered;
      buffered = "";
      if (chunk) setMessages((prev) => prev.map((m) =>
        m.id === "stream" ? { ...m, content: m.content + chunk } : m,
      ));
    };
    try {
      await flush();
      setMessages((prev) => [
        ...prev,
        { id: crypto.randomUUID(), role: "USER", content: selectedCode ? `${question}\n\nSelected code from ${selectedCode.path}:\n${selectedCode.code}` : question },
        { id: "stream", role: "ASSISTANT", content: "" },
      ]);
      await streamHelp(
        project.id,
        token,
        { question, activeFilePath: selectedCode?.path || activePath, ...(selectedCode ? { selectedCode: selectedCode.code } : {}) },
        (chunk) => {
          buffered += chunk;
          if (!timer) timer = setTimeout(publish, 75);
        },
      );
      publish();
      setSelectedCode((current) => current === selectedCode ? null : current);
      setMessages((prev) =>
        prev.map((m) =>
          m.id === "stream" ? { ...m, id: crypto.randomUUID() } : m,
        ),
      );
    } catch (e) {
      publish();
      setMessages((prev) => prev.filter((m) => m.id !== "stream" || m.content));
      setError(getError(e));
    } finally {
      setAsking(false);
    }
  }
  return { helpOpen, setHelpOpen, helpText, setHelpText, messages, setMessages, asking, ask, selectedCode, setSelectedCode, askAboutSelection };
}
