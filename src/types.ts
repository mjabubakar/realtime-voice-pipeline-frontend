export interface SentimentData {
  polarity: number;
  subjectivity: number;
  label: "positive" | "negative" | "neutral";
}

export interface AudioMessage {
  type: "audio";
  audio: string;
  duration: number;
  latency_ms: number;
  cached: boolean;
  sentiment: SentimentData;
}

export interface TranscriptMessage {
  type: "transcript";
  text: string;
  language: string;
  language_probability: number;
  duration: number;
  latency_ms: number;
  sentiment: SentimentData;
  segments?: TranscriptSegment[];
}

export interface TranscriptSegment {
  start: number;
  end: number;
  text: string;
  avg_logprob: number;
  no_speech_prob: number;
}

export interface ErrorMessage {
  type: "error";
  message: string;
}

export type WebSocketMessage = AudioMessage | TranscriptMessage | ErrorMessage;

export interface LogEntry {
  timestamp: Date;
  message: string;
  type: "sent" | "received" | "error" | "info";
}

export type TabType = "tts" | "stt" | "both";
