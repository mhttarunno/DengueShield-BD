import { AlertTriangle, Bot, Database, ExternalLink, History, Phone, Plus, Send, Sparkles, Trash2, User } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { Markdown } from "@/components/shared/Markdown";
import { Notice, PageHeader } from "@/components/shared";
import { Button } from "@/components/ui/button";
import { Badge, Card, CardContent, CardHeader, CardTitle, Textarea } from "@/components/ui/primitives";
import { useSuggestions } from "@/hooks/queries";
import { errorMessage } from "@/lib/api";
import { formatDateTime, formatTime } from "@/lib/format";
import { cn } from "@/lib/utils";
import { api } from "@/services/api";
import type { ChatMessage } from "@/types";

const STORE = "dsb-chat";
interface Conversation { id: string; title: string; updated: string; messages: ChatMessage[] }

const WELCOME: ChatMessage = {
  id: "welcome", role: "assistant", timestamp: new Date().toISOString(),
  content: "Hello! I'm **DengueShield AI**, a demonstration assistant. Ask me about dengue, mosquito larvae, breeding sites and prevention — or ask why a monitored site (e.g. **BS-1005**) is classified as high risk.\n\n_I provide general educational information, not medical diagnosis._",
};

const uid = () => Math.random().toString(36).slice(2, 10);

function loadConvos(): Conversation[] {
  try {
    return JSON.parse(localStorage.getItem(STORE) || "[]");
  } catch {
    return [];
  }
}

function TypingDots() {
  return (
    <div className="flex gap-1 px-1 py-2" aria-label="Assistant is typing">
      {[0, 1, 2].map((i) => (
        <motion.span key={i} className="size-2 rounded-full bg-muted-foreground/60" animate={{ y: [0, -4, 0] }} transition={{ repeat: Infinity, duration: 0.8, delay: i * 0.15 }} />
      ))}
    </div>
  );
}

/** Reveals text progressively for a typing effect. */
function TypewriterMarkdown({ text, onDone }: { text: string; onDone: () => void }) {
  const [n, setN] = useState(0);
  useEffect(() => {
    if (n >= text.length) {
      onDone();
      return;
    }
    const t = setTimeout(() => setN((x) => Math.min(text.length, x + Math.max(3, Math.round(text.length / 90)))), 12);
    return () => clearTimeout(t);
  }, [n, text, onDone]);
  return <Markdown text={text.slice(0, n)} />;
}

function MessageBubble({ m, animate, onAnimated }: { m: ChatMessage; animate: boolean; onAnimated: () => void }) {
  const mine = m.role === "user";
  return (
    <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className={cn("flex gap-3", mine && "flex-row-reverse")}>
      <span className={cn("flex size-8 shrink-0 items-center justify-center rounded-full", mine ? "bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-200" : "bg-gradient-to-br from-[#146C43] to-[#10B981] text-white")}>
        {mine ? <User className="size-4" /> : <Bot className="size-4" />}
      </span>
      <div className={cn("max-w-[85%] space-y-2 md:max-w-[75%]", mine && "items-end text-right")}>
        <div className={cn("rounded-2xl px-4 py-2.5 text-left", mine ? "rounded-tr-sm bg-primary text-primary-foreground" : "rounded-tl-sm border bg-card", m.error && "border-red-300 bg-red-50 dark:bg-red-950")}>
          {mine ? <p className="whitespace-pre-wrap text-sm">{m.content}</p> : animate ? <TypewriterMarkdown text={m.content} onDone={onAnimated} /> : <Markdown text={m.content} />}
        </div>
        {!mine && !animate && m.disclaimer && (
          <div className="flex gap-2 rounded-lg border border-amber-200 bg-amber-50 p-2.5 text-left text-xs text-amber-900 dark:border-amber-900 dark:bg-amber-950/50 dark:text-amber-200">
            <AlertTriangle className="mt-0.5 size-3.5 shrink-0" /> {m.disclaimer}
          </div>
        )}
        {!mine && !animate && !!m.sources?.length && (
          <div className="text-left text-xs">
            <p className="mb-1 font-medium text-muted-foreground">Sources & references</p>
            <div className="flex flex-wrap gap-1.5">
              {m.sources.map((s) => (
                <a key={s.url} href={s.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 rounded-full border bg-card px-2 py-0.5 hover:bg-muted">
                  {s.title} <ExternalLink className="size-3" />
                </a>
              ))}
            </div>
          </div>
        )}
        {!mine && !animate && !!m.context_used?.length && m.context_used.some((c) => !c.startsWith("knowledge_base")) && (
          <div className="flex flex-wrap gap-1 text-left">
            {m.context_used.map((c) => <Badge key={c} variant="info"><Database /> {c}</Badge>)}
          </div>
        )}
        <p className="text-[11px] text-muted-foreground">{formatTime(m.timestamp)}</p>
      </div>
    </motion.div>
  );
}

export default function AssistantPage() {
  const [convos, setConvos] = useState<Conversation[]>(loadConvos);
  const [activeId, setActiveId] = useState<string>(() => uid());
  const [messages, setMessages] = useState<ChatMessage[]>([WELCOME]);
  const [input, setInput] = useState("");
  const [pending, setPending] = useState(false);
  const [animating, setAnimating] = useState<string | null>(null);
  const [followUps, setFollowUps] = useState<string[]>([]);
  const { data: suggestions } = useSuggestions();
  const scrollRef = useRef<HTMLDivElement>(null);

  // Scroll only the chat pane (scrollIntoView would also scroll the page).
  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
  }, [messages, pending, animating]);

  // Persist the active conversation locally (placeholder for server-side history).
  useEffect(() => {
    if (messages.length <= 1) return;
    setConvos((cs) => {
      const title = messages.find((m) => m.role === "user")?.content.slice(0, 48) ?? "Conversation";
      const next = [{ id: activeId, title, updated: new Date().toISOString(), messages }, ...cs.filter((c) => c.id !== activeId)].slice(0, 12);
      localStorage.setItem(STORE, JSON.stringify(next));
      return next;
    });
  }, [messages, activeId]);

  const send = async (text: string) => {
    const content = text.trim();
    if (!content || pending) return;
    const user: ChatMessage = { id: uid(), role: "user", content, timestamp: new Date().toISOString() };
    const history = messages.filter((m) => m.id !== "welcome").map((m) => ({ role: m.role, content: m.content }));
    setMessages((ms) => [...ms, user]);
    setInput("");
    setPending(true);
    try {
      const [res] = await Promise.all([api.chat(content, history), new Promise((r) => setTimeout(r, 650))]);
      const reply: ChatMessage = {
        id: uid(), role: "assistant", content: res.reply, timestamp: res.timestamp,
        sources: res.sources, disclaimer: res.disclaimer, context_used: res.context_used,
      };
      setAnimating(reply.id);
      setMessages((ms) => [...ms, reply]);
      setFollowUps(res.suggestions);
    } catch (e) {
      setMessages((ms) => [...ms, { id: uid(), role: "assistant", content: `Sorry, I couldn't respond: ${errorMessage(e)}`, timestamp: new Date().toISOString(), error: true }]);
    } finally {
      setPending(false);
    }
  };

  const newChat = () => {
    setActiveId(uid());
    setMessages([WELCOME]);
    setFollowUps([]);
  };
  const clearAll = () => {
    localStorage.removeItem(STORE);
    setConvos([]);
    newChat();
  };
  const open = (c: Conversation) => {
    setActiveId(c.id);
    setMessages(c.messages);
    setAnimating(null);
  };

  const chips = followUps.length ? followUps : (suggestions ?? []).slice(0, 6);

  return (
    <>
      <PageHeader
        title="DengueShield AI Health Assistant"
        description="Ask questions about dengue and mosquito prevention. Answers come from a curated mock knowledge base and live demo data; an LLM + RAG pipeline will be connected later."
        actions={<><Button variant="outline" onClick={newChat}><Plus /> New chat</Button><Button variant="ghost" onClick={clearAll}><Trash2 /> Clear history</Button></>}
      />
      <div className="grid gap-6 xl:grid-cols-[1fr_320px]">
        <Card className="flex h-[calc(100vh-13rem)] min-h-[520px] flex-col">
          <div ref={scrollRef} className="flex-1 space-y-5 overflow-y-auto p-4 md:p-6 scroll-thin">
            {messages.map((m) => (
              <MessageBubble key={m.id} m={m} animate={animating === m.id} onAnimated={() => setAnimating(null)} />
            ))}
            {pending && (
              <div className="flex gap-3">
                <span className="flex size-8 items-center justify-center rounded-full bg-gradient-to-br from-[#146C43] to-[#10B981] text-white"><Bot className="size-4" /></span>
                <div className="rounded-2xl rounded-tl-sm border bg-card px-3"><TypingDots /></div>
              </div>
            )}
          </div>
          <div className="border-t p-3 md:p-4">
            <AnimatePresence>
              {!pending && (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="mb-3 flex gap-2 overflow-x-auto pb-1 scroll-thin">
                  {chips.map((s) => (
                    <button key={s} onClick={() => send(s)} className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-full border bg-background px-3 py-1 text-xs hover:border-primary/40 hover:bg-accent">
                      <Sparkles className="size-3 text-primary" /> {s}
                    </button>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
            <form className="flex items-end gap-2" onSubmit={(e) => { e.preventDefault(); send(input); }}>
              <Textarea
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(input); } }}
                placeholder="Ask about dengue, larvae, breeding sites… (Enter to send, Shift+Enter for a new line)"
                className="max-h-40 min-h-11 resize-none"
                rows={1}
                maxLength={1000}
                aria-label="Message"
              />
              <Button type="submit" size="icon" className="size-11 shrink-0" disabled={!input.trim() || pending} aria-label="Send"><Send /></Button>
            </form>
          </div>
        </Card>

        <div className="space-y-4">
          <Card className="border-red-200 dark:border-red-900">
            <CardHeader><CardTitle className="flex items-center gap-2 text-red-700 dark:text-red-300"><AlertTriangle className="size-4" /> Emergency warning signs</CardTitle></CardHeader>
            <CardContent className="space-y-2 text-sm">
              <p className="text-muted-foreground">Seek hospital care immediately for:</p>
              <ul className="list-disc space-y-0.5 pl-4 text-muted-foreground">
                <li>Severe abdominal pain or persistent vomiting</li>
                <li>Bleeding gums or nose; blood in vomit or stool</li>
                <li>Rapid breathing, restlessness or extreme tiredness</li>
                <li>Pale, cold or clammy skin</li>
              </ul>
              <div className="flex flex-col gap-1 rounded-lg bg-red-50 p-2.5 text-xs dark:bg-red-950/50">
                <span className="flex items-center gap-1.5"><Phone className="size-3.5" /> National health helpline: <b>16263</b></span>
                <span className="flex items-center gap-1.5"><Phone className="size-3.5" /> Emergency services: <b>999</b></span>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader><CardTitle className="flex items-center gap-2"><History className="size-4" /> Conversation history</CardTitle></CardHeader>
            <CardContent className="space-y-1">
              {convos.length === 0 ? <p className="text-sm text-muted-foreground">Your conversations are saved locally in this browser.</p> : convos.map((c) => (
                <button key={c.id} onClick={() => open(c)} className={cn("w-full cursor-pointer rounded-md px-2 py-1.5 text-left hover:bg-muted", c.id === activeId && "bg-accent")}>
                  <p className="truncate text-sm">{c.title}</p>
                  <p className="text-[11px] text-muted-foreground">{formatDateTime(c.updated)}</p>
                </button>
              ))}
            </CardContent>
          </Card>
          <Card>
            <CardHeader><CardTitle className="flex items-center gap-2"><Database className="size-4" /> Context the assistant can use</CardTitle></CardHeader>
            <CardContent className="space-y-1.5 text-sm text-muted-foreground">
              <p>✅ Breeding-site records & risk factors</p>
              <p>✅ Live sensor readings by device</p>
              <p>✅ Unread alerts by area</p>
              <p>⏳ Historical trends, geographic risk (with LLM + RAG)</p>
              <Notice tone="blue"><span className="text-xs">Try: “Why is site BS-1008 classified as high risk?” or “Show readings for DSB-DHK-005”.</span></Notice>
            </CardContent>
          </Card>
        </div>
      </div>
    </>
  );
}
