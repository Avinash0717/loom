import { useEffect, useMemo, useState } from "react";

import type { FormEvent } from "react";
import type { ToolProps } from "../../tools";
import { useCanvas } from "./../canvas/CanvasContext";
import { deleteCanvasTool } from "../../services/canvasApi";
import { api } from "../../services/api";

type TaskPriority = "low" | "medium" | "high";
type TaskFilter = "all" | "active" | "completed";

interface Task {
    id: number;
    title: string;
    description: string | null;
    priority: TaskPriority;
    due_date: string | null;
    completed: boolean;
    created_at?: string;
}

interface TaskRequest {
    metadata: {
        tool_id: "tasks";
        canvas_tool_id: number;
    };
    action: "list" | "create" | "update" | "delete";
    data: Record<string, unknown>;
}

const PRIORITIES: TaskPriority[] = ["low", "medium", "high"];

export default function Tasks({
    canvasId,
    canvasToolId,
}: ToolProps) {
    const { refreshCanvasTools } = useCanvas();

    const [tasks, setTasks] = useState<Task[]>([]);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [deleting, setDeleting] = useState(false);
    const [error, setError] = useState("");
    const [filter, setFilter] = useState<TaskFilter>("all");
    const [search, setSearch] = useState("");
    const [showForm, setShowForm] = useState(false);
    const [editingTaskId, setEditingTaskId] = useState<number | null>(null);
    const [title, setTitle] = useState("");
    const [description, setDescription] = useState("");
    const [priority, setPriority] = useState<TaskPriority>("medium");
    const [dueDate, setDueDate] = useState("");

    async function sendTaskRequest<T>(
        action: TaskRequest["action"],
        data: Record<string, unknown> = {}
    ): Promise<T> {
        return api.post<T>("/tool-handler", {
            metadata: {
                tool_id: "tasks",
                canvas_tool_id: canvasToolId,
            },
            action,
            data,
        } satisfies TaskRequest);
    }

    async function loadTasks() {
        try {
            setError("");
            setLoading(true);
            const result = await sendTaskRequest<Task[]>("list");
            setTasks(result);
        } catch (err) {
            setError(err instanceof Error ? err.message : "Could not load tasks.");
        } finally {
            setLoading(false);
        }
    }

    useEffect(() => {
        void loadTasks();
    }, [canvasToolId]);

    function resetForm() {
        setTitle("");
        setDescription("");
        setPriority("medium");
        setDueDate("");
        setEditingTaskId(null);
        setShowForm(false);
    }

    function startEditing(task: Task) {
        setTitle(task.title);
        setDescription(task.description ?? "");
        setPriority(task.priority);
        setDueDate(task.due_date ?? "");
        setEditingTaskId(task.id);
        setShowForm(true);
    }

    async function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (!title.trim()) return;

        try {
            setSaving(true);
            setError("");

            const data = {
                ...(editingTaskId !== null ? { task_id: editingTaskId } : {}),
                title: title.trim(),
                description: description.trim() || null,
                priority,
                due_date: dueDate || null,
            };

            await sendTaskRequest(editingTaskId !== null ? "update" : "create", data);
            resetForm();
            await loadTasks();
        } catch (err) {
            setError(err instanceof Error ? err.message : "Could not save the task.");
        } finally {
            setSaving(false);
        }
    }

    async function toggleTask(task: Task) {
        try {
            setError("");
            await sendTaskRequest("update", {
                task_id: task.id,
                completed: !task.completed,
            });
            await loadTasks();
        } catch (err) {
            setError(err instanceof Error ? err.message : "Could not update the task.");
        }
    }

    async function handleTaskDelete(taskId: number) {
        try {
            setError("");
            await sendTaskRequest("delete", { task_id: taskId });
            setTasks((current) => current.filter((task) => task.id !== taskId));
            if (editingTaskId === taskId) resetForm();
        } catch (err) {
            setError(err instanceof Error ? err.message : "Could not delete the task.");
        }
    }

    async function handleDeleteTool() {
        try {
            setDeleting(true);
            await deleteCanvasTool(canvasId, canvasToolId);
            await refreshCanvasTools();
        } catch (err) {
            setError(err instanceof Error ? err.message : "Could not remove this tool.");
        } finally {
            setDeleting(false);
        }
    }

    const filteredTasks = useMemo(() => {
        const query = search.trim().toLowerCase();

        return tasks.filter((task) => {
            const matchesFilter =
                filter === "all" ||
                (filter === "active" && !task.completed) ||
                (filter === "completed" && task.completed);

            const matchesSearch =
                !query ||
                task.title.toLowerCase().includes(query) ||
                (task.description ?? "").toLowerCase().includes(query);

            return matchesFilter && matchesSearch;
        });
    }, [tasks, filter, search]);

    const completedCount = tasks.filter((task) => task.completed).length;
    const progress = tasks.length ? Math.round((completedCount / tasks.length) * 100) : 0;

    function isOverdue(task: Task) {
        return Boolean(
            task.due_date &&
            !task.completed &&
            new Date(task.due_date + "T23:59:59") < new Date()
        );
    }

    return (
        <section className="relative w-full min-w-[280px] rounded-xl border border-white/10 bg-slate-950/90 p-4 text-slate-100 shadow-xl sm:p-5">
            <button
                type="button"
                onClick={handleDeleteTool}
                disabled={deleting}
                aria-label="Remove Tasks tool"
                title="Remove tool"
                className="absolute right-3 top-3 flex h-7 w-7 items-center justify-center rounded-full text-lg text-slate-400 transition hover:bg-white/10 hover:text-white disabled:opacity-50"
            >
                {deleting ? "…" : "×"}
            </button>

            <div className="mb-5 flex items-start justify-between gap-8">
                <div>
                    <h2 className="text-lg font-semibold tracking-tight">Tasks</h2>
                    <p className="mt-1 text-xs text-slate-400">Keep track of what needs to get done.</p>
                </div>
                <button
                    type="button"
                    onClick={() => {
                        if (showForm) resetForm();
                        else setShowForm(true);
                    }}
                    className="rounded-lg bg-indigo-500 px-3 py-2 text-sm font-medium text-white transition hover:bg-indigo-400"
                >
                    {showForm ? "Cancel" : "+ New task"}
                </button>
            </div>

            <div className="mb-5 rounded-lg border border-white/10 bg-white/[0.03] p-3">
                <div className="mb-2 flex items-center justify-between text-xs">
                    <span className="text-slate-400">Overall progress</span>
                    <span className="font-medium text-slate-200">{completedCount}/{tasks.length} completed</span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-white/10">
                    <div
                        className="h-full rounded-full bg-indigo-400 transition-all"
                        style={{ width: `${progress}%` }}
                    />
                </div>
            </div>

            {showForm && (
                <form onSubmit={handleSubmit} className="mb-5 space-y-3 rounded-lg border border-indigo-400/20 bg-indigo-400/[0.05] p-3">
                    <div className="flex items-center justify-between">
                        <h3 className="text-sm font-semibold">{editingTaskId !== null ? "Edit task" : "Create a task"}</h3>
                        <button type="button" onClick={resetForm} className="text-xs text-slate-400 hover:text-white">Close</button>
                    </div>
                    <input
                        autoFocus
                        value={title}
                        onChange={(event) => setTitle(event.target.value)}
                        placeholder="Task title"
                        maxLength={160}
                        required
                        className="w-full rounded-lg border border-white/10 bg-slate-900 px-3 py-2 text-sm outline-none placeholder:text-slate-500 focus:border-indigo-400"
                    />
                    <textarea
                        value={description}
                        onChange={(event) => setDescription(event.target.value)}
                        placeholder="Description (optional)"
                        rows={2}
                        className="w-full resize-y rounded-lg border border-white/10 bg-slate-900 px-3 py-2 text-sm outline-none placeholder:text-slate-500 focus:border-indigo-400"
                    />
                    <div className="grid grid-cols-2 gap-2">
                        <label className="text-xs text-slate-400">
                            Priority
                            <select
                                value={priority}
                                onChange={(event) => setPriority(event.target.value as TaskPriority)}
                                className="mt-1 w-full rounded-lg border border-white/10 bg-slate-900 px-2 py-2 text-sm text-slate-100 outline-none focus:border-indigo-400"
                            >
                                {PRIORITIES.map((item) => (
                                    <option key={item} value={item}>{item[0].toUpperCase() + item.slice(1)}</option>
                                ))}
                            </select>
                        </label>
                        <label className="text-xs text-slate-400">
                            Due date
                            <input
                                type="date"
                                value={dueDate}
                                onChange={(event) => setDueDate(event.target.value)}
                                className="mt-1 w-full rounded-lg border border-white/10 bg-slate-900 px-2 py-2 text-sm text-slate-100 outline-none focus:border-indigo-400"
                            />
                        </label>
                    </div>
                    <div className="flex justify-end">
                        <button
                            type="submit"
                            disabled={saving || !title.trim()}
                            className="rounded-lg bg-indigo-500 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-400 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                            {saving ? "Saving…" : editingTaskId !== null ? "Save changes" : "Add task"}
                        </button>
                    </div>
                </form>
            )}

            <div className="mb-3 flex flex-col gap-2 sm:flex-row">
                <input
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder="Search tasks..."
                    className="min-w-0 flex-1 rounded-lg border border-white/10 bg-white/[0.03] px-3 py-2 text-sm outline-none placeholder:text-slate-500 focus:border-indigo-400"
                />
                <div className="flex rounded-lg border border-white/10 bg-white/[0.03] p-1">
                    {(["all", "active", "completed"] as TaskFilter[]).map((item) => (
                        <button
                            key={item}
                            type="button"
                            onClick={() => setFilter(item)}
                            className={`rounded-md px-2.5 py-1.5 text-xs capitalize transition ${filter === item ? "bg-indigo-500 text-white" : "text-slate-400 hover:text-white"}`}
                        >
                            {item}
                        </button>
                    ))}
                </div>
            </div>

            {error && (
                <div role="alert" className="mb-3 rounded-lg border border-rose-400/20 bg-rose-400/10 px-3 py-2 text-xs text-rose-300">
                    {error}
                </div>
            )}

            {loading ? (
                <p className="py-8 text-center text-sm text-slate-400">Loading tasks…</p>
            ) : filteredTasks.length === 0 ? (
                <div className="rounded-lg border border-dashed border-white/10 px-4 py-8 text-center">
                    <p className="text-sm font-medium text-slate-300">
                        {search || filter !== "all" ? "No matching tasks" : "You're all caught up"}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                        {search || filter !== "all" ? "Try changing your search or filter." : "Create a task to get started."}
                    </p>
                </div>
            ) : (
                <ul className="space-y-2">
                    {filteredTasks.map((task) => (
                        <li key={task.id} className="group rounded-lg border border-white/10 bg-white/[0.025] p-3 transition hover:border-white/20">
                            <div className="flex items-start gap-3">
                                <input
                                    type="checkbox"
                                    checked={task.completed}
                                    onChange={() => void toggleTask(task)}
                                    aria-label={task.completed ? "Mark task active" : "Mark task complete"}
                                    className="mt-1 h-4 w-4 accent-indigo-500"
                                />
                                <div className="min-w-0 flex-1">
                                    <div className="flex flex-wrap items-center gap-2">
                                        <span className={`break-words text-sm font-medium ${task.completed ? "text-slate-500 line-through" : "text-slate-100"}`}>
                                            {task.title}
                                        </span>
                                        <span className={`rounded px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wide ${
                                            task.priority === "high" ? "bg-rose-400/10 text-rose-300" :
                                            task.priority === "medium" ? "bg-amber-400/10 text-amber-300" :
                                            "bg-emerald-400/10 text-emerald-300"
                                        }`}>
                                            {task.priority}
                                        </span>
                                    </div>
                                    {task.description && (
                                        <p className="mt-1 whitespace-pre-wrap break-words text-xs text-slate-400">{task.description}</p>
                                    )}
                                    {task.due_date && (
                                        <p className={`mt-2 text-[11px] ${isOverdue(task) ? "text-rose-300" : "text-slate-500"}`}>
                                            {isOverdue(task) ? "Overdue · " : "Due · "}
                                            {new Date(task.due_date + "T00:00:00").toLocaleDateString()}
                                        </p>
                                    )}
                                </div>
                                <div className="flex shrink-0 items-center gap-1 opacity-100 transition sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100">
                                    <button type="button" onClick={() => startEditing(task)} aria-label="Edit task" title="Edit" className="rounded-md p-1.5 text-xs text-slate-400 hover:bg-white/10 hover:text-white">✎</button>
                                    <button type="button" onClick={() => void handleTaskDelete(task.id)} aria-label="Delete task" title="Delete" className="rounded-md p-1.5 text-xs text-slate-400 hover:bg-rose-400/10 hover:text-rose-300">⌫</button>
                                </div>
                            </div>
                        </li>
                    ))}
                </ul>
            )}
        </section>
    );
}
