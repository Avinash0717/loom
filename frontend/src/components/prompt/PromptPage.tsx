
import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import { Sparkles, Send, Sun, Moon } from "lucide-react";

import HistoryDrawer from "../drawers/HistoryDrawer";

import { logout } from "../../services/authApi";
import { createCanvas } from "../../services/canvasApi";

import type { CanvasResponse } from "../../services/canvasApi";

interface PromptPageProps {
    onSend: (canvas: CanvasResponse) => void;
    onLogout: () => void;
    onSelectCanvas: (canvasId: number) => void;
    userName: string;
}

const suggestions = [
    "Plan a project",
    "Organize my study",
    "Manage inventory",
    "Create a schedule",
];

export default function PromptPage({
    onSend,
    onLogout,
    userName = "Account",
    // canvases,
    // currentCanvasId,
    onSelectCanvas,
}: PromptPageProps) {
    const [prompt, setPrompt] = useState("");
    const [isLoading, setIsLoading] = useState(false);

    const [isDark, setIsDark] = useState(() => {
        if (typeof window === "undefined") return true;

        const savedTheme = localStorage.getItem("nexus_theme");

        if (savedTheme) {
            return savedTheme === "dark";
        }

        return document.documentElement.classList.contains("dark");
    });

    const textareaRef = useRef<HTMLTextAreaElement>(null);

    useEffect(() => {
        document.documentElement.classList.toggle("dark", isDark);
        localStorage.setItem("nexus_theme", isDark ? "dark" : "light");
    }, [isDark]);

    function toggleTheme() {
        setIsDark((previous) => !previous);
    }

    async function handleLogout() {
        try {
            await logout();
        } catch (error) {
            console.error("Logout failed:", error);
        } finally {
            localStorage.removeItem("loom_token");
            onLogout();
        }
    }

    async function handleSend(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();

        const trimmedPrompt = prompt.trim();

        if (!trimmedPrompt || isLoading) return;

        try {
            setIsLoading(true);

            const canvas = await createCanvas(trimmedPrompt);
            onSend(canvas);
        } catch (error) {
            console.error("Failed to create canvas:", error);
        } finally {
            setIsLoading(false);
        }
    }

    function selectSuggestion(suggestion: string) {
        setPrompt(suggestion);
        textareaRef.current?.focus();
    }

    return (
        <div className="flex min-h-screen bg-[#f7f6fc] text-slate-900 transition-colors duration-300 dark:bg-[#11101e] dark:text-white">

            {/* History Drawer */}
            <HistoryDrawer
                userName={userName}
                onSelectCanvas={onSelectCanvas}
                onLogout={onLogout}
            />

            {/* Main Content */}
            <main className="relative flex min-h-screen min-w-0 flex-1 flex-col overflow-hidden">

                {/* Ambient Background */}
                <div className="pointer-events-none absolute inset-0 overflow-hidden">
                    <div className="absolute -top-48 left-1/2 h-[450px] w-[700px] -translate-x-1/2 rounded-full bg-violet-400/10 blur-[120px] dark:bg-violet-600/15" />

                    <div className="absolute -bottom-72 left-1/2 h-[400px] w-[800px] -translate-x-1/2 rounded-full bg-indigo-400/10 blur-[120px] dark:bg-indigo-600/20" />
                </div>

                {/* Header */}
                <header className="relative z-10 flex h-[65px] shrink-0 items-center justify-end border-b border-slate-200/70 px-5 sm:px-8 dark:border-white/10">
                    {/* <div className="text-sm text-slate-500 dark:text-slate-400">
                        Home
                    </div> */}

                    <button
                        type="button"
                        onClick={toggleTheme}
                        title={isDark ? "Switch to light mode" : "Switch to dark mode"}
                        aria-label={
                            isDark ? "Switch to light mode" : "Switch to dark mode"
                        }
                        className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-100 dark:border-white/10 dark:bg-white/5 dark:text-amber-300 dark:hover:bg-white/10"
                    >
                        {isDark ? <Sun size={19} /> : <Moon size={19} />}
                    </button>
                </header>

                {/* Hero Section */}
                <section className="relative z-10 flex flex-1 items-center justify-center px-5 py-16 sm:px-8">
                    <div className="w-full max-w-[760px]">

                        {/* Heading */}
                        <div className="mb-10 text-center">
                            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-violet-200 bg-violet-50 px-4 py-2 text-xs font-semibold text-violet-700 dark:border-violet-400/20 dark:bg-violet-500/10 dark:text-violet-300">
                                <Sparkles size={14} />
                                Your AI-powered workspace
                            </div>

                            <h1 className="mb-4 text-4xl font-bold tracking-tight sm:text-5xl md:text-6xl">
                                Project{" "}
                                <span className="bg-gradient-to-r from-violet-500 via-purple-500 to-indigo-500 bg-clip-text text-transparent">
                                    NEXUS
                                </span>
                            </h1>

                            <h2 className="mb-3 text-lg font-semibold text-slate-700 dark:text-slate-200 sm:text-xl">
                                Turn ideas into organized workspaces
                            </h2>

                            <p className="mx-auto max-w-xl text-sm leading-6 text-slate-500 dark:text-slate-400 sm:text-base">
                                Bring your ideas to life with interactive
                                tools and a flexible canvas. Describe what
                                you want to create and get started.
                            </p>
                        </div>

                        {/* Prompt Input */}
                        <form onSubmit={handleSend}>
                            <div className="group rounded-2xl border border-violet-300 bg-white p-3 shadow-[0_10px_50px_rgba(124,58,237,0.08)] transition focus-within:border-violet-500 focus-within:shadow-[0_10px_50px_rgba(124,58,237,0.16)] dark:border-violet-400/40 dark:bg-[#1b192d] dark:shadow-[0_10px_60px_rgba(124,58,237,0.12)] dark:focus-within:border-violet-400">

                                <div className="flex items-start gap-3 px-2 pt-2">
                                    <Sparkles
                                        size={19}
                                        className="mt-1 shrink-0 text-violet-500"
                                    />

                                    <textarea
                                        ref={textareaRef}
                                        value={prompt}
                                        onChange={(event) =>
                                            setPrompt(event.target.value)
                                        }
                                        onKeyDown={(event) => {
                                            if (
                                                event.key === "Enter" &&
                                                !event.shiftKey
                                            ) {
                                                event.preventDefault();
                                                event.currentTarget.form?.requestSubmit();
                                            }
                                        }}
                                        placeholder="What do you want to create?"
                                        rows={3}
                                        className="min-h-[105px] w-full resize-none bg-transparent text-sm leading-6 text-slate-800 outline-none placeholder:text-slate-400 dark:text-white dark:placeholder:text-slate-500"
                                    />
                                </div>

                                <div className="mt-2 flex items-center justify-between border-t border-slate-100 pt-3 dark:border-white/10">
                                    <p className="hidden pl-2 text-xs text-slate-400 sm:block">
                                        Describe your idea to get started
                                    </p>

                                    <button
                                        type="submit"
                                        disabled={!prompt.trim() || isLoading}
                                        className="ml-auto flex items-center gap-2 rounded-xl bg-gradient-to-r from-violet-500 to-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-md shadow-violet-500/20 transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40"
                                    >
                                        {isLoading ? "Creating..." : "Create"}
                                        <Send size={16} />
                                    </button>
                                </div>
                            </div>
                        </form>

                        {/* Prompt Suggestions */}
                        <div className="mt-6 flex flex-wrap justify-center gap-2">
                            {suggestions.map((suggestion) => (
                                <button
                                    key={suggestion}
                                    type="button"
                                    onClick={() => {
                                        setPrompt(suggestion);
                                        textareaRef.current?.focus();
                                    }}
                                    className="rounded-full border border-slate-200 bg-white/80 px-4 py-2 text-xs font-medium text-slate-600 transition hover:border-violet-300 hover:bg-violet-50 hover:text-violet-700 dark:border-white/10 dark:bg-white/5 dark:text-slate-300 dark:hover:border-violet-400/40 dark:hover:bg-violet-500/10 dark:hover:text-violet-300"
                                >
                                    {suggestion}
                                </button>
                            ))}
                        </div>
                    </div>
                </section>
            </main>
        </div>
    );
}
