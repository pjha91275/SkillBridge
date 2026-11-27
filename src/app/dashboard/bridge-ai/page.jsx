"use client";

import React, { useState, useEffect, useRef } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Sparkles,
  Send,
  Trash2,
  Bot,
  User,
  Copy,
  Check,
  AlertCircle,
  Loader2,
  Compass,
  Code2,
  FileText,
  Briefcase,
  Target,
  Award,
  KeyRound,
} from "lucide-react";

const MODES = [
  {
    id: "mentor",
    label: "Career Mentor",
    icon: Compass,
    description: "Placement strategy, skill gaps & roadmaps",
  },
  {
    id: "interview",
    label: "Mock Interview",
    icon: Briefcase,
    description: "Technical & HR interview practice",
  },
  {
    id: "resume",
    label: "Resume & ATS",
    icon: FileText,
    description: "Bullet impact & ATS optimization",
  },
  {
    id: "dsa",
    label: "DSA Tutor",
    icon: Code2,
    description: "Algorithms, intuition & complexity",
  },
];

const QUICK_PROMPTS = [
  "Analyze my current SkillBridge profile and tell me my top 3 placement priorities.",
  "Create a focused 2-week DSA and core CS revision plan for my target role.",
  "Give me a mock technical interview question suited to my current skills.",
  "How can I strengthen my resume bullets and projects to score higher on ATS?",
  "Suggest 2 high-impact portfolio project ideas that stand out to Tier 1 recruiters.",
];

function formatInlineSegments(text) {
  const tokens = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return tokens.map((token, idx) => {
    if (token.startsWith("**") && token.endsWith("**") && token.length > 4) {
      return (
        <strong key={idx} className="font-semibold text-white">
          {token.slice(2, -2)}
        </strong>
      );
    }
    if (token.startsWith("`") && token.endsWith("`") && token.length > 2) {
      return (
        <code
          key={idx}
          className="px-1.5 py-0.5 mx-0.5 rounded bg-slate-900/90 border border-white/10 text-indigo-300 font-mono text-xs"
        >
          {token.slice(1, -1)}
        </code>
      );
    }
    return <React.Fragment key={idx}>{token}</React.Fragment>;
  });
}

function FormattedMessage({ content }) {
  const blocks = content.split(/(```[\s\S]*?```)/g);

  return (
    <div className="space-y-2.5 text-sm leading-relaxed text-slate-200">
      {blocks.map((block, blockIdx) => {
        if (block.startsWith("```") && block.endsWith("```")) {
          const inner = block.slice(3, -3);
          const firstNewline = inner.indexOf("\n");
          const lang =
            firstNewline !== -1 ? inner.slice(0, firstNewline).trim() : "";
          const code =
            firstNewline !== -1 ? inner.slice(firstNewline + 1) : inner;

          return (
            <div
              key={blockIdx}
              className="rounded-xl overflow-hidden border border-white/10 bg-slate-950/90 my-2"
            >
              {lang && (
                <div className="px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-indigo-300 bg-slate-900/80 border-b border-white/5">
                  {lang}
                </div>
              )}
              <pre className="p-3.5 overflow-x-auto text-xs font-mono text-slate-200 leading-relaxed">
                <code>{code.trim()}</code>
              </pre>
            </div>
          );
        }

        const lines = block.split("\n");
        return (
          <div key={blockIdx} className="space-y-1.5">
            {lines.map((line, lineIdx) => {
              const trimmed = line.trim();
              if (!trimmed) {
                return <div key={lineIdx} className="h-1" />;
              }

              if (trimmed.startsWith("### ")) {
                return (
                  <h4
                    key={lineIdx}
                    className="text-sm font-bold text-indigo-300 pt-1"
                  >
                    {formatInlineSegments(trimmed.slice(4))}
                  </h4>
                );
              }

              if (trimmed.startsWith("## ") || trimmed.startsWith("# ")) {
                const text = trimmed.replace(/^#{1,3}\s+/, "");
                return (
                  <h3
                    key={lineIdx}
                    className="text-base font-bold text-white pt-1"
                  >
                    {formatInlineSegments(text)}
                  </h3>
                );
              }

              if (/^[-*]\s+/.test(trimmed)) {
                return (
                  <div key={lineIdx} className="flex items-start gap-2 pl-1">
                    <span className="mt-2 h-1.5 w-1.5 rounded-full bg-indigo-400 shrink-0" />
                    <span>
                      {formatInlineSegments(trimmed.replace(/^[-*]\s+/, ""))}
                    </span>
                  </div>
                );
              }

              const numMatch = trimmed.match(/^(\d+\.)\s+(.*)$/);
              if (numMatch) {
                return (
                  <div key={lineIdx} className="flex items-start gap-2 pl-1">
                    <span className="text-indigo-400 font-semibold shrink-0">
                      {numMatch[1]}
                    </span>
                    <span>{formatInlineSegments(numMatch[2])}</span>
                  </div>
                );
              }

              return <p key={lineIdx}>{formatInlineSegments(trimmed)}</p>;
            })}
          </div>
        );
      })}
    </div>
  );
}

export default function BridgeAIPage() {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [mode, setMode] = useState("mentor");
  const [isSending, setIsSending] = useState(false);
  const [isCheckingStatus, setIsCheckingStatus] = useState(true);
  const [statusInfo, setStatusInfo] = useState({
    configured: true,
    model: "gemini-3.5-flash",
    profileSummary: null,
  });
  const [error, setError] = useState("");
  const [copiedIndex, setCopiedIndex] = useState(null);

  const messagesEndRef = useRef(null);

  useEffect(() => {
    async function loadStatus() {
      try {
        const res = await fetch("/api/bridge-ai");
        if (res.ok) {
          const data = await res.json();
          setStatusInfo({
            configured: Boolean(data.configured),
            model: data.model || "gemini-3.5-flash",
            profileSummary: data.profileSummary || null,
          });
        }
      } catch (err) {
        console.error("Failed to fetch BridgeAI status:", err);
      } finally {
        setIsCheckingStatus(false);
      }
    }

    loadStatus();
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isSending]);

  async function sendMessage(promptText) {
    const text = (promptText ?? input).trim();
    if (!text || isSending) return;

    const userMsg = { role: "user", content: text };
    const updatedMessages = [...messages, userMsg];

    setMessages(updatedMessages);
    if (promptText === undefined) {
      setInput("");
    }
    setError("");
    setIsSending(true);

    try {
      const res = await fetch("/api/bridge-ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: updatedMessages,
          mode,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data?.error || "Unable to get a response from BridgeAI.");
        if (data?.code === "MISSING_API_KEY") {
          setStatusInfo((prev) => ({ ...prev, configured: false }));
        }
        return;
      }

      setMessages((prev) => [
        ...prev,
        { role: "assistant", content: data.reply },
      ]);
    } catch (err) {
      console.error("BridgeAI chat error:", err);
      setError("Network error while reaching BridgeAI. Please try again.");
    } finally {
      setIsSending(false);
    }
  }

  function handleKeyDown(e) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  }

  async function handleCopy(text, index) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedIndex(index);
      setTimeout(() => setCopiedIndex(null), 1800);
    } catch (err) {
      console.error("Copy failed:", err);
    }
  }

  function handleClearChat() {
    setMessages([]);
    setError("");
  }

  const profileSummary = statusInfo.profileSummary;

  return (
    <div className="flex-1 bg-slate-950 p-4 sm:p-6 md:p-10 relative overflow-hidden animate-slide-up flex flex-col">
      <div className="mx-auto w-full max-w-5xl flex-1 flex flex-col gap-5 min-h-[calc(100vh-9rem)]">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-3">
              <div className="h-11 w-11 rounded-2xl bg-gradient-to-br from-violet-600 to-indigo-600 flex items-center justify-center shadow-lg shadow-indigo-600/20 border border-indigo-400/20">
                <Sparkles className="h-6 w-6 text-white" />
              </div>
              <div>
                <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight bg-gradient-to-r from-white via-slate-100 to-indigo-300 bg-clip-text text-transparent">
                  BridgeAI Mentor
                </h1>
                <p className="text-slate-400 text-sm">
                  Your Gemini-powered campus placement coach, mock interviewer &
                  career strategist.
                </p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2.5 self-start md:self-auto">
            {!isCheckingStatus && (
              <span
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border ${
                  statusInfo.configured
                    ? "bg-emerald-500/10 text-emerald-300 border-emerald-500/20"
                    : "bg-amber-500/10 text-amber-300 border-amber-500/20"
                }`}
              >
                <span
                  className={`h-2 w-2 rounded-full ${
                    statusInfo.configured
                      ? "bg-emerald-400 animate-pulse"
                      : "bg-amber-400"
                  }`}
                />
                {statusInfo.configured
                  ? `Gemini Ready (${statusInfo.model})`
                  : "API Key Required"}
              </span>
            )}

            {messages.length > 0 && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleClearChat}
                className="border-white/10 text-slate-300 hover:text-white hover:bg-white/5"
              >
                <Trash2 className="h-3.5 w-3.5 mr-1.5" />
                Clear Chat
              </Button>
            )}
          </div>
        </div>

        {/* Personalized SkillBridge Context Strip */}
        {profileSummary && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="glass-panel rounded-xl px-3.5 py-2.5 flex items-center gap-2.5">
              <Target className="h-4 w-4 text-indigo-400 shrink-0" />
              <div className="min-w-0">
                <p className="text-[10px] uppercase tracking-wider text-slate-400 font-bold">
                  Target Role
                </p>
                <p className="text-xs font-semibold text-white truncate">
                  {profileSummary.targetRole}
                </p>
              </div>
            </div>

            <div className="glass-panel rounded-xl px-3.5 py-2.5 flex items-center gap-2.5">
              <Award className="h-4 w-4 text-violet-400 shrink-0" />
              <div className="min-w-0">
                <p className="text-[10px] uppercase tracking-wider text-slate-400 font-bold">
                  Profile Skills
                </p>
                <p className="text-xs font-semibold text-white">
                  {profileSummary.skillsCount} added
                </p>
              </div>
            </div>

            <div className="glass-panel rounded-xl px-3.5 py-2.5 flex items-center gap-2.5">
              <Code2 className="h-4 w-4 text-emerald-400 shrink-0" />
              <div className="min-w-0">
                <p className="text-[10px] uppercase tracking-wider text-slate-400 font-bold">
                  DSA Solved
                </p>
                <p className="text-xs font-semibold text-white">
                  {profileSummary.dsaSolved} problems
                </p>
              </div>
            </div>

            <div className="glass-panel rounded-xl px-3.5 py-2.5 flex items-center gap-2.5">
              <FileText className="h-4 w-4 text-sky-400 shrink-0" />
              <div className="min-w-0">
                <p className="text-[10px] uppercase tracking-wider text-slate-400 font-bold">
                  Resume ATS
                </p>
                <p className="text-xs font-semibold text-white">
                  {profileSummary.atsScore !== null
                    ? `${profileSummary.atsScore}/100`
                    : "Not analyzed"}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Missing API Key Banner */}
        {!isCheckingStatus && !statusInfo.configured && (
          <Card className="border-amber-500/30 bg-amber-500/10 p-4 flex items-start gap-3">
            <KeyRound className="h-5 w-5 text-amber-400 shrink-0 mt-0.5" />
            <div className="text-xs sm:text-sm text-amber-100 space-y-1">
              <p className="font-bold">Gemini API Key Not Configured Yet</p>
              <p className="text-amber-200/80">
                Add your Google Gemini API key to{" "}
                <code className="px-1.5 py-0.5 rounded bg-slate-900/80 text-amber-300 font-mono text-xs">
                  GEMINI_API_KEY
                </code>{" "}
                inside{" "}
                <code className="px-1.5 py-0.5 rounded bg-slate-900/80 text-amber-300 font-mono text-xs">
                  .env
                </code>{" "}
                (or{" "}
                <code className="px-1.5 py-0.5 rounded bg-slate-900/80 text-amber-300 font-mono text-xs">
                  .env.local
                </code>
                ) and restart the development server to activate BridgeAI.
              </p>
            </div>
          </Card>
        )}

        {/* Mode Selector */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
          {MODES.map((m) => {
            const Icon = m.icon;
            const active = mode === m.id;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => setMode(m.id)}
                className={`text-left px-3.5 py-2.5 rounded-xl border transition-all cursor-pointer ${
                  active
                    ? "bg-gradient-to-r from-violet-600/25 to-indigo-600/25 border-indigo-400/40 text-white shadow-md shadow-indigo-500/10"
                    : "bg-slate-900/40 border-white/5 text-slate-400 hover:text-slate-200 hover:bg-white/5"
                }`}
              >
                <div className="flex items-center gap-2 text-xs font-bold">
                  <Icon
                    className={`h-4 w-4 ${
                      active ? "text-indigo-300" : "text-slate-400"
                    }`}
                  />
                  <span>{m.label}</span>
                </div>
                <p className="text-[11px] text-slate-400 mt-0.5 truncate">
                  {m.description}
                </p>
              </button>
            );
          })}
        </div>

        {/* Chat Container */}
        <Card className="glass-panel flex-1 flex flex-col overflow-hidden border-white/10 min-h-[420px]">
          <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5">
            {messages.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center max-w-2xl mx-auto py-8 space-y-6">
                <div className="space-y-2">
                  <div className="mx-auto h-14 w-14 rounded-2xl bg-indigo-500/10 border border-indigo-400/20 flex items-center justify-center">
                    <Bot className="h-7 w-7 text-indigo-400" />
                  </div>
                  <h2 className="text-xl font-bold text-white">
                    Ask BridgeAI anything about your placements
                  </h2>
                  <p className="text-sm text-slate-400">
                    BridgeAI uses your live SkillBridge profile, DSA tracker,
                    weekly goals, and ATS resume insights to give personalized
                    guidance.
                  </p>
                </div>

                <div className="w-full grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-left">
                  {QUICK_PROMPTS.map((prompt, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => sendMessage(prompt)}
                      disabled={isSending}
                      className="p-3 rounded-xl bg-slate-900/60 hover:bg-indigo-600/15 border border-white/5 hover:border-indigo-400/30 text-xs text-slate-300 hover:text-white transition-all text-left cursor-pointer disabled:opacity-50"
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <>
                {messages.map((msg, idx) => {
                  const isUser = msg.role === "user";
                  return (
                    <div
                      key={idx}
                      className={`flex items-start gap-3 ${
                        isUser ? "justify-end" : "justify-start"
                      }`}
                    >
                      {!isUser && (
                        <div className="h-8 w-8 rounded-xl bg-gradient-to-br from-violet-600 to-indigo-600 flex items-center justify-center shrink-0 mt-0.5 shadow-md shadow-indigo-500/20">
                          <Bot className="h-4 w-4 text-white" />
                        </div>
                      )}

                      <div
                        className={`max-w-[85%] sm:max-w-[78%] rounded-2xl px-4 py-3 border ${
                          isUser
                            ? "bg-indigo-600/25 border-indigo-400/30 text-white"
                            : "bg-slate-900/75 border-white/10 text-slate-200"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-4 mb-1">
                          <span className="text-[11px] font-bold uppercase tracking-wider text-indigo-300">
                            {isUser ? "You" : "BridgeAI"}
                          </span>

                          {!isUser && (
                            <button
                              type="button"
                              onClick={() => handleCopy(msg.content, idx)}
                              className="text-slate-400 hover:text-white transition-colors cursor-pointer"
                              aria-label="Copy response"
                            >
                              {copiedIndex === idx ? (
                                <Check className="h-3.5 w-3.5 text-emerald-400" />
                              ) : (
                                <Copy className="h-3.5 w-3.5" />
                              )}
                            </button>
                          )}
                        </div>

                        {isUser ? (
                          <p className="text-sm whitespace-pre-wrap leading-relaxed">
                            {msg.content}
                          </p>
                        ) : (
                          <FormattedMessage content={msg.content} />
                        )}
                      </div>

                      {isUser && (
                        <div className="h-8 w-8 rounded-xl bg-slate-800 border border-white/10 flex items-center justify-center shrink-0 mt-0.5">
                          <User className="h-4 w-4 text-slate-300" />
                        </div>
                      )}
                    </div>
                  );
                })}

                {isSending && (
                  <div className="flex items-start gap-3">
                    <div className="h-8 w-8 rounded-xl bg-gradient-to-br from-violet-600 to-indigo-600 flex items-center justify-center shrink-0">
                      <Bot className="h-4 w-4 text-white" />
                    </div>
                    <div className="rounded-2xl px-4 py-3 bg-slate-900/75 border border-white/10 flex items-center gap-2 text-xs text-slate-300">
                      <Loader2 className="h-4 w-4 animate-spin text-indigo-400" />
                      <span>BridgeAI is thinking...</span>
                    </div>
                  </div>
                )}

                <div ref={messagesEndRef} />
              </>
            )}
          </div>

          {/* Error Notice */}
          {error && (
            <div className="mx-4 sm:mx-6 mb-3 px-3.5 py-2.5 rounded-xl bg-red-500/10 border border-red-500/30 text-xs text-red-200 flex items-center gap-2">
              <AlertCircle className="h-4 w-4 text-red-400 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Input Composer */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage();
            }}
            className="border-t border-white/10 bg-slate-950/60 p-3 sm:p-4"
          >
            <div className="flex items-end gap-2.5">
              <textarea
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                rows={2}
                placeholder="Ask BridgeAI about your skill gap, DSA plan, resume bullets, or mock interview..."
                disabled={isSending}
                className="flex-1 resize-none rounded-xl border border-white/10 bg-slate-900/70 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-indigo-400/50 focus:ring-1 focus:ring-indigo-400/30 disabled:opacity-50"
              />
              <Button
                type="submit"
                variant="gradient"
                disabled={isSending || !input.trim()}
                className="h-11 px-5 rounded-xl shrink-0"
              >
                {isSending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <>
                    <Send className="h-4 w-4 sm:mr-1.5" />
                    <span className="hidden sm:inline">Send</span>
                  </>
                )}
              </Button>
            </div>
            <p className="text-[11px] text-slate-500 mt-1.5 px-1">
              Press <kbd className="text-slate-400">Enter</kbd> to send,{" "}
              <kbd className="text-slate-400">Shift + Enter</kbd> for a new line.
            </p>
          </form>
        </Card>
      </div>
    </div>
  );
}
