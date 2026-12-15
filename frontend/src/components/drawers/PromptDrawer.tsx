import { useEffect, useRef } from "react";

import type { FormEvent } from "react";
import {
    Sparkles,
    Send,
    PanelRightClose,
    PanelRightOpen,
    Bot,
} from "lucide-react";

interface Prompt {
    id: number;
    content: string;
    response: string | null;
    created_at: string;
}

interface PromptDrawerProps {
    prompts: Prompt[];
    prompt: string;
    onPromptChange: (value: string) => void;
    onSend: () => void;
    sending: boolean;
    open: boolean;
    onToggle: () => void;
    darkMode: boolean;
    userName: string;
    pendingConfirmation?: string | null;
    confirming?: boolean;
    onConfirm?: () => void;
    onCancel?: () => void;
}

export default function PromptDrawer({
    prompts,
    prompt,
    onPromptChange,
    onSend,
    sending,
    open,
    onToggle,
    darkMode,
    userName,
    pendingConfirmation,
    confirming = false,
    onConfirm,
    onCancel,
}: PromptDrawerProps) {
    function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        onSend();
    }

    const initials =
        userName.trim().split(/\s+/).slice(0, 2)
            .map((part) => part[0]?.toUpperCase() ?? "")
            .join("") || "U";

    const panel = darkMode
        ? "bg-[#191827] border-white/10 text-white"
        : "bg-white border-slate-200 text-slate-900";

    const muted = darkMode ? "text-slate-400" : "text-slate-500";

    const message = darkMode
        ? "bg-white/[0.06] border-white/10"
        : "bg-slate-50 border-slate-200";

    const input = darkMode
        ? "bg-[#11101d] border-white/15 text-white placeholder:text-slate-500"
        : "bg-slate-50 border-slate-200 text-slate-900 placeholder:text-slate-400";

    const messagesContainerRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const container = messagesContainerRef.current;

        if (!container || !open) return;

        container.scrollTop = container.scrollHeight;
    }, [prompts, sending, open]);

    return (
        <>
            {/* Drawer body */}
            {open && (
                <aside
                    className={`absolute right-0 top-16 bottom-0 z-20 flex w-[320px] flex-col border-l shadow-xl ${panel}`}
                >
                    <div className="flex h-[58px] shrink-0 items-center justify-between border-b border-inherit px-4">
                        <div className="flex items-center gap-3">
                            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-purple-500/15 text-purple-400">
                                <Sparkles size={18} />
                            </div>
                            <div>
                                <h2 className="text-sm font-semibold">NEXUS</h2>
                                <p className={`text-[10px] ${muted}`}>AI Assistant</p>
                            </div>
                        </div>

                        <button
                            type="button"
                            onClick={onToggle}
                            title="Collapse assistant"
                            className={`rounded-md p-2 ${muted} ${darkMode ? "hover:bg-white/10" : "hover:bg-slate-100"
                                }`}
                        >
                            <PanelRightClose size={17} />
                        </button>
                    </div>

                    <div
                        ref={messagesContainerRef}
                        className="min-h-0 flex-1 space-y-5 overflow-y-auto p-4"
                    >
                        {prompts.length === 0 ? (
                            <div className="flex h-full flex-col items-center justify-center text-center">
                                <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-purple-500/15 text-purple-400">
                                    <Sparkles size={24} />
                                </div>
                                <h3 className="text-sm font-semibold">
                                    Hello, I'm NEXUS
                                </h3>
                                <p className={`mt-2 max-w-[220px] text-xs leading-relaxed ${muted}`}>
                                    Your AI workspace assistant. Tell me what you want to organize or create.
                                </p>
                            </div>
                        ) : (
                            prompts.map((item) => (
                                <div key={item.id} className="space-y-4">
                                    {/* User message */}
                                    <div className="flex items-start justify-start gap-2">
                                        <div className="mt-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-violet-500 to-indigo-600 text-[10px] font-bold text-white">
                                            {initials}
                                        </div>

                                        <div className="min-w-0 max-w-[85%]">
                                            <p className={`mb-1 text-[11px] font-medium ${muted}`}>
                                                You
                                            </p>
                                            <div className={`rounded-xl rounded-tl-sm border p-3 text-xs leading-relaxed ${message}`}>
                                                {item.content}
                                            </div>
                                        </div>
                                    </div>

                                    {/* Nexus response */}
                                    <div className="flex items-start justify-end gap-2">
                                        <div className="min-w-0 max-w-[85%] text-right">
                                            <p className="mb-1 text-[11px] font-medium text-purple-400">
                                                NEXUS
                                            </p>
                                            <div className={`rounded-xl rounded-tr-sm border p-3 text-left text-xs leading-relaxed whitespace-pre-wrap break-words ${message}`}>
                                                {item.response ?? "Waiting for response..."}
                                            </div>
                                        </div>

                                        <div className="mt-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-purple-500/15 text-purple-400">
                                            <Bot size={15} />
                                        </div>
                                    </div>
                                </div>
                            ))
                        )}

                        {pendingConfirmation && (
                            <div className="rounded-xl border border-amber-400/40 bg-amber-50 p-3 text-slate-900 dark:bg-amber-500/10 dark:text-white">
                                <p className="mb-2 text-xs font-semibold text-amber-700 dark:text-amber-300">
                                    Confirmation required
                                </p>
                                <p className="mb-3 whitespace-pre-wrap text-xs leading-relaxed">
                                    {pendingConfirmation}
                                </p>
                                <div className="flex gap-2">
                                    <button
                                        type="button"
                                        onClick={onConfirm}
                                        disabled={confirming}
                                        className="flex-1 rounded-lg bg-violet-600 px-3 py-2 text-xs font-semibold text-white disabled:opacity-50"
                                    >
                                        {confirming ? "Processing..." : "Confirm"}
                                    </button>
                                    <button
                                        type="button"
                                        onClick={onCancel}
                                        disabled={confirming}
                                        className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold disabled:opacity-50 dark:border-white/20"
                                    >
                                        Cancel
                                    </button>
                                </div>
                            </div>
                        )}

                        {sending && (
                            <div className="flex items-center justify-end gap-2 text-xs text-purple-400">
                                NEXUS is thinking...
                                <Sparkles size={14} className="animate-pulse" />
                            </div>
                        )}
                    </div>

                    <form onSubmit={handleSubmit} className="shrink-0 border-t border-inherit p-4">
                        <div className={`rounded-xl border p-2 transition focus-within:border-purple-500/60 ${input}`}>
                            <textarea
                                value={prompt}
                                onChange={(event) => onPromptChange(event.target.value)}
                                placeholder="Ask NEXUS anything..."
                                disabled={sending || Boolean(pendingConfirmation)}
                                rows={3}
                                className="w-full resize-none bg-transparent p-2 text-xs outline-none disabled:opacity-50"
                            />

                            <div className="flex items-center justify-between px-1 pb-1">
                                <span className={`text-[10px] ${muted}`}>
                                    AI workspace assistant
                                </span>
                                <button
                                    type="submit"
                                    disabled={!prompt.trim() || sending}
                                    title="Send message"
                                    className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-r from-purple-500 to-violet-600 text-white transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40"
                                >
                                    <Send size={15} />
                                </button>
                            </div>
                        </div>

                        <p className={`mt-2 text-center text-[10px] ${muted}`}>
                            NEXUS can make mistakes. Verify important changes.
                        </p>
                    </form>
                </aside>
            )}

            {/* Persistent edge tab: always in the same place */}
            {/* Edge tab — only visible while the assistant is closed */}
            {!open && (
                <button
                    type="button"
                    onClick={onToggle}
                    title="Open NEXUS assistant"
                    aria-label="Open NEXUS assistant"
                    className={`absolute right-0 top-1/8 z-40 flex h-12 w-10 -translate-y-1/2 items-center justify-center rounded-l-xl border border-r-0 shadow-md transition ${darkMode
                        ? "border-white/10 bg-[#191827] text-slate-300 hover:bg-white/10"
                        : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                        }`}
                >
                    <PanelRightOpen size={18} />
                </button>
            )}
        </>
    );
}
