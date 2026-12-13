
import {
    Home,
    Layers,
    Boxes,
    CheckSquare,
    FileText,
    CalendarDays,
    Package,
    X,
    LogOut,
    Clock3,
    Trash2,
} from "lucide-react";

import type { CanvasResponse } from "../../services/canvasApi";

interface CanvasMenuProps {
    open: boolean;
    onToggle: () => void;
    layersOpen: boolean;
    onToggleLayers: () => void;
    onHome: () => void;
    onLogout: () => void;
    onSelectCanvas: (canvasId: number) => void;
    currentCanvasId: number;
    canvases: CanvasResponse[];
    loadingCanvases: boolean;
    darkMode: boolean;
    onAddTool: (toolId: string) => void;
}

const tools = [
    { name: "Tasks", description: "Track and manage your tasks.", icon: CheckSquare },
    { name: "Notes", description: "Capture ideas and information.", icon: FileText },
    { name: "Calendar", description: "Schedule events and deadlines.", icon: CalendarDays },
    { name: "Inventory", description: "Keep track of your items and stock.", icon: Package },
];

export default function CanvasMenu({
    open,
    onToggle,
    layersOpen,
    onToggleLayers,
    onHome,
    onLogout,
    onSelectCanvas,
    currentCanvasId,
    canvases,
    loadingCanvases,
    darkMode,
    onAddTool,
}: CanvasMenuProps) {
    const panel = darkMode
        ? "bg-[#191827] border-white/10 text-white"
        : "bg-white border-slate-200 text-slate-900";

    const muted = darkMode ? "text-slate-400" : "text-slate-500";
    const hover = darkMode ? "hover:bg-white/10" : "hover:bg-slate-100";

    return (
        <div className="absolute left-0 top-16 bottom-0 z-20 flex">
            {/* Navigation rail */}
            <div className={`flex w-[60px] shrink-0 flex-col items-center border-r py-4 ${panel}`}>
                <div className="flex flex-col items-center gap-3">
                    <button
                        type="button"
                        onClick={onHome}
                        title="Home"
                        className={`rounded-lg p-2.5 ${hover}`}
                    >
                        <Home size={19} />
                    </button>

                    <button
                        type="button"
                        onClick={onToggleLayers}
                        title="Canvas history"
                        className={`rounded-lg p-2.5 ${layersOpen
                                ? "bg-purple-500/15 text-purple-500"
                                : hover
                            }`}
                    >
                        <Layers size={19} />
                    </button>

                    <button
                        type="button"
                        onClick={onToggle}
                        title="Tool Library"
                        className={`rounded-lg p-2.5 ${open
                                ? "bg-purple-500/15 text-purple-500"
                                : hover
                            }`}
                    >
                        <Boxes size={19} />
                    </button>
                </div>

                <div className="mt-auto">
                    <button
                        type="button"
                        onClick={onLogout}
                        title="Logout"
                        className={`rounded-lg p-2.5 transition hover:bg-red-500/10 hover:text-red-500 ${muted}`}
                    >
                        <LogOut size={19} />
                    </button>
                </div>
            </div>

            {/* Canvas history panel */}
            {layersOpen && (
                <aside className={`flex w-[250px] flex-col border-r shadow-xl ${panel}`}>
                    <div className="flex h-[58px] shrink-0 items-center justify-between border-b border-inherit px-4">
                        <div className="flex items-center gap-2">
                            <Clock3 size={16} className={muted} />
                            <h2 className="text-sm font-semibold">Recent canvases</h2>
                        </div>
                        <button
                            type="button"
                            onClick={onToggleLayers}
                            title="Close canvas history"
                            className={`rounded-md p-1.5 ${muted} ${hover}`}
                        >
                            <X size={16} />
                        </button>
                    </div>

                    <div className="flex-1 space-y-1 overflow-y-auto p-2">
                        {loadingCanvases ? (
                            <p className={`px-3 py-4 text-xs ${muted}`}>
                                Loading canvases...
                            </p>
                        ) : canvases.length === 0 ? (
                            <p className={`px-3 py-4 text-xs ${muted}`}>
                                No canvases yet.
                            </p>
                        ) : (
                            canvases.map((canvas) => (
                                <button
                                    key={canvas.id}
                                    type="button"
                                    onClick={() => onSelectCanvas(canvas.id)}
                                    title={canvas.title}
                                    className={`flex w-full items-center gap-3 rounded-lg px-3 py-3 text-left text-sm transition ${currentCanvasId === canvas.id
                                            ? "bg-purple-500/15 text-purple-500"
                                            : `${muted} ${hover}`
                                        }`}
                                >
                                    <FileText size={16} className="shrink-0" />
                                    <span className="min-w-0 flex-1 truncate">
                                        {canvas.title}
                                    </span>
                                    {currentCanvasId === canvas.id && (
                                        <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-purple-500" />
                                    )}
                                </button>
                            ))
                        )}
                    </div>
                </aside>
            )}

            {/* Tool Library panel */}
            {open && (
                <aside className={`flex w-[220px] flex-col border-r shadow-xl ${panel}`}>
                    <div className="flex h-[58px] items-center justify-between border-b border-inherit px-4">
                        <h2 className="text-sm font-semibold">Tool Library</h2>
                        <button
                            type="button"
                            onClick={onToggle}
                            title="Close Tool Library"
                            className={`rounded-md p-1.5 ${muted} ${hover}`}
                        >
                            <X size={16} />
                        </button>
                    </div>

                    <div className="flex-1 space-y-2 overflow-y-auto p-3">
                        {tools.map((tool) => {
                            const Icon = tool.icon;

                            return (
                                <button
                                    key={tool.name}
                                    type="button"
                                    onClick={() => onAddTool(tool.name.toLowerCase())}
                                    title={`Add ${tool.name} to canvas`}
                                    className={`flex w-full items-center gap-3 rounded-xl border border-transparent p-3 text-left transition hover:border-purple-500/30 hover:bg-purple-500/10 ${hover
                                        }`}
                                >
                                    <div
                                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${darkMode ? "bg-white/5" : "bg-slate-100"
                                            }`}
                                    >
                                        <Icon size={19} className={muted} />
                                    </div>

                                    <div className="min-w-0">
                                        <p className="text-xs font-semibold">{tool.name}</p>
                                        <p className={`mt-1 text-[10px] leading-relaxed ${muted}`}>
                                            {tool.description}
                                        </p>
                                    </div>
                                </button>
                            );
                        })}
                    </div>

                    <div className={`border-t border-inherit p-3 text-center text-[10px] ${muted}`}>
                        Workspace Tools
                    </div>
                </aside>
            )}
        </div>
    );
}
