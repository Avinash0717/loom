
import { useEffect, useState } from "react";

import type { ToolProps } from "../../tools";
import { useCanvas } from "../../components/canvas/CanvasContext";
import { deleteCanvasTool } from "../../services/canvasApi";
import { api } from "../../services/api";

import type {
    CalendarEvent,
    CalendarEventRequest,
} from "../../types/canvasTool";

export default function Calendar({
    canvasId,
    canvasToolId,
}: ToolProps) {
    const { refreshCanvasTools } = useCanvas();

    const [events, setEvents] = useState<CalendarEvent[]>([]);
    const [title, setTitle] = useState("");
    const [description, setDescription] = useState("");
    const [startAt, setStartAt] = useState("");
    const [endAt, setEndAt] = useState("");
    const [editingEventId, setEditingEventId] = useState<number | null>(null);

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [deleting, setDeleting] = useState(false);

    const eventsUrl =
        `/canvas/${canvasId}/tools/${canvasToolId}/events`;

    async function loadEvents() {
        try {
            setLoading(true);

            const data = await api.get<CalendarEvent[]>(eventsUrl);
            setEvents(data);
        } catch (error) {
            console.error("Failed to load calendar events:", error);
        } finally {
            setLoading(false);
        }
    }

    useEffect(() => {
        loadEvents();
    }, [canvasId, canvasToolId]);

    function resetForm() {
        setTitle("");
        setDescription("");
        setStartAt("");
        setEndAt("");
        setEditingEventId(null);
    }

    async function handleSubmit(
        event: React.FormEvent<HTMLFormElement>
    ) {
        event.preventDefault();

        if (!title.trim() || !startAt || !endAt) return;

        if (new Date(endAt) <= new Date(startAt)) {
            alert("End time must be after start time.");
            return;
        }

        const data: CalendarEventRequest = {
            title: title.trim(),
            description: description.trim() || null,
            start_at: new Date(startAt).toISOString(),
            end_at: new Date(endAt).toISOString(),
        };

        try {
            setSaving(true);

            if (editingEventId !== null) {
                await api.patch(
                    `${eventsUrl}/${editingEventId}`,
                    data
                );
            } else {
                await api.post(eventsUrl, data);
            }

            resetForm();
            await loadEvents();
        } catch (error) {
            console.error("Failed to save calendar event:", error);
        } finally {
            setSaving(false);
        }
    }

    function handleEdit(event: CalendarEvent) {
        setEditingEventId(event.id);
        setTitle(event.title);
        setDescription(event.description ?? "");

        setStartAt(
            new Date(event.start_at).toISOString().slice(0, 16)
        );

        setEndAt(
            new Date(event.end_at).toISOString().slice(0, 16)
        );
    }

    async function handleDeleteEvent(eventId: number) {
        try {
            await api.delete(`${eventsUrl}/${eventId}`);
            await loadEvents();
        } catch (error) {
            console.error("Failed to delete calendar event:", error);
        }
    }

    async function handleDeleteTool() {
        try {
            setDeleting(true);

            await deleteCanvasTool(canvasId, canvasToolId);
            await refreshCanvasTools();
        } catch (error) {
            console.error("Failed to delete Calendar tool:", error);
        } finally {
            setDeleting(false);
        }
    }

    function formatDate(value: string) {
        return new Date(value).toLocaleString();
    }

    return (
        <div className="rounded-xl border border-white/10 bg-white/5 p-5 space-y-5">
            <div className="flex items-center justify-between">
                <h2 className="text-lg font-semibold">Calendar</h2>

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
                    placeholder="Event title"
                    maxLength={255}
                    required
                    className="w-full rounded-lg border border-white/10 bg-black/20 px-3 py-2 outline-none"
                />

                <textarea
                    value={description}
                    onChange={(event) => setDescription(event.target.value)}
                    placeholder="Event description (optional)"
                    rows={3}
                    className="w-full rounded-lg border border-white/10 bg-black/20 px-3 py-2 outline-none"
                />

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div className="space-y-1">
                        <label className="text-sm text-white/60">
                            Start
                        </label>
                        <input
                            type="datetime-local"
                            value={startAt}
                            onChange={(event) => setStartAt(event.target.value)}
                            required
                            className="w-full rounded-lg border border-white/10 bg-black/20 px-3 py-2 outline-none"
                        />
                    </div>

                    <div className="space-y-1">
                        <label className="text-sm text-white/60">
                            End
                        </label>
                        <input
                            type="datetime-local"
                            value={endAt}
                            onChange={(event) => setEndAt(event.target.value)}
                            required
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
                            : editingEventId !== null
                                ? "Update Event"
                                : "Add Event"}
                    </button>

                    {editingEventId !== null && (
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
                <h3 className="font-medium">Your Events</h3>

                {loading ? (
                    <p className="text-sm text-white/50">
                        Loading events...
                    </p>
                ) : events.length === 0 ? (
                    <p className="text-sm text-white/50">
                        No events yet. Create your first event above.
                    </p>
                ) : (
                    [...events]
                        .sort(
                            (a, b) =>
                                new Date(a.start_at).getTime() -
                                new Date(b.start_at).getTime()
                        )
                        .map((event) => (
                            <div
                                key={event.id}
                                className="rounded-lg border border-white/10 bg-black/20 p-3 space-y-2"
                            >
                                <div className="flex items-start justify-between gap-3">
                                    <h4 className="font-medium wrap-break-word">
                                        {event.title}
                                    </h4>

                                    <div className="flex shrink-0 gap-2">
                                        <button
                                            type="button"
                                            onClick={() => handleEdit(event)}
                                            className="text-sm text-blue-400 hover:text-blue-300"
                                        >
                                            Edit
                                        </button>

                                        <button
                                            type="button"
                                            onClick={() => handleDeleteEvent(event.id)}
                                            className="text-sm text-red-400 hover:text-red-300"
                                        >
                                            Delete
                                        </button>
                                    </div>
                                </div>

                                {event.description && (
                                    <p className="whitespace-pre-wrap text-sm text-white/70">
                                        {event.description}
                                    </p>
                                )}

                                <div className="text-xs text-white/50 space-y-1">
                                    <p>Starts: {formatDate(event.start_at)}</p>
                                    <p>Ends: {formatDate(event.end_at)}</p>
                                </div>
                            </div>
                        ))
                )}
            </div>
        </div>
    );
}
