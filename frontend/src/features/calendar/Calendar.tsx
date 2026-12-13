
import { useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import {
    CalendarDays,
    ChevronLeft,
    ChevronRight,
    Clock3,
    Plus,
    X,
} from "lucide-react";

import type { ToolProps } from "../../tools";
import { useCanvas } from "../../components/canvas/CanvasContext";
import { deleteCanvasTool } from "../../services/canvasApi";
import { api } from "../../services/api";
import type {
    CalendarEvent,
    CalendarEventRequest,
} from "../../types/canvasTool";

import {
    ToolFrame,
    ToolHeader,
    ToolBody,
    ToolButton,
    ToolInput,
    ToolTextarea,
    ToolEmpty,
    ToolSectionTitle,
    ToolPanel,
    ToolDivider,
    ToolStat,
} from "../../ToolUI";

function dateKey(date: Date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
}

function toLocalInput(value: string) {
    const date = new Date(value);
    const offset = date.getTimezoneOffset();
    return new Date(date.getTime() - offset * 60_000)
        .toISOString()
        .slice(0, 16);
}

function formatTime(value: string) {
    return new Date(value).toLocaleTimeString([], {
        hour: "numeric",
        minute: "2-digit",
    });
}

export default function Calendar({ canvasId, canvasToolId }: ToolProps) {
    const { refreshCanvasTools } = useCanvas();

    const [events, setEvents] = useState<CalendarEvent[]>([]);
    const [month, setMonth] = useState(() => {
        const today = new Date();
        return new Date(today.getFullYear(), today.getMonth(), 1);
    });
    const [selectedDate, setSelectedDate] = useState(dateKey(new Date()));

    const [title, setTitle] = useState("");
    const [description, setDescription] = useState("");
    const [startAt, setStartAt] = useState("");
    const [endAt, setEndAt] = useState("");
    const [editingEventId, setEditingEventId] = useState<number | null>(null);

    const [formOpen, setFormOpen] = useState(false);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [deleting, setDeleting] = useState(false);

    const eventsUrl = `/canvas/${canvasId}/tools/${canvasToolId}/events`;

    async function loadEvents() {
        try {
            setLoading(true);
            setEvents(await api.get<CalendarEvent[]>(eventsUrl));
        } catch (error) {
            console.error("Failed to load calendar events:", error);
        } finally {
            setLoading(false);
        }
    }

    useEffect(() => {
        void loadEvents();
    }, [canvasId, canvasToolId]);

    const sortedEvents = useMemo(
        () => [...events].sort(
            (a, b) =>
                new Date(a.start_at).getTime() -
                new Date(b.start_at).getTime()
        ),
        [events]
    );

    const selectedEvents = sortedEvents.filter(
        (event) => dateKey(new Date(event.start_at)) === selectedDate
    );

    const upcomingEvents = sortedEvents.filter(
        (event) => new Date(event.end_at).getTime() >= Date.now()
    );

    const year = month.getFullYear();
    const monthIndex = month.getMonth();
    const firstDay = new Date(year, monthIndex, 1);
    const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();

    // Monday-first calendar grid.
    const leadingDays = (firstDay.getDay() + 6) % 7;
    const cells = Array.from(
        { length: Math.ceil((leadingDays + daysInMonth) / 7) * 7 },
        (_, index) => {
            const day = index - leadingDays + 1;
            return day >= 1 && day <= daysInMonth ? day : null;
        }
    );

    function eventsOnDay(day: number) {
        const key = dateKey(new Date(year, monthIndex, day));
        return events.filter(
            (event) => dateKey(new Date(event.start_at)) === key
        );
    }

    function resetForm() {
        setTitle("");
        setDescription("");
        setStartAt("");
        setEndAt("");
        setEditingEventId(null);
        setFormOpen(false);
    }

    function openNewEvent() {
        const defaultStart = new Date(`${selectedDate}T09:00`);
        const defaultEnd = new Date(`${selectedDate}T10:00`);

        const localValue = (date: Date) => {
            const offset = date.getTimezoneOffset();
            return new Date(date.getTime() - offset * 60_000)
                .toISOString()
                .slice(0, 16);
        };

        setTitle("");
        setDescription("");
        setStartAt(localValue(defaultStart));
        setEndAt(localValue(defaultEnd));
        setEditingEventId(null);
        setFormOpen(true);
    }

    function handleEdit(event: CalendarEvent) {
        setEditingEventId(event.id);
        setTitle(event.title);
        setDescription(event.description ?? "");
        setStartAt(toLocalInput(event.start_at));
        setEndAt(toLocalInput(event.end_at));
        setFormOpen(true);
    }

    async function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();

        if (!title.trim() || !startAt || !endAt) return;

        if (new Date(endAt) <= new Date(startAt)) {
            window.alert("End time must be after start time.");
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
                await api.patch(`${eventsUrl}/${editingEventId}`, data);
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

    async function handleDeleteEvent(eventId: number) {
        if (!window.confirm("Delete this event?")) return;

        try {
            await api.delete(`${eventsUrl}/${eventId}`);
            await loadEvents();
        } catch (error) {
            console.error("Failed to delete calendar event:", error);
        }
    }

    async function handleDeleteTool() {
        if (!window.confirm("Remove this Calendar tool from the canvas?")) return;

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

    return (
        <ToolFrame>
            <ToolHeader
                title="Calendar"
                description="Keep your schedule organised."
                icon={<CalendarDays size={19} />}
                onDelete={handleDeleteTool}
                deleting={deleting}
            />

            <ToolBody>
                <div className="grid grid-cols-2 gap-2">
                    <ToolStat label="All events" value={events.length} icon={<CalendarDays size={13} />} />
                    <ToolStat label="Upcoming" value={upcomingEvents.length} icon={<Clock3 size={13} />} />
                </div>

                {formOpen ? (
                    <ToolPanel>
                        <div className="mb-3 flex items-center justify-between">
                            <h3 className="text-xs font-semibold">
                                {editingEventId !== null ? "Edit event" : "New event"}
                            </h3>
                            <button type="button" onClick={resetForm} className="text-slate-400 hover:text-slate-700 dark:hover:text-white">
                                <X size={16} />
                            </button>
                        </div>

                        <form onSubmit={handleSubmit} className="space-y-3">
                            <ToolInput
                                label="Event title"
                                value={title}
                                onChange={(event) => setTitle(event.target.value)}
                                placeholder="What is happening?"
                                maxLength={255}
                                required
                                autoFocus
                            />

                            <ToolTextarea
                                label="Description"
                                value={description}
                                onChange={(event) => setDescription(event.target.value)}
                                placeholder="Add details..."
                                rows={2}
                            />

                            <ToolInput
                                label="Starts"
                                type="datetime-local"
                                value={startAt}
                                onChange={(event) => setStartAt(event.target.value)}
                                required
                            />

                            <ToolInput
                                label="Ends"
                                type="datetime-local"
                                value={endAt}
                                onChange={(event) => setEndAt(event.target.value)}
                                required
                            />

                            <div className="flex justify-end gap-2">
                                <ToolButton onClick={resetForm}>Cancel</ToolButton>
                                <ToolButton type="submit" variant="primary" disabled={saving || !title.trim()}>
                                    {saving ? "Saving..." : editingEventId !== null ? "Save changes" : "Create event"}
                                </ToolButton>
                            </div>
                        </form>
                    </ToolPanel>
                ) : (
                    <ToolButton variant="primary" className="w-full" onClick={openNewEvent}>
                        <Plus size={15} /> Add event
                    </ToolButton>
                )}

                <ToolDivider />

                <section className="space-y-3">
                    <div className="flex items-center justify-between">
                        <button
                            type="button"
                            onClick={() => setMonth(new Date(year, monthIndex - 1, 1))}
                            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-white/10"
                            aria-label="Previous month"
                        >
                            <ChevronLeft size={17} />
                        </button>

                        <div className="text-center">
                            <h3 className="text-xs font-semibold">
                                {month.toLocaleDateString(undefined, { month: "long", year: "numeric" })}
                            </h3>
                            <button
                                type="button"
                                onClick={() => {
                                    const today = new Date();
                                    setMonth(new Date(today.getFullYear(), today.getMonth(), 1));
                                    setSelectedDate(dateKey(today));
                                }}
                                className="mt-0.5 text-[10px] font-medium text-violet-600 hover:text-violet-700 dark:text-violet-300"
                            >
                                Today
                            </button>
                        </div>

                        <button
                            type="button"
                            onClick={() => setMonth(new Date(year, monthIndex + 1, 1))}
                            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-white/10"
                            aria-label="Next month"
                        >
                            <ChevronRight size={17} />
                        </button>
                    </div>

                    <div className="grid grid-cols-7 gap-1">
                        {["M", "T", "W", "T", "F", "S", "S"].map((day, index) => (
                            <div key={`${day}-${index}`} className="py-1 text-center text-[9px] font-semibold text-slate-400">
                                {day}
                            </div>
                        ))}

                        {cells.map((day, index) => {
                            if (day === null) {
                                return <div key={`empty-${index}`} className="h-9" />;
                            }

                            const key = dateKey(new Date(year, monthIndex, day));
                            const selected = key === selectedDate;
                            const today = key === dateKey(new Date());
                            const hasEvents = eventsOnDay(day).length > 0;

                            return (
                                <button
                                    key={key}
                                    type="button"
                                    onClick={() => setSelectedDate(key)}
                                    className={`relative flex h-9 flex-col items-center justify-center rounded-lg text-[11px] transition ${
                                        selected
                                            ? "bg-violet-600 font-semibold text-white dark:bg-violet-500"
                                            : today
                                                ? "bg-violet-50 font-semibold text-violet-700 dark:bg-violet-500/15 dark:text-violet-300"
                                                : "text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-white/10"
                                    }`}
                                >
                                    {day}
                                    {hasEvents && (
                                        <span className={`absolute bottom-1 h-1 w-1 rounded-full ${selected ? "bg-white" : "bg-violet-500"}`} />
                                    )}
                                </button>
                            );
                        })}
                    </div>
                </section>

                <ToolDivider />

                <section className="space-y-3">
                    <ToolSectionTitle>
                        {new Date(`${selectedDate}T12:00:00`).toLocaleDateString(undefined, {
                            weekday: "long",
                            day: "numeric",
                            month: "short",
                        })}
                        <span className="font-normal text-slate-400">{selectedEvents.length} events</span>
                    </ToolSectionTitle>

                    {loading ? (
                        <p className="py-4 text-center text-xs text-slate-400">Loading events...</p>
                    ) : selectedEvents.length === 0 ? (
                        <ToolEmpty
                            icon={<CalendarDays size={20} />}
                            title="No events on this day"
                            description="Choose another date or add an event to your calendar."
                        />
                    ) : (
                        <div className="max-h-[230px] space-y-2 overflow-y-auto pr-1">
                            {selectedEvents.map((event) => (
                                <article key={event.id} className="rounded-xl border border-slate-200 bg-white p-3 dark:border-white/10 dark:bg-[#11101d]">
                                    <div className="flex items-start gap-2">
                                        <div className="mt-0.5 h-8 w-1 shrink-0 rounded-full bg-violet-500" />
                                        <div className="min-w-0 flex-1">
                                            <p className="break-words text-xs font-semibold">{event.title}</p>
                                            <p className="mt-1 text-[10px] text-slate-500 dark:text-slate-400">
                                                {formatTime(event.start_at)} – {formatTime(event.end_at)}
                                            </p>
                                            {event.description && (
                                                <p className="mt-2 whitespace-pre-wrap break-words text-[11px] text-slate-500 dark:text-slate-400">
                                                    {event.description}
                                                </p>
                                            )}
                                        </div>
                                        <div className="flex gap-1">
                                            <button type="button" onClick={() => handleEdit(event)} className="text-[10px] text-violet-600 hover:text-violet-700 dark:text-violet-300">
                                                Edit
                                            </button>
                                            <button type="button" onClick={() => handleDeleteEvent(event.id)} className="text-slate-400 hover:text-red-500" title="Delete event">
                                                <X size={14} />
                                            </button>
                                        </div>
                                    </div>
                                </article>
                            ))}
                        </div>
                    )}
                </section>

                <ToolDivider />

                <section className="space-y-2">
                    <ToolSectionTitle>
                        Next up
                        <span className="font-normal text-slate-400">Next 5 events</span>
                    </ToolSectionTitle>

                    {upcomingEvents.length === 0 ? (
                        <p className="text-[11px] text-slate-400">No upcoming events.</p>
                    ) : (
                        upcomingEvents.slice(0, 5).map((event) => (
                            <button
                                key={event.id}
                                type="button"
                                onClick={() => {
                                    const date = new Date(event.start_at);
                                    setMonth(new Date(date.getFullYear(), date.getMonth(), 1));
                                    setSelectedDate(dateKey(date));
                                }}
                                className="flex w-full items-center gap-3 rounded-lg p-2 text-left transition hover:bg-slate-50 dark:hover:bg-white/5"
                            >
                                <div className="w-9 shrink-0 rounded-lg bg-violet-50 py-1 text-center dark:bg-violet-500/10">
                                    <span className="block text-[9px] font-semibold text-violet-600 dark:text-violet-300">
                                        {new Date(event.start_at).toLocaleDateString(undefined, { month: "short" })}
                                    </span>
                                    <span className="block text-sm font-semibold text-violet-700 dark:text-violet-200">
                                        {new Date(event.start_at).getDate()}
                                    </span>
                                </div>
                                <div className="min-w-0 flex-1">
                                    <p className="truncate text-xs font-medium">{event.title}</p>
                                    <p className="text-[10px] text-slate-400">{formatTime(event.start_at)}</p>
                                </div>
                                <ChevronRight size={14} className="text-slate-400" />
                            </button>
                        ))
                    )}
                </section>
            </ToolBody>
        </ToolFrame>
    );
}
