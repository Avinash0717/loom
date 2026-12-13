
import { useEffect, useState } from "react";

import type { ToolProps } from "../../tools";
import { useCanvas } from "../../components/canvas/CanvasContext";
import { deleteCanvasTool } from "../../services/canvasApi";
import { api } from "../../services/api";

import type { Note, NoteRequest } from "../../types/canvasTool";

export default function Notes({
    canvasId,
    canvasToolId,
}: ToolProps) {
    const { refreshCanvasTools } = useCanvas();

    const [notes, setNotes] = useState<Note[]>([]);
    const [title, setTitle] = useState("");
    const [content, setContent] = useState("");
    const [editingNoteId, setEditingNoteId] = useState<number | null>(null);

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [deleting, setDeleting] = useState(false);

    const notesUrl = `/canvas/${canvasId}/tools/${canvasToolId}/notes`;

    async function loadNotes() {
        try {
            setLoading(true);

            const data = await api.get<Note[]>(notesUrl);
            setNotes(data);
        } catch (error) {
            console.error("Failed to load notes:", error);
        } finally {
            setLoading(false);
        }
    }

    useEffect(() => {
        loadNotes();
    }, [canvasId, canvasToolId]);

    function resetForm() {
        setTitle("");
        setContent("");
        setEditingNoteId(null);
    }

    async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
        event.preventDefault();

        if (!title.trim()) return;

        const data: NoteRequest = {
            title: title.trim(),
            content: content,
        };

        try {
            setSaving(true);

            if (editingNoteId !== null) {
                await api.patch(
                    `${notesUrl}/${editingNoteId}`,
                    data
                );
            } else {
                await api.post(notesUrl, data);
            }

            resetForm();
            await loadNotes();
        } catch (error) {
            console.error("Failed to save note:", error);
        } finally {
            setSaving(false);
        }
    }

    function handleEdit(note: Note) {
        setEditingNoteId(note.id);
        setTitle(note.title);
        setContent(note.content);
    }

    async function handleDeleteNote(noteId: number) {
        try {
            await api.delete(`${notesUrl}/${noteId}`);
            await loadNotes();
        } catch (error) {
            console.error("Failed to delete note:", error);
        }
    }

    async function handleDeleteTool() {
        try {
            setDeleting(true);

            await deleteCanvasTool(canvasId, canvasToolId);
            await refreshCanvasTools();
        } catch (error) {
            console.error("Failed to delete Notes tool:", error);
        } finally {
            setDeleting(false);
        }
    }

    return (
        <div className="rounded-xl border border-white/10 bg-white/5 p-5 space-y-5">
            <div className="flex items-center justify-between">
                <h2 className="text-lg font-semibold">Notes</h2>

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
                    placeholder="Note title"
                    maxLength={255}
                    required
                    className="w-full rounded-lg border border-white/10 bg-black/20 px-3 py-2 outline-none"
                />

                <textarea
                    value={content}
                    onChange={(event) => setContent(event.target.value)}
                    placeholder="Write your note..."
                    rows={4}
                    className="w-full resize-y rounded-lg border border-white/10 bg-black/20 px-3 py-2 outline-none"
                />

                <div className="flex gap-2">
                    <button
                        type="submit"
                        disabled={saving || !title.trim()}
                        className="rounded-lg bg-white/10 px-4 py-2 hover:bg-white/20 disabled:opacity-50"
                    >
                        {saving
                            ? "Saving..."
                            : editingNoteId !== null
                                ? "Update Note"
                                : "Add Note"}
                    </button>

                    {editingNoteId !== null && (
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
                <h3 className="font-medium">Your Notes</h3>

                {loading ? (
                    <p className="text-sm text-white/50">Loading notes...</p>
                ) : notes.length === 0 ? (
                    <p className="text-sm text-white/50">
                        No notes yet. Create your first note above.
                    </p>
                ) : (
                    notes.map((note) => (
                        <div
                            key={note.id}
                            className="rounded-lg border border-white/10 bg-black/20 p-3 space-y-2"
                        >
                            <div className="flex items-start justify-between gap-3">
                                <h4 className="font-medium wrap-break-word">
                                    {note.title}
                                </h4>

                                <div className="flex shrink-0 gap-2">
                                    <button
                                        type="button"
                                        onClick={() => handleEdit(note)}
                                        className="text-sm text-blue-400 hover:text-blue-300"
                                    >
                                        Edit
                                    </button>

                                    <button
                                        type="button"
                                        onClick={() => handleDeleteNote(note.id)}
                                        className="text-sm text-red-400 hover:text-red-300"
                                    >
                                        Delete
                                    </button>
                                </div>
                            </div>

                            <p className="whitespace-pre-wrap wrap-break-word text-sm text-white/70">
                                {note.content}
                            </p>

                            <p className="text-xs text-white/40">
                                Updated: {new Date(note.updated_at).toLocaleString()}
                            </p>
                        </div>
                    ))
                )}
            </div>
        </div>
    );
}
