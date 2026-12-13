
import type { ReactNode, InputHTMLAttributes, TextareaHTMLAttributes, SelectHTMLAttributes } from "react";
import { MoreHorizontal, Trash2 } from "lucide-react";

interface ToolFrameProps {
    children: ReactNode;
    className?: string;
}

export function ToolFrame({ children, className = "" }: ToolFrameProps) {
    return (
        <section className={`w-[360px] max-w-[calc(100vw-32px)] overflow-hidden rounded-2xl border border-slate-200 bg-white text-slate-900 shadow-xl shadow-slate-900/5 transition-colors dark:border-white/10 dark:bg-[#191827] dark:text-slate-100 dark:shadow-black/20 ${className}`}>
            {children}
        </section>
    );
}

interface ToolHeaderProps {
    title: string;
    description: string;
    icon: ReactNode;
    onDelete: () => void;
    deleting?: boolean;
}

export function ToolHeader({
    title,
    description,
    icon,
    onDelete,
    deleting = false,
}: ToolHeaderProps) {
    return (
        <header className="flex items-center gap-3 border-b border-slate-200 px-4 py-3 dark:border-white/10">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-violet-100 text-violet-700 dark:bg-violet-500/15 dark:text-violet-300">
                {icon}
            </div>

            <div className="min-w-0 flex-1">
                <h2 className="text-sm font-semibold">{title}</h2>
                <p className="mt-0.5 truncate text-[11px] text-slate-500 dark:text-slate-400">
                    {description}
                </p>
            </div>

            <button
                type="button"
                onClick={onDelete}
                disabled={deleting}
                title="Delete tool from canvas"
                aria-label="Delete tool from canvas"
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-400 transition hover:bg-red-50 hover:text-red-600 disabled:opacity-40 dark:hover:bg-red-500/10 dark:hover:text-red-400"
            >
                {deleting ? (
                    <span className="text-xs">...</span>
                ) : (
                    <MoreHorizontal size={19} />
                )}
            </button>
        </header>
    );
}

interface ToolBodyProps {
    children: ReactNode;
    className?: string;
}

export function ToolBody({ children, className = "" }: ToolBodyProps) {
    return (
        <div className={`space-y-4 p-4 ${className}`}>
            {children}
        </div>
    );
}

export function ToolPanel({ children, className = "" }: ToolBodyProps) {
    return (
        <div className={`rounded-xl border border-slate-200 bg-slate-50/80 p-3 dark:border-white/10 dark:bg-[#11101d] ${className}`}>
            {children}
        </div>
    );
}

interface ToolButtonProps {
    children: ReactNode;
    onClick?: () => void;
    type?: "button" | "submit";
    disabled?: boolean;
    variant?: "primary" | "secondary" | "ghost" | "danger";
    className?: string;
}

export function ToolButton({
    children,
    onClick,
    type = "button",
    disabled = false,
    variant = "secondary",
    className = "",
}: ToolButtonProps) {
    const styles = {
        primary: "bg-violet-600 text-white shadow-sm shadow-violet-600/20 hover:bg-violet-700 dark:bg-violet-500 dark:hover:bg-violet-400",
        secondary: "border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 dark:border-white/10 dark:bg-white/5 dark:text-slate-200 dark:hover:bg-white/10",
        ghost: "text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-white/10 dark:hover:text-white",
        danger: "text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-500/10",
    };

    return (
        <button
            type={type}
            onClick={onClick}
            disabled={disabled}
            className={`inline-flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold transition disabled:cursor-not-allowed disabled:opacity-40 ${styles[variant]} ${className}`}
        >
            {children}
        </button>
    );
}

interface ToolInputProps extends InputHTMLAttributes<HTMLInputElement> {
    label?: string;
}

export function ToolInput({ label, className = "", ...props }: ToolInputProps) {
    return (
        <label className="block min-w-0 space-y-1.5">
            {label && (
                <span className="block text-[11px] font-medium text-slate-600 dark:text-slate-400">
                    {label}
                </span>
            )}
            <input
                {...props}
                className={`w-full min-w-0 rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-xs text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-violet-400 focus:ring-2 focus:ring-violet-500/10 dark:border-white/10 dark:bg-[#11101d] dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-violet-400 ${className}`}
            />
        </label>
    );
}

interface ToolTextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
    label?: string;
}

export function ToolTextarea({ label, className = "", ...props }: ToolTextareaProps) {
    return (
        <label className="block min-w-0 space-y-1.5">
            {label && (
                <span className="block text-[11px] font-medium text-slate-600 dark:text-slate-400">
                    {label}
                </span>
            )}
            <textarea
                {...props}
                className={`w-full min-w-0 resize-y rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-xs text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-violet-400 focus:ring-2 focus:ring-violet-500/10 dark:border-white/10 dark:bg-[#11101d] dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-violet-400 ${className}`}
            />
        </label>
    );
}

interface ToolSelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
    label?: string;
    children: ReactNode;
}

export function ToolSelect({ label, children, className = "", ...props }: ToolSelectProps) {
    return (
        <label className="block min-w-0 space-y-1.5">
            {label && (
                <span className="block text-[11px] font-medium text-slate-600 dark:text-slate-400">
                    {label}
                </span>
            )}
            <select
                {...props}
                className={`w-full min-w-0 rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-xs text-slate-900 outline-none focus:border-violet-400 dark:border-white/10 dark:bg-[#11101d] dark:text-slate-100 ${className}`}
            >
                {children}
            </select>
        </label>
    );
}

interface ToolStatProps {
    label: string;
    value: number | string;
    icon?: ReactNode;
}

export function ToolStat({ label, value, icon }: ToolStatProps) {
    return (
        <div className="min-w-0 rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-white/10 dark:bg-[#11101d]">
            <div className="flex items-center justify-between gap-2">
                <span className="truncate text-[10px] font-medium text-slate-500 dark:text-slate-400">
                    {label}
                </span>
                <span className="text-violet-500 dark:text-violet-400">{icon}</span>
            </div>
            <p className="mt-1 text-xl font-semibold tabular-nums">{value}</p>
        </div>
    );
}

interface ToolEmptyProps {
    title: string;
    description: string;
    icon?: ReactNode;
}

export function ToolEmpty({ title, description, icon }: ToolEmptyProps) {
    return (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 px-4 py-8 text-center dark:border-white/10">
            <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-violet-100 text-violet-600 dark:bg-violet-500/15 dark:text-violet-300">
                {icon}
            </div>
            <p className="text-xs font-semibold">{title}</p>
            <p className="mt-1 max-w-[220px] text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
                {description}
            </p>
        </div>
    );
}

export function ToolSectionTitle({
    children,
    action,
}: {
    children: ReactNode;
    action?: ReactNode;
}) {
    return (
        <div className="flex items-center justify-between gap-2">
            <h3 className="text-xs font-semibold">{children}</h3>
            {action}
        </div>
    );
}

export function ToolDivider() {
    return <div className="h-px bg-slate-200 dark:bg-white/10" />;
}

export function ToolDeleteIcon() {
    return <Trash2 size={14} />;
}
