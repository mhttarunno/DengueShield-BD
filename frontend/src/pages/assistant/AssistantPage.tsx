import { AlertTriangle, Bot, Database, ExternalLink, History, Languages, Plus, Send, Sparkles, Trash2, User } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { Markdown } from "@/components/shared/Markdown";
import { ConfirmDialog, EmergencyCard, Notice, PageHeader } from "@/components/shared";
import { Button } from "@/components/ui/button";
import { Badge, Card, CardContent, CardHeader, CardTitle, Textarea } from "@/components/ui/primitives";
import { useSuggestions } from "@/hooks/queries";
import { errorMessage } from "@/lib/api";
import { formatDateTime, formatTime } from "@/lib/format";
import { useTranslation } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { api } from "@/services/api";
import type { ChatMessage } from "@/types";

const STORE = "dsb-chat";
interface Conversation { id: string; title: string; updated: string; messages: ChatMessage[] }

/** The welcome bubble is rendered from the active language (its stored content is ignored). */
const WELCOME: ChatMessage = { id: "welcome", role: "assistant", timestamp: new Date().toISOString(), content: "" };

const uid = () => Math.random().toString(36).slice(2, 10);

function loadConvos(): Conversation[] {
  try {
    return JSON.parse(localStorage.getItem(STORE) || "[]");
  } catch {
    return [];
  }
}

function TypingDots() {
  const { t } = useTranslation();
  return (
    <div className="flex gap-1 px-1 py-2" aria-label={t("assistant.typing")}>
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
  const { t, digits } = useTranslation();
  const content = m.id === "welcome" ? t("assistant.welcome") : m.content;
  return (
    <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className={cn("flex gap-3", mine && "flex-row-reverse")}>
      <span className={cn("flex size-8 shrink-0 items-center justify-center rounded-full", mine ? "bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-200" : "bg-brand text-white")}>
        {mine ? <User className="size-4" /> : <Bot className="size-4" />}
      </span>
      <div className={cn("max-w-[85%] space-y-2 md:max-w-[75%]", mine && "items-end text-right")}>
        <div className={cn("rounded-2xl px-4 py-2.5 text-left", mine ? "rounded-tr-sm bg-brand text-primary-foreground shadow-[0_4px_14px_-8px_rgba(15,81,50,0.6)]" : "rounded-tl-sm border bg-card", m.error && "border-red-300 bg-red-50 dark:bg-red-950")}>
          {mine ? <p className="whitespace-pre-wrap text-sm">{content}</p> : animate ? <TypewriterMarkdown text={content} onDone={onAnimated} /> : <Markdown text={content} />}
        </div>
        {!mine && !animate && m.disclaimer && (
          <div className="flex gap-2 rounded-lg border border-amber-200 bg-amber-50 p-2.5 text-left text-xs text-amber-900 dark:border-amber-900 dark:bg-amber-950/50 dark:text-amber-200">
            <AlertTriangle className="mt-0.5 size-3.5 shrink-0" /> {m.disclaimer}
          </div>
        )}
        {!mine && !animate && !!m.sources?.length && (
          <div className="text-left text-xs">
            <p className="mb-1 font-medium text-muted-foreground">{t("assistant.sources")}</p>
            <div className="flex flex-wrap gap-1.5">
              {m.sources.map((s) => (
                <a key={s.url} href={s.url} target="_blank" rel="noreferrer" className="touch-hit inline-flex items-center gap-1 rounded-full border bg-card px-2 py-0.5 hover:bg-muted">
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
        <p className="text-[11px] text-muted-foreground">{digits(formatTime(m.timestamp))}</p>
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
  const { t, lang, locale } = useTranslation();
  const [confirmClear, setConfirmClear] = useState(false);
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
      const [res] = await Promise.all([api.chat(content, history, lang), new Promise((r) => setTimeout(r, 650))]);
      const reply: ChatMessage = {
        id: uid(), role: "assistant", content: res.reply, timestamp: res.timestamp,
        sources: res.sources, disclaimer: res.disclaimer, context_used: res.context_used,
      };
      setAnimating(reply.id);
      setMessages((ms) => [...ms, reply]);
      setFollowUps(res.suggestions);
    } catch (e) {
      setMessages((ms) => [...ms, { id: uid(), role: "assistant", content: t("assistant.error", { error: errorMessage(e) }), timestamp: new Date().toISOString(), error: true }]);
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
        title={t("assistant.title")}
        description={t("assistant.description")}
        actions={<><Button variant="outline" onClick={newChat}><Plus /> {t("assistant.newChat")}</Button><Button variant="ghost" onClick={() => setConfirmClear(true)} disabled={convos.length === 0}><Trash2 /> {t("assistant.clear")}</Button></>}
      />
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_320px]">
        <Card className="flex h-[calc(100vh-13rem)] min-h-[520px] flex-col">
          <div ref={scrollRef} className="flex-1 space-y-5 overflow-y-auto p-4 md:p-6 scroll-thin">
            {messages.map((m) => (
              <MessageBubble key={m.id} m={m} animate={animating === m.id} onAnimated={() => setAnimating(null)} />
            ))}
            {pending && (
              <div className="flex gap-3">
                <span className="flex size-8 items-center justify-center rounded-full bg-brand text-white"><Bot className="size-4" /></span>
                <div className="rounded-2xl rounded-tl-sm border bg-card px-3"><TypingDots /></div>
              </div>
            )}
          </div>
          <div className="border-t p-3 md:p-4">
            <AnimatePresence>
              {!pending && (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="mb-3 flex gap-2 overflow-x-auto pb-1 scroll-thin">
                  {chips.map((s) => (
                    <button key={s} onClick={() => send(s)} className="touch-hit inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-full border bg-background px-3 py-1 text-xs pointer-coarse:py-2 hover:border-primary/40 hover:bg-accent">
                      <Sparkles className="size-3 text-primary" /> {s}
                    </button>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
            <p className="mb-1.5 flex items-center gap-1 text-[11px] text-muted-foreground"><Languages className="size-3" /> {t("assistant.replyLanguage")}</p>
            <form className="flex items-end gap-2" onSubmit={(e) => { e.preventDefault(); send(input); }}>
              <Textarea
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(input); } }}
                placeholder={t("assistant.placeholder")}
                className="max-h-40 min-h-11 resize-none"
                rows={1}
                maxLength={1000}
                aria-label={t("assistant.message")}
              />
              <Button type="submit" size="icon" className="size-11 shrink-0" disabled={!input.trim() || pending} aria-label={t("assistant.send")}><Send /></Button>
            </form>
          </div>
        </Card>

        <div className="space-y-4">
          <EmergencyCard />
          <Card>
            <CardHeader><CardTitle className="flex items-center gap-2"><History className="size-4" /> {t("assistant.history")}</CardTitle></CardHeader>
            <CardContent className="space-y-1">
              {convos.length === 0 ? <p className="text-sm text-muted-foreground">{t("assistant.historyEmpty")}</p> : convos.map((c) => (
                <button key={c.id} onClick={() => open(c)} className={cn("w-full cursor-pointer rounded-md px-2 py-1.5 text-left hover:bg-muted", c.id === activeId && "bg-accent")}>
                  <p className="truncate text-sm">{c.title}</p>
                  <p className="text-[11px] text-muted-foreground">{formatDateTime(c.updated, locale)}</p>
                </button>
              ))}
            </CardContent>
          </Card>
          <Card>
            <CardHeader><CardTitle className="flex items-center gap-2"><Database className="size-4" /> {t("assistant.context")}</CardTitle></CardHeader>
            <CardContent className="space-y-1.5 text-sm text-muted-foreground">
              <p>✅ {t("assistant.ctx1")}</p>
              <p>✅ {t("assistant.ctx2")}</p>
              <p>✅ {t("assistant.ctx3")}</p>
              <p>⏳ {t("assistant.ctx4")}</p>
              <Notice tone="blue"><span className="text-xs">{t("assistant.tryHint")}</span></Notice>
            </CardContent>
          </Card>
        </div>
      </div>
      <ConfirmDialog open={confirmClear} onOpenChange={setConfirmClear} title={t("assistant.clearTitle")} description={t("assistant.clearDesc")}
        confirmLabel={t("assistant.clear")} onConfirm={clearAll} />
    </>
  );
}
