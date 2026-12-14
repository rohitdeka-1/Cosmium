import { useState } from "react";
import HomePage from "./HomePage";
export default function DashboardPreview() {
  const [topic, setTopic] = useState("");
  return <HomePage user={{ id: "preview", name: "Demo Learner", email: "demo@example.test" }}
    projects={[]} topic={topic} setTopic={setTopic}/>;
}
