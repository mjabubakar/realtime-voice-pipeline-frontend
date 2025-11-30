import React, { useState, useEffect, useRef } from "react";
import { Activity, FileAudio, Wifi, WifiOff } from "lucide-react";
import type { TabType, LogEntry, WebSocketMessage } from "./types";
import { getTimestamp } from "./utils/date";
import Tab from "./components/Tab";
import { fileToBase64 } from "./utils/audio";
import StatsCard from "./components/StatsCard";
import Button from "./components/Button";

const VoicePipelinePlayground: React.FC = () => {
  // State
  const [activeTab, setActiveTab] = useState<TabType>("tts");
  const [wsIsConnected, setWsIsConnected] = useState(false);
  const [ttsText, setTtsText] = useState("");
  const [transcript, setTranscript] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  // Metrics
  const [messagesSent, setMessagesSent] = useState(0);
  const [messagesReceived, setMessagesReceived] = useState(0);
  const [cacheHitRate, setCacheHitRate] = useState(0);

  // Logs
  const [logs, setLogs] = useState<LogEntry[]>([]);

  // Refs
  const wsRef = useRef<WebSocket | null>(null);
  const startTimeRef = useRef<number>(0);
  const logContainerRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // WebSocket connection
  const connect = () => {
    const wsUrl = `ws://${import.meta.env.VITE_API_BASE_URL}/ws/voice`;

    try {
      const ws = new WebSocket(wsUrl);

      ws.onopen = () => {
        setWsIsConnected(true);
        addLog("WebSocket connected", "info");
      };

      ws.onmessage = (event) => {
        const data: WebSocketMessage = JSON.parse(event.data);
        handleMessage(data);
      };

      ws.onerror = () => {
        addLog("WebSocket error", "error");
      };

      ws.onclose = () => {
        setWsIsConnected(false);
        addLog("WebSocket disconnected", "info");
      };

      wsRef.current = ws;
    } catch (error) {
      addLog(`Connection failed: ${error}`, "error");
    }
  };

  const disconnect = () => {
    if (wsRef.current) {
      wsRef.current.close();
      wsRef.current = null;
    }
  };

  // Message handling
  const handleMessage = (data: WebSocketMessage) => {
    const receivedCount = messagesReceived + 1;
    setMessagesReceived(receivedCount);

    const currentLatency = getTimestamp() - startTimeRef.current;

    // Update cache hit rate
    if (messagesSent > 0) {
      setCacheHitRate(Math.round((receivedCount / messagesSent) * 100));
    }

    if (data.type === "audio") {
      addLog(
        `Received audio (${data.duration.toFixed(2)}s, cached: ${
          data.cached
        }, ${currentLatency}ms)`,
        "received"
      );
      if (data.sentiment) {
        addLog(
          `Sentiment: ${data.sentiment.polarity.toFixed(2)} (${
            data.sentiment.label
          })`,
          "info"
        );
      }
    } else if (data.type === "transcript") {
      setTranscript(data.text);
      addLog(
        `Transcript: "${data.text}" (${data.language}, ${currentLatency}ms)`,
        "received"
      );
      if (data.sentiment) {
        addLog(
          `Sentiment: ${data.sentiment.polarity.toFixed(2)} (${
            data.sentiment.label
          })`,
          "info"
        );
      }
    } else if (data.type === "error") {
      addLog(`Error: ${data.message}`, "error");
    }
  };

  // Send TTS message
  const sendTTS = () => {
    if (!ttsText.trim()) {
      addLog("Please enter text", "error");
      return;
    }

    if (!wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) {
      addLog("WebSocket not connected", "error");
      return;
    }

    startTimeRef.current = getTimestamp();
    setMessagesSent((prev) => prev + 1);

    wsRef.current.send(
      JSON.stringify({
        type: "text",
        text: ttsText,
      })
    );

    addLog(`Sent: "${ttsText}"`, "sent");
    setTtsText("");
  };

  // Send STT message
  const sendSTT = async () => {
    if (!selectedFile) {
      addLog("Please select an audio file", "error");
      return;
    }

    if (!wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) {
      addLog("WebSocket not connected", "error");
      return;
    }

    try {
      const base64Audio = await fileToBase64(selectedFile);

      startTimeRef.current = getTimestamp();

      setMessagesSent((prev) => prev + 1);

      wsRef.current.send(
        JSON.stringify({
          type: "audio",
          audio: base64Audio,
        })
      );

      addLog(
        `Uploaded ${selectedFile.name} (${(selectedFile.size / 1024).toFixed(
          1
        )} KB)`,
        "sent"
      );
    } catch (error) {
      addLog(`File upload failed: ${error}`, "error");
    }
  };

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      setSelectedFile(file);
    }
  };

  // Logging
  const addLog = (message: string, type: LogEntry["type"]) => {
    const entry: LogEntry = {
      timestamp: new Date(),
      message,
      type,
    };
    setLogs((prev) => [...prev, entry]);
  };

  // Auto-scroll logs
  useEffect(() => {
    if (logContainerRef.current) {
      logContainerRef.current.scrollTop = logContainerRef.current.scrollHeight;
    }
  }, [logs]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (wsRef.current) {
        wsRef.current.close();
      }
    };
  }, []);

  // Handle Enter key for TTS
  const handleKeyPress = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      sendTTS();
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-600 via-purple-700 to-indigo-800 p-6">
      <div className="max-w-7xl mx-auto bg-white rounded-2xl shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="bg-gradient-to-r from-purple-600 to-indigo-600 p-6 text-white">
          <h1 className="text-3xl font-bold flex items-center gap-3">
            <Activity className="w-8 h-8" />
            Voice Pipeline API Playground
          </h1>
          <p className="text-purple-100 mt-2">
            Low-latency voice processing with ElevenLabs TTS and Whisper STT
          </p>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 p-6 bg-gray-50">
          <StatsCard
            title="Connection"
            value={
              <div className="mt-2 flex items-center gap-2">
                {wsIsConnected ? (
                  <>
                    <Wifi className="w-5 h-5 text-green-500" />
                    <span className="text-sm font-semibold text-green-600">
                      Connected
                    </span>
                  </>
                ) : (
                  <>
                    <WifiOff className="w-5 h-5 text-red-500" />
                    <span className="text-sm font-semibold text-red-600">
                      Disconnected
                    </span>
                  </>
                )}
              </div>
            }
          />
          <StatsCard title="Messages Sent" value={String(messagesSent)} />
          <StatsCard title="Cache Hit Rate" value={cacheHitRate + "%"} />
        </div>

        {/* Tabs */}
        <div className="border-b border-gray-200">
          <div className="flex">
            <Tab
              onClick={() => setActiveTab("tts")}
              label="Text-to-Speech"
              isActive={activeTab === "tts"}
              lucideIconName="MessageSquare"
            />
            <Tab
              onClick={() => setActiveTab("stt")}
              label="Speech-to-Text"
              isActive={activeTab === "stt"}
              lucideIconName="Mic"
            />
          </div>
        </div>

        {/* Tab Content */}
        <div className="p-6">
          {/* TTS Tab */}
          {activeTab === "tts" && (
            <div className="space-y-4">
              <h3 className="text-xl font-bold text-gray-800">
                Text-to-Speech (TTS)
              </h3>
              <p className="text-gray-600">
                Convert text to speech using ElevenLabs
              </p>

              <div className="flex gap-2 mb-4">
                <Button
                  onClick={connect}
                  disabled={wsIsConnected}
                  className="bg-green-500 hover:bg-green-600"
                  label="Connect"
                />
                <Button
                  onClick={disconnect}
                  disabled={!wsIsConnected}
                  className="bg-red-500 hover:bg-red-600"
                  label="Disconnect"
                />
              </div>

              <div className="flex gap-2">
                <input
                  type="text"
                  value={ttsText}
                  onChange={(e) => setTtsText(e.target.value)}
                  onKeyDown={handleKeyPress}
                  placeholder="Enter text for TTS..."
                  disabled={!wsIsConnected}
                  className="flex-1 px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent disabled:bg-gray-100 disabled:cursor-not-allowed"
                />

                <Button
                  label="Convert to Speech"
                  onClick={sendTTS}
                  disabled={!wsIsConnected || !ttsText.trim()}
                  className="px-6 py-3 bg-purple-600 text-white rounded-lg hover:bg-purple-700 disabled:bg-gray-300 disabled:cursor-not-allowed transition-colors flex items-center gap-2"
                  lucideIconName="Send"
                />
              </div>
            </div>
          )}

          {/* STT Tab */}
          {activeTab === "stt" && (
            <div className="space-y-4">
              <h3 className="text-xl font-bold text-gray-800">
                Speech-to-Text (STT)
              </h3>
              <p className="text-gray-600">Transcribe audio using Whisper</p>

              <div className="flex gap-2 mb-4">
                <Button
                  onClick={connect}
                  disabled={wsIsConnected}
                  className="bg-green-500 hover:bg-green-600"
                  label="Connect"
                />

                <Button
                  onClick={disconnect}
                  disabled={!wsIsConnected}
                  className="bg-red-500 hover:bg-red-600"
                  label="Disconnect"
                />
              </div>

              <div className="flex gap-2 items-center">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="audio/*"
                  onChange={handleFileSelect}
                  disabled={!wsIsConnected}
                  className="hidden"
                />

                <Button
                  onClick={() => fileInputRef.current?.click()}
                  disabled={!wsIsConnected}
                  className="px-4 py-3 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 disabled:bg-gray-100 disabled:cursor-not-allowed transition-colors flex items-center gap-2"
                  label={selectedFile ? selectedFile.name : "Choose Audio File"}
                  lucideIcon={<FileAudio className="w-5 h-5" />}
                />

                <Button
                  onClick={sendSTT}
                  disabled={!wsIsConnected || !selectedFile}
                  className="px-6 py-3 bg-purple-600 text-white rounded-lg hover:bg-purple-700 disabled:bg-gray-300 disabled:cursor-not-allowed transition-colors flex items-center gap-2"
                  lucideIconName="Upload"
                  label="Transcribe Audio"
                />
              </div>

              {transcript && (
                <div className="mt-4 p-4 bg-gray-50 rounded-lg border border-gray-200">
                  <p className="text-sm text-gray-500 font-semibold mb-2">
                    Transcript:
                  </p>
                  <p className="text-gray-800">{transcript}</p>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Log Console */}
        <div className="p-6 bg-gray-50">
          <h3 className="text-lg font-bold text-gray-800 mb-3">Log Console</h3>
          <div
            ref={logContainerRef}
            className="bg-gray-900 text-gray-100 p-4 rounded-lg h-80 overflow-y-auto font-mono text-sm"
          >
            {logs.length === 0 ? (
              <p className="text-gray-500">
                No logs yet. Connect and send a message...
              </p>
            ) : (
              logs.map((log, index) => (
                <div
                  key={index}
                  className={`py-1 ${
                    log.type === "sent"
                      ? "text-cyan-400"
                      : log.type === "received"
                      ? "text-green-400"
                      : log.type === "error"
                      ? "text-red-400"
                      : "text-blue-400"
                  }`}
                >
                  [{log.timestamp.toLocaleTimeString()}] {log.message}
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default VoicePipelinePlayground;
