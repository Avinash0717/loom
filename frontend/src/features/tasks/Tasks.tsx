import { useEffect, useState } from "react";
import type { FormEvent } from "react";

import type { ToolProps } from "../../tools";
import { useCanvas } from "../../components/canvas/CanvasContext";
import { deleteCanvasTool } from "../../services/canvasApi";
import { api } from "../../services/api";

import type {
    Task,
    TaskRequest,
} from "../../types/canvasTool";

export default function Tasks({
    canvasId,
    canvasToolId,
}: ToolProps) {
    const { refreshCanvasTools } = useCanvas();

    const [tasks, setTasks] = useState<Task[]>([]);
    const [title, setTitle] = useState("");
    const [description, setDescription] = useState("");
    const [priority, setPriority] = useState<Task["priority"]>("medium");
    const [dueDate, setDueDate] = useState("");
    const [editingTaskId, setEditingTaskId] = useState<number | null>(null);

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [deleting, setDeleting] = useState(false);

    const tasksUrl = `/canvas/${canvasId}/tools/${canvasToolId}/tasks`;

    async function loadTasks() {
        try {
            setLoading(true);

            const data = await api.get<Task[]>(tasksUrl);
            setTasks(data);
        } catch (error) {
            console.error("Failed to load tasks:", error);
        } finally {
            setLoading(false);
        }
    }

    useEffect(() => {
        void loadTasks();
    }, [canvasId, canvasToolId]);

    function resetForm() {
        setTitle("");
        setDescription("");
        setPriority("medium");
        setDueDate("");
        setEditingTaskId(null);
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
                await api.patch(
                    `${tasksUrl}/${editingTaskId}`,
                    data
                );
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

    function handleEdit(task: Task) {
        setEditingTaskId(task.id);
        setTitle(task.title);
        setDescription(task.description ?? "");
        setPriority(task.priority);
        setDueDate(task.due_date ?? "");
    }

    async function handleToggleTask(task: Task) {
        try {
            await api.patch(
                `${tasksUrl}/${task.id}`,
                { completed: !task.completed }
            );

            await loadTasks();
        } catch (error) {
            console.error("Failed to update task:", error);
        }
    }

    async function handleDeleteTask(taskId: number) {
        try {
            await api.delete(`${tasksUrl}/${taskId}`);
            await loadTasks();
        } catch (error) {
            console.error("Failed to delete task:", error);
        }
    }

    async function handleDeleteTool() {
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

    return (
        <div className="rounded-xl border border-white/10 bg-white/5 p-5 space-y-5">
            <div className="flex items-center justify-between">
                <h2 className="text-lg font-semibold">Tasks</h2>

                <button
                    type="button"
                    onClick={handleDeleteTool}
                    disabled={deleting}
                    className="rounded-lg border border-red-500/30 px-3 py-1.5 text-sm text-red-400 hover:bg-red-500/10 disabled:opacity-50"
                >
                    {deleting ? "Deleting..." : "Delete Tool"}
                </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-3">
                <input
                    type="text"
                    value={title}
                    onChange={(event) => setTitle(event.target.value)}
                    placeholder="Task title"
                    maxLength={255}
                    required
                    className="w-full rounded-lg border border-white/10 bg-black/20 px-3 py-2 outline-none"
                />

                <textarea
                    value={description}
                    onChange={(event) => setDescription(event.target.value)}
                    placeholder="Description (optional)"
                    rows={3}
                    className="w-full rounded-lg border border-white/10 bg-black/20 px-3 py-2 outline-none"
                />

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div className="space-y-1">
                        <label className="text-sm text-white/60">
                            Priority
                        </label>

                        <select
                            value={priority}
                            onChange={(event) =>
                                setPriority(event.target.value as Task["priority"])
                            }
                            className="w-full rounded-lg border border-white/10 bg-black/20 px-3 py-2 outline-none"
                        >
                            <option value="low">Low</option>
                            <option value="medium">Medium</option>
                            <option value="high">High</option>
                        </select>
                    </div>

                    <div className="space-y-1">
                        <label className="text-sm text-white/60">
                            Due Date
                        </label>

                        <input
                            type="date"
                            value={dueDate}
                            onChange={(event) => setDueDate(event.target.value)}
                            className="w-full rounded-lg border border-white/10 bg-black/20 px-3 py-2 outline-none"
                        />
                    </div>
                </div>

                <div className="flex gap-2">
                    <button
                        type="submit"
                        disabled={saving || !title.trim()}
                        className="rounded-lg bg-white/10 px-4 py-2 hover:bg-white/20 disabled:opacity-50"
                    >
                        {saving
                            ? "Saving..."
                            : editingTaskId !== null
                                ? "Update Task"
                                : "Add Task"}
                    </button>

                    {editingTaskId !== null && (
                        <button
                            type="button"
                            onClick={resetForm}
                            className="rounded-lg border border-white/10 px-4 py-2"
                        >
                            Cancel
                        </button>
                    )}
                </div>
            </form>

            <div className="border-t border-white/10 pt-4 space-y-3">
                <h3 className="font-medium">Your Tasks</h3>

                {loading ? (
                    <p className="text-sm text-white/50">
                        Loading tasks...
                    </p>
                ) : tasks.length === 0 ? (
                    <p className="text-sm text-white/50">
                        No tasks yet. Create your first task above.
                    </p>
                ) : (
                    tasks.map((task) => (
                        <div
                            key={task.id}
                            className="rounded-lg border border-white/10 bg-black/20 p-3 space-y-2"
                        >
                            <div className="flex items-start justify-between gap-3">
                                <div className="min-w-0">
                                    <h4
                                        className={`font-medium wrap-break-word ${
                                            task.completed
                                                ? "line-through text-white/40"
                                                : ""
                                        }`}
                                    >
                                        {task.title}
                                    </h4>

                                    <p className="text-xs text-white/50 capitalize">
                                        Priority: {task.priority}
                                    </p>
                                </div>

                                <div className="flex shrink-0 gap-2">
                                    <button
                                        type="button"
                                        onClick={() => handleEdit(task)}
                                        className="text-sm text-blue-400 hover:text-blue-300"
                                    >
                                        Edit
                                    </button>

                                    <button
                                        type="button"
                                        onClick={() => handleDeleteTask(task.id)}
                                        className="text-sm text-red-400 hover:text-red-300"
                                    >
                                        Delete
                                    </button>
                                </div>
                            </div>

                            {task.description && (
                                <p className="whitespace-pre-wrap text-sm text-white/70">
                                    {task.description}
                                </p>
                            )}

                            {task.due_date && (
                                <p className="text-xs text-white/50">
                                    Due: {task.due_date}
                                </p>
                            )}

                            <label className="flex items-center gap-2 text-sm text-white/60">
                                <input
                                    type="checkbox"
                                    checked={task.completed}
                                    onChange={() => handleToggleTask(task)}
                                />
                                Completed
                            </label>
                        </div>
                    ))
                )}
            </div>
        </div>
    );
}