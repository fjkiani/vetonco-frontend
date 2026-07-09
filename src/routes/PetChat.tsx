import { useState, useRef, useEffect, useCallback } from "react";
import { useParams } from "react-router-dom";
import { useAuth } from "@clerk/clerk-react";
import {
  Send, Bot, User, AlertTriangle, CheckCircle,
  ChevronDown, ChevronUp, Loader2, BookOpen, Lock,
} from "lucide-react";
import { useStore } from "../lib/store";
import { API_BASE } from "../lib/api";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  citations?: Array<{ citation: string; drug: string; bm25_score: number }>;
  timestamp: Date;
}

interface RagCitation {
  citation: string;
  drug: string;
  bm25_score: number;
}

// ---------------------------------------------------------------------------
// Parse RAG citations out of streamed content
// ---------------------------------------------------------------------------

function parseStreamContent(raw: string): { text: string; citations: RagCitation[] } {
  const citationMatch = raw.match(/__RAG_CITATIONS__(.+?)__END_CITATIONS__/s);
  const citations: RagCitation[] = citationMatch
    ? JSON.parse(citationMatch[1])
    : [];
  const text = raw.replace(/__RAG_CITATIONS__.+?__END_CITATIONS__/s, "").trim();
  return { text, citations };
}

// ---------------------------------------------------------------------------
// Suggested prompts
// ---------------------------------------------------------------------------

const SUGGESTED_PROMPTS = [
  "Why is toceranib ranked first for this patient?",
  "What is the evidence for toceranib in BRAF V595E+ TCC?",
  "Why are the other drugs quarantined?",
  "What monitoring should I prioritize given the creatinine level?",
  "Explain the feasibility gate for toceranib.",
];

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export function PetChat() {
  const { id: petId } = useParams<{ id: string }>();
  const { getToken } = useAuth();
  const pets = useStore((s) => s.pets);
  const pet = pets.find((p) => p.id === petId);

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [streaming, setStreaming] = useState(false);
  const [contextOpen, setContextOpen] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const abortRef = useRef<AbortController | null>(null);

  // Scroll to bottom on new messages
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const sendMessage = useCallback(async (text: string) => {
    if (!text.trim() || streaming || !petId) return;
    setError(null);

    const userMsg: ChatMessage = {
      id: crypto.randomUUID(),
      role: "user",
      content: text.trim(),
      timestamp: new Date(),
    };
    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setStreaming(true);

    // Placeholder assistant message
    const assistantId = crypto.randomUUID();
    setMessages((prev) => [
      ...prev,
      { id: assistantId, role: "assistant", content: "", citations: [], timestamp: new Date() },
    ]);

    try {
      const token = await getToken();

      // Build pet context for backend
      const petContext = pet
        ? {
            pet_name: pet.name,
            breed: pet.breed,
            weight_kg: pet.weight_kg,
            braf_status: pet.braf_status,
            creatinine_mg_dl: pet.creatinine_mg_dl ?? null,
            subtype:
              pet.braf_status === "positive"
                ? "BRAF-mutant TCC"
                : pet.msh2_loss
                ? "MMR-deficient TCC"
                : "TCC-NOS",
            top_drugs: [],       // backend will use its own scoring
            quarantined_drugs: [],
            monitoring_alerts: [],
          }
        : {};

      abortRef.current = new AbortController();

      const res = await fetch(`${API_BASE}/api/canine/chat/${petId}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ message: text.trim(), pet_context: petContext }),
        signal: abortRef.current.signal,
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({ detail: res.statusText }));
        throw new Error(err.detail || `API error ${res.status}`);
      }

      const reader = res.body?.getReader();
      if (!reader) throw new Error("No response body");

      const decoder = new TextDecoder();
      let accumulated = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        accumulated += decoder.decode(value, { stream: true });

        // Update message content in real time
        const { text: displayText, citations } = parseStreamContent(accumulated);
        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantId
              ? { ...m, content: displayText, citations }
              : m
          )
        );
      }

      // Final parse with citations
      const { text: finalText, citations: finalCitations } = parseStreamContent(accumulated);
      setMessages((prev) =>
        prev.map((m) =>
          m.id === assistantId
            ? { ...m, content: finalText, citations: finalCitations }
            : m
        )
      );
    } catch (err: unknown) {
      if (err instanceof Error && err.name === "AbortError") return;
      const msg = err instanceof Error ? err.message : "Unknown error";
      setError(msg);
      setMessages((prev) =>
        prev.map((m) =>
          m.id === assistantId
            ? { ...m, content: `Error: ${msg}` }
            : m
        )
      );
    } finally {
      setStreaming(false);
      abortRef.current = null;
      inputRef.current?.focus();
    }
  }, [streaming, petId, pet, getToken]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage(input);
    }
  };

  if (!pet) {
    return (
      <div className="flex items-center justify-center h-64 text-gray-400">
        <AlertTriangle className="h-5 w-5 mr-2" />
        Patient not found.
      </div>
    );
  }

  return (
    <div className="flex h-[calc(100vh-5rem)] gap-4">

      {/* ── Chat panel ──────────────────────────────────────────────────── */}
      <div className="flex-1 flex flex-col min-w-0 bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">

        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100 bg-gray-50">
          <div className="flex items-center gap-3">
            <div className="h-8 w-8 rounded-lg bg-blue-600 flex items-center justify-center">
              <Bot className="h-4 w-4 text-white" />
            </div>
            <div>
              <div className="font-semibold text-gray-900 text-sm">VetOnco Assistant</div>
              <div className="text-xs text-gray-500">
                {pet.name} · {pet.breed} · {pet.braf_status === "positive" ? "BRAF V595E+" : pet.braf_status === "negative" ? "BRAF WT" : "BRAF Unknown"}
              </div>
            </div>
          </div>
          <div className="flex items-center gap-1.5 text-xs text-amber-600 bg-amber-50 border border-amber-200 rounded-full px-3 py-1">
            <Lock className="h-3 w-3" />
            No LLM arithmetic
          </div>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
          {messages.length === 0 && (
            <div className="flex flex-col items-center justify-center h-full text-center py-12">
              <div className="h-12 w-12 rounded-xl bg-blue-50 border border-blue-100 flex items-center justify-center mb-4">
                <Bot className="h-6 w-6 text-blue-500" />
              </div>
              <h3 className="font-semibold text-gray-800 mb-2">Ask about {pet.name}'s treatment</h3>
              <p className="text-sm text-gray-500 max-w-sm mb-6">
                I can explain drug rankings, quarantine reasons, monitoring priorities,
                and literature evidence. I cannot calculate doses or PK values.
              </p>
              <div className="flex flex-col gap-2 w-full max-w-sm">
                {SUGGESTED_PROMPTS.map((prompt) => (
                  <button
                    key={prompt}
                    onClick={() => sendMessage(prompt)}
                    className="text-left text-sm text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-lg px-4 py-2.5 transition-colors"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            </div>
          )}

          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex gap-3 ${msg.role === "user" ? "flex-row-reverse" : "flex-row"}`}
            >
              {/* Avatar */}
              <div className={`h-7 w-7 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5 ${
                msg.role === "user"
                  ? "bg-gray-200"
                  : "bg-blue-600"
              }`}>
                {msg.role === "user"
                  ? <User className="h-3.5 w-3.5 text-gray-600" />
                  : <Bot className="h-3.5 w-3.5 text-white" />
                }
              </div>

              {/* Bubble */}
              <div className={`max-w-[75%] ${msg.role === "user" ? "items-end" : "items-start"} flex flex-col gap-1`}>
                <div className={`rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                  msg.role === "user"
                    ? "bg-blue-600 text-white rounded-tr-sm"
                    : "bg-gray-100 text-gray-800 rounded-tl-sm"
                }`}>
                  {msg.content || (
                    <span className="flex items-center gap-2 text-gray-400">
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      Thinking...
                    </span>
                  )}
                </div>

                {/* RAG citations */}
                {msg.citations && msg.citations.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 mt-1">
                    {msg.citations.map((c) => (
                      <div
                        key={c.citation}
                        className="flex items-center gap-1 text-xs text-blue-700 bg-blue-50 border border-blue-200 rounded-full px-2.5 py-0.5"
                      >
                        <BookOpen className="h-3 w-3" />
                        {c.citation}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ))}

          {error && (
            <div className="flex items-center gap-2 text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg px-4 py-3">
              <AlertTriangle className="h-4 w-4 flex-shrink-0" />
              {error}
            </div>
          )}

          <div ref={bottomRef} />
        </div>

        {/* Input */}
        <div className="border-t border-gray-100 px-4 py-3 bg-gray-50">
          <div className="flex items-end gap-3">
            <textarea
              ref={inputRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Ask about drug rankings, quarantine reasons, or monitoring..."
              rows={1}
              disabled={streaming}
              className="flex-1 resize-none rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent disabled:opacity-50 max-h-32 overflow-y-auto"
              style={{ minHeight: "44px" }}
            />
            <button
              onClick={() => sendMessage(input)}
              disabled={!input.trim() || streaming}
              className="h-11 w-11 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center transition-colors flex-shrink-0"
            >
              {streaming
                ? <Loader2 className="h-4 w-4 text-white animate-spin" />
                : <Send className="h-4 w-4 text-white" />
              }
            </button>
          </div>
          <div className="mt-2 text-xs text-gray-400 text-center">
            Press Enter to send · Shift+Enter for new line · The assistant cannot calculate doses or PK values
          </div>
        </div>
      </div>

      {/* ── Context panel ───────────────────────────────────────────────── */}
      <div className="w-72 flex-shrink-0 flex flex-col gap-3">

        {/* Patient card */}
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
          <button
            onClick={() => setContextOpen((v) => !v)}
            className="w-full flex items-center justify-between px-4 py-3 text-sm font-semibold text-gray-700 hover:bg-gray-50 transition-colors"
          >
            <span>Patient Context</span>
            {contextOpen ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
          </button>

          {contextOpen && (
            <div className="px-4 pb-4 space-y-3 border-t border-gray-100">
              <div className="pt-3 space-y-2">
                {[
                  { label: "Name", value: pet.name },
                  { label: "Breed", value: pet.breed },
                  { label: "Weight", value: `${pet.weight_kg} kg` },
                  {
                    label: "BRAF",
                    value: pet.braf_status === "positive" ? "V595E+" : pet.braf_status === "negative" ? "WT" : "Unknown",
                    highlight: pet.braf_status === "positive" ? "text-amber-600" : undefined,
                  },
                  pet.creatinine_mg_dl
                    ? { label: "Creatinine", value: `${pet.creatinine_mg_dl} mg/dL`, highlight: pet.creatinine_mg_dl > 1.5 ? "text-red-600" : undefined }
                    : null,
                  pet.msh2_loss ? { label: "MSH2", value: "Loss detected", highlight: "text-amber-600" } : null,
                ].filter(Boolean).map((row) => row && (
                  <div key={row.label} className="flex justify-between text-xs">
                    <span className="text-gray-500">{row.label}</span>
                    <span className={`font-medium ${row.highlight ?? "text-gray-800"}`}>{row.value}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Verified drug */}
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-4">
          <div className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3">
            Verified Drug
          </div>
          <div className="flex items-center gap-2 mb-2">
            <CheckCircle className="h-4 w-4 text-emerald-500 flex-shrink-0" />
            <span className="font-semibold text-gray-900 text-sm">Toceranib</span>
          </div>
          <div className="space-y-1 text-xs text-gray-500">
            <div className="flex justify-between">
              <span>ORR</span>
              <span className="font-medium text-gray-700">26% (Bernabe 2013)</span>
            </div>
            <div className="flex justify-between">
              <span>PK status</span>
              <span className="font-medium text-emerald-600">VERIFIED</span>
            </div>
            <div className="flex justify-between">
              <span>Gap ratio</span>
              <span className="font-medium text-gray-700">0.65× PASS</span>
            </div>
            <div className="flex justify-between">
              <span>Dose</span>
              <span className="font-medium text-gray-700">2.75 mg/kg q48h PO</span>
            </div>
          </div>
        </div>

        {/* Quarantine notice */}
        <div className="bg-amber-50 rounded-xl border border-amber-200 p-4">
          <div className="flex items-center gap-2 mb-2">
            <Lock className="h-3.5 w-3.5 text-amber-600" />
            <span className="text-xs font-semibold text-amber-700">6 Drugs Quarantined</span>
          </div>
          <p className="text-xs text-amber-600 leading-relaxed">
            Mitoxantrone, piroxicam, vinblastine, carboplatin, gemcitabine, and trametinib
            are quarantined pending primary canine PK sourcing.
          </p>
        </div>

        {/* Straitjacket notice */}
        <div className="bg-gray-50 rounded-xl border border-gray-200 p-4">
          <div className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">
            Assistant Rules
          </div>
          <ul className="space-y-1.5 text-xs text-gray-500">
            <li className="flex items-start gap-1.5">
              <span className="text-red-400 mt-0.5">✕</span>
              Cannot calculate doses or PK values
            </li>
            <li className="flex items-start gap-1.5">
              <span className="text-red-400 mt-0.5">✕</span>
              Cannot override quarantine decisions
            </li>
            <li className="flex items-start gap-1.5">
              <span className="text-emerald-500 mt-0.5">✓</span>
              Cites literature by PMID
            </li>
            <li className="flex items-start gap-1.5">
              <span className="text-emerald-500 mt-0.5">✓</span>
              Explains rankings and quarantine reasons
            </li>
          </ul>
        </div>
      </div>
    </div>
  );
}
