import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import RealtimeVoicePipelinePlayground from "./RealtimeVoicePipelinePlayground";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <RealtimeVoicePipelinePlayground />
  </StrictMode>
);
