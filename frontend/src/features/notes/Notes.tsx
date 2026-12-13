
import { useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import {
    FileText,
    Plus,
    Search,
    StickyNote,
    X,
    Pencil,
    Clock3,
} from "lucide-react";

import type { ToolProps } from "../../tools";
import { useCanvas } from "../../components/canvas/CanvasContext";
import { deleteCanvasTool } from "../../services/canvasApi";
import { api } from "../../services/api";
import type { Note, NoteRequest } from "../../types/canvasTool";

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
} from "../../ToolUI";

export default function Notes({ canvasId, canvasToolId }: ToolProps) {
    const { refreshCanvasTools } = useCanvas();

    const [notes, setNotes] = useState<Note[]>([]);
    const [title, setTitle] = useState("");
    const [content, setContent] = useState("");
    const [editingNoteId, setEditingNoteId] = useState<number | null>(null);

    const [search, setSearch] = useState("");
    const [editorOpen, setEditorOpen] = useState(false);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [deleting, setDeleting] = useState(false);

    const notesUrl = `/canvas/${canvasId}/tools/${canvasToolId}/notes`;

    async function loadNotes() {
        try {
            setLoading(true);
            setNotes(await api.get<Note[]>(notesUrl));
        } catch (error) {
            console.error("Failed to load notes:", error);
        } finally {
            setLoading(false);
        }
    }

    useEffect(() => {
        void loadNotes();
    }, [canvasId, canvasToolId]);

    const visibleNotes = useMemo(() => {
        const query = search.trim().toLowerCase();

        return [...notes]
            .filter((note) =>
                !query ||
                note.title.toLowerCase().includes(query) ||
                note.content.toLowerCase().includes(query)
            )
            .sort(
                (a, b) =>
                    new Date(b.updated_at).getTime() -
                    new Date(a.updated_at).getTime()
            );
    }, [notes, search]);

    function resetEditor() {
        setTitle("");
        setContent("");
        setEditingNoteId(null);
        setEditorOpen(false);
    }

    function openNewNote() {
        setTitle("");
        setContent("");
        setEditingNoteId(null);
        setEditorOpen(true);
    }

    function handleEdit(note: Note) {
        setEditingNoteId(note.id);
        setTitle(note.title);
        setContent(note.content);
        setEditorOpen(true);
    }

    async function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (!title.trim()) return;

        const data: NoteRequest = {
            title: title.trim(),
            content,
        };

        try {
            setSaving(true);

            if (editingNoteId !== null) {
                await api.patch(`${notesUrl}/${editingNoteId}`, data);
            } else {
                await api.post(notesUrl, data);
            }

            resetEditor();
            await loadNotes();
        } catch (error) {
            console.error("Failed to save note:", error);
        } finally {
            setSaving(false);
        }
    }

    async function handleDeleteNote(noteId: number) {
        if (!window.confirm("Delete this note?")) return;

        try {
            await api.delete(`${notesUrl}/${noteId}`);

            if (editingNoteId === noteId) resetEditor();
            await loadNotes();
        } catch (error) {
            console.error("Failed to delete note:", error);
        }
    }

    async function handleDeleteTool() {
        if (!window.confirm("Remove this Notes tool from the canvas?")) return;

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
        <ToolFrame>
            <ToolHeader
                title="Notes"
                description="A space for your ideas and thoughts."
                icon={<StickyNote size={19} />}
                onDelete={handleDeleteTool}
                deleting={deleting}
            />

            <ToolBody>
                {editorOpen ? (
                    <ToolPanel>
                        <div className="mb-3 flex items-center justify-between">
                            <div>
                                <h3 className="text-xs font-semibold">
                                    {editingNoteId !== null ? "Edit note" : "New note"}
                                </h3>
                                <p className="mt-0.5 text-[10px] text-slate-400">
                                    Your changes are saved to this workspace.
                                </p>
                            </div>
                            <button type="button" onClick={resetEditor} className="text-slate-400 hover:text-slate-700 dark:hover:text-white">
                                <X size={16} />
                            </button>
                        </div>

                        <form onSubmit={handleSubmit} className="space-y-3">
                            <ToolInput
                                value={title}
                                onChange={(event) => setTitle(event.target.value)}
                                placeholder="Give your note a title..."
                                maxLength={255}
                                required
                                autoFocus
                            />

                            <ToolTextarea
                                value={content}
                                onChange={(event) => setContent(event.target.value)}
                                placeholder="Start writing..."
                                rows={9}
                                className="min-h-[180px] leading-relaxed"
                            />

                            <div className="flex justify-end gap-2">
                                <ToolButton onClick={resetEditor}>Cancel</ToolButton>
                                <ToolButton type="submit" variant="primary" disabled={saving || !title.trim()}>
                                    {saving ? "Saving..." : editingNoteId !== null ? "Save changes" : "Save note"}
                                </ToolButton>
                            </div>
                        </form>
                    </ToolPanel>
                ) : (
                    <ToolButton variant="primary" className="w-full" onClick={openNewNote}>
                        <Plus size={15} /> Create a note
                    </ToolButton>
                )}

                <ToolDivider />

                <div className="space-y-3">
                    <ToolSectionTitle>
                        Your notebook
                        <span className="font-normal text-slate-400">{notes.length} notes</span>
                    </ToolSectionTitle>

                    <div className="relative">
                        <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                        <input
                            value={search}
                            onChange={(event) => setSearch(event.target.value)}
                            placeholder="Search your notes..."
                            className="w-full rounded-lg border border-slate-200 bg-white py-2.5 pl-9 pr-3 text-xs outline-none focus:border-violet-400 dark:border-white/10 dark:bg-[#11101d]"
                        />
                    </div>

                    {loading ? (
                        <p className="py-6 text-center text-xs text-slate-400">Loading notes...</p>
                    ) : visibleNotes.length === 0 ? (
                        <ToolEmpty
                            icon={<FileText size={20} />}
                            title={search ? "No notes found" : "Your notebook is empty"}
                            description={search ? "Try searching for something else." : "Create a note to capture your first idea."}
                        />
                    ) : (
                        <div className="max-h-[390px] space-y-2 overflow-y-auto pr-1">
                            {visibleNotes.map((note) => (
                                <article
                                    key={note.id}
                                    className="group rounded-xl border border-slate-200 bg-white p-3 transition hover:border-violet-300 hover:shadow-sm dark:border-white/10 dark:bg-[#11101d] dark:hover:border-violet-400/30"
                                >
                                    <div className="flex items-start gap-2">
                                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-amber-50 text-amber-600 dark:bg-amber-500/10 dark:text-amber-300">
                                            <FileText size={15} />
                                        </div>

                                        <button
                                            type="button"
                                            onClick={() => handleEdit(note)}
                                            className="min-w-0 flex-1 text-left"
                                        >
                                            <h4 className="break-words text-xs font-semibold">{note.title}</h4>
                                            <p className="mt-1 line-clamp-3 whitespace-pre-wrap break-words text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
                                                {note.content || "No content"}
                                            </p>
                                        </button>

                                        <div className="flex shrink-0 gap-1 opacity-100 sm:opacity-0 sm:group-hover:opacity-100">
                                            <button type="button" onClick={() => handleEdit(note)} title="Edit note" className="rounded-md p-1.5 text-slate-400 hover:bg-violet-50 hover:text-violet-600 dark:hover:bg-violet-500/10">
                                                <Pencil size={13} />
                                            </button>
                                            <button type="button" onClick={() => handleDeleteNote(note.id)} title="Delete note" className="rounded-md p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-500/10">
                                                <X size={14} />
                                            </button>
                                        </div>
                                    </div>

                                    <div className="mt-3 flex items-center gap-1.5 text-[9px] text-slate-400">
                                        <Clock3 size={11} />
                                        Updated {new Date(note.updated_at).toLocaleDateString()}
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
