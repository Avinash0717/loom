
import { useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import {
    CheckCircle2,
    Circle,
    ClipboardList,
    Clock3,
    Plus,
    Search,
    X,
} from "lucide-react";

import type { ToolProps } from "../../tools";
import { useCanvas } from "../../components/canvas/CanvasContext";
import { deleteCanvasTool } from "../../services/canvasApi";
import { api } from "../../services/api";
import type { Task, TaskRequest } from "../../types/canvasTool";

import {
    ToolFrame,
    ToolHeader,
    ToolBody,
    ToolButton,
    ToolInput,
    ToolTextarea,
    ToolSelect,
    ToolStat,
    ToolEmpty,
    ToolSectionTitle,
    ToolPanel,
    ToolDivider,
} from "../../ToolUI";

type Filter = "all" | "active" | "completed";

export default function Tasks({ canvasId, canvasToolId }: ToolProps) {
    const { refreshCanvasTools } = useCanvas();

    const [tasks, setTasks] = useState<Task[]>([]);
    const [title, setTitle] = useState("");
    const [description, setDescription] = useState("");
    const [priority, setPriority] = useState<Task["priority"]>("medium");
    const [dueDate, setDueDate] = useState("");
    const [editingTaskId, setEditingTaskId] = useState<number | null>(null);

    const [filter, setFilter] = useState<Filter>("all");
    const [search, setSearch] = useState("");
    const [formOpen, setFormOpen] = useState(false);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [deleting, setDeleting] = useState(false);

    const tasksUrl = `/canvas/${canvasId}/tools/${canvasToolId}/tasks`;

    async function loadTasks() {
        try {
            setLoading(true);
            setTasks(await api.get<Task[]>(tasksUrl));
        } catch (error) {
            console.error("Failed to load tasks:", error);
        } finally {
            setLoading(false);
        }
    }

    useEffect(() => {
        void loadTasks();
    }, [canvasId, canvasToolId]);

    const completedCount = tasks.filter((task) => task.completed).length;
    const activeCount = tasks.length - completedCount;

    const visibleTasks = useMemo(() => {
        return tasks
            .filter((task) => {
                if (filter === "active" && task.completed) return false;
                if (filter === "completed" && !task.completed) return false;

                const query = search.trim().toLowerCase();
                return !query ||
                    task.title.toLowerCase().includes(query) ||
                    (task.description ?? "").toLowerCase().includes(query);
            })
            .sort((a, b) => {
                if (a.completed !== b.completed) return Number(a.completed) - Number(b.completed);

                const priorityOrder = { high: 0, medium: 1, low: 2 };
                return priorityOrder[a.priority] - priorityOrder[b.priority];
            });
    }, [tasks, filter, search]);

    function resetForm() {
        setTitle("");
        setDescription("");
        setPriority("medium");
        setDueDate("");
        setEditingTaskId(null);
        setFormOpen(false);
    }

    function handleEdit(task: Task) {
        setEditingTaskId(task.id);
        setTitle(task.title);
        setDescription(task.description ?? "");
        setPriority(task.priority);
        setDueDate(task.due_date ?? "");
        setFormOpen(true);
    }

    async function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (!title.trim()) return;

        const data: TaskRequest = {
            title: title.trim(),
            description: description.trim() || null,
            priority,
            due_date: dueDate || null,
        };

        try {
            setSaving(true);

            if (editingTaskId !== null) {
                await api.patch(`${tasksUrl}/${editingTaskId}`, data);
            } else {
                await api.post(tasksUrl, data);
            }

            resetForm();
            await loadTasks();
        } catch (error) {
            console.error("Failed to save task:", error);
        } finally {
            setSaving(false);
        }
    }

    async function handleToggleTask(task: Task) {
        try {
            await api.patch(`${tasksUrl}/${task.id}`, {
                completed: !task.completed,
            });
            await loadTasks();
        } catch (error) {
            console.error("Failed to update task:", error);
        }
    }

    async function handleDeleteTask(taskId: number) {
        if (!window.confirm("Delete this task?")) return;

        try {
            await api.delete(`${tasksUrl}/${taskId}`);
            await loadTasks();
        } catch (error) {
            console.error("Failed to delete task:", error);
        }
    }

    async function handleDeleteTool() {
        if (!window.confirm("Remove this Tasks tool from the canvas?")) return;

        try {
            setDeleting(true);
            await deleteCanvasTool(canvasId, canvasToolId);
            await refreshCanvasTools();
        } catch (error) {
            console.error("Failed to delete Tasks tool:", error);
        } finally {
            setDeleting(false);
        }
    }

    function isOverdue(task: Task) {
        if (!task.due_date || task.completed) return false;
        return new Date(`${task.due_date}T23:59:59`) < new Date();
    }

    const priorityStyles = {
        high: "bg-red-50 text-red-700 dark:bg-red-500/10 dark:text-red-300",
        medium: "bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-300",
        low: "bg-slate-100 text-slate-600 dark:bg-white/5 dark:text-slate-400",
    };

    return (
        <ToolFrame>
            <ToolHeader
                title="Tasks"
                description="Plan, prioritise and complete your work."
                icon={<ClipboardList size={19} />}
                onDelete={handleDeleteTool}
                deleting={deleting}
            />

            <ToolBody>
                <div className="grid grid-cols-3 gap-2">
                    <ToolStat label="Total" value={tasks.length} />
                    <ToolStat label="Pending" value={activeCount} icon={<Clock3 size={13} />} />
                    <ToolStat label="Completed" value={completedCount} icon={<CheckCircle2 size={13} />} />
                </div>

                {formOpen ? (
                    <ToolPanel>
                        <div className="mb-3 flex items-center justify-between">
                            <h3 className="text-xs font-semibold">
                                {editingTaskId !== null ? "Edit task" : "New task"}
                            </h3>
                            <button type="button" onClick={resetForm} className="text-slate-400 hover:text-slate-700 dark:hover:text-white">
                                <X size={16} />
                            </button>
                        </div>

                        <form onSubmit={handleSubmit} className="space-y-3">
                            <ToolInput
                                label="Task title"
                                value={title}
                                onChange={(event) => setTitle(event.target.value)}
                                placeholder="What needs to be done?"
                                maxLength={255}
                                required
                                autoFocus
                            />

                            <ToolTextarea
                                label="Description"
                                value={description}
                                onChange={(event) => setDescription(event.target.value)}
                                placeholder="Add some details..."
                                rows={2}
                            />

                            <div className="grid grid-cols-2 gap-2">
                                <ToolSelect
                                    label="Priority"
                                    value={priority}
                                    onChange={(event) => setPriority(event.target.value as Task["priority"])}
                                >
                                    <option value="low">Low</option>
                                    <option value="medium">Medium</option>
                                    <option value="high">High</option>
                                </ToolSelect>

                                <ToolInput
                                    label="Due date"
                                    type="date"
                                    value={dueDate}
                                    onChange={(event) => setDueDate(event.target.value)}
                                />
                            </div>

                            <div className="flex justify-end gap-2">
                                <ToolButton onClick={resetForm}>Cancel</ToolButton>
                                <ToolButton type="submit" variant="primary" disabled={saving || !title.trim()}>
                                    {saving ? "Saving..." : editingTaskId !== null ? "Save changes" : "Create task"}
                                </ToolButton>
                            </div>
                        </form>
                    </ToolPanel>
                ) : (
                    <ToolButton
                        variant="primary"
                        className="w-full"
                        onClick={() => setFormOpen(true)}
                    >
                        <Plus size={15} /> Add a task
                    </ToolButton>
                )}

                <ToolDivider />

                <div className="space-y-3">
                    <ToolSectionTitle>
                        Your tasks
                        <span className="font-normal text-slate-400">{visibleTasks.length} shown</span>
                    </ToolSectionTitle>

                    <div className="flex gap-2">
                        <div className="relative min-w-0 flex-1">
                            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                            <input
                                value={search}
                                onChange={(event) => setSearch(event.target.value)}
                                placeholder="Search tasks..."
                                className="w-full rounded-lg border border-slate-200 bg-white py-2 pl-9 pr-3 text-xs outline-none focus:border-violet-400 dark:border-white/10 dark:bg-[#11101d]"
                            />
                        </div>
                    </div>

                    <div className="flex gap-1 rounded-lg bg-slate-100 p-1 dark:bg-white/5">
                        {(["all", "active", "completed"] as Filter[]).map((value) => (
                            <button
                                key={value}
                                type="button"
                                onClick={() => setFilter(value)}
                                className={`flex-1 rounded-md px-2 py-1.5 text-[10px] font-medium capitalize transition ${
                                    filter === value
                                        ? "bg-white text-violet-700 shadow-sm dark:bg-[#29263c] dark:text-violet-300"
                                        : "text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
                                }`}
                            >
                                {value}
                            </button>
                        ))}
                    </div>

                    {loading ? (
                        <p className="py-6 text-center text-xs text-slate-400">Loading tasks...</p>
                    ) : visibleTasks.length === 0 ? (
                        <ToolEmpty
                            icon={<ClipboardList size={20} />}
                            title={search ? "No matching tasks" : "Nothing here yet"}
                            description={search ? "Try a different search." : "Add a task to start organising your work."}
                        />
                    ) : (
                        <div className="max-h-[340px] space-y-2 overflow-y-auto pr-1">
                            {visibleTasks.map((task) => (
                                <article
                                    key={task.id}
                                    className="group rounded-xl border border-slate-200 bg-white p-3 transition hover:border-violet-200 dark:border-white/10 dark:bg-[#11101d] dark:hover:border-violet-400/30"
                                >
                                    <div className="flex items-start gap-2">
                                        <button
                                            type="button"
                                            onClick={() => handleToggleTask(task)}
                                            title={task.completed ? "Mark as pending" : "Mark as completed"}
                                            className={`mt-0.5 shrink-0 ${task.completed ? "text-emerald-500" : "text-slate-300 hover:text-violet-500 dark:text-slate-600"}`}
                                        >
                                            {task.completed ? <CheckCircle2 size={17} /> : <Circle size={17} />}
                                        </button>

                                        <div className="min-w-0 flex-1">
                                            <p className={`break-words text-xs font-semibold ${task.completed ? "text-slate-400 line-through" : ""}`}>
                                                {task.title}
                                            </p>

                                            {task.description && (
                                                <p className="mt-1 line-clamp-2 whitespace-pre-wrap break-words text-[11px] text-slate-500 dark:text-slate-400">
                                                    {task.description}
                                                </p>
                                            )}

                                            <div className="mt-2 flex flex-wrap items-center gap-2">
                                                <span className={`rounded-md px-1.5 py-1 text-[9px] font-semibold capitalize ${priorityStyles[task.priority]}`}>
                                                    {task.priority}
                                                </span>

                                                {task.due_date && (
                                                    <span className={`text-[10px] ${isOverdue(task) ? "font-semibold text-red-600 dark:text-red-400" : "text-slate-400"}`}>
                                                        {isOverdue(task) ? "Overdue · " : "Due · "}
                                                        {new Date(`${task.due_date}T00:00:00`).toLocaleDateString()}
                                                    </span>
                                                )}
                                            </div>
                                        </div>

                                        <div className="flex shrink-0 gap-1 opacity-100 sm:opacity-0 sm:group-hover:opacity-100">
                                            <button type="button" onClick={() => handleEdit(task)} className="rounded-md p-1.5 text-slate-400 hover:bg-violet-50 hover:text-violet-600 dark:hover:bg-violet-500/10">
                                                <span className="text-[10px]">Edit</span>
                                            </button>
                                            <button type="button" onClick={() => handleDeleteTask(task.id)} className="rounded-md p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-500/10">
                                                <X size={14} />
                                            </button>
                                        </div>
                                    </div>
                                </article>
                            ))}
                        </div>
                    )}
                </div>
            </ToolBody>
        </ToolFrame>
    );
}
