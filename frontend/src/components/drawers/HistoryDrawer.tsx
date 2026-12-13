
import { useCallback, useEffect, useState } from "react";
import {
  PanelLeftOpen,
  Clock3,
  FileText,
  LogOut,
  Trash2,
} from "lucide-react";

import {
  getCanvases,
  deleteCanvas,
  type CanvasResponse,
} from "../../services/canvasApi";

interface HistoryDrawerProps {
  userName: string;
  onSelectCanvas: (canvasId: number) => void;
  onLogout: () => void;
}

export default function HistoryDrawer({
  userName,
  onSelectCanvas,
  onLogout,
}: HistoryDrawerProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  const [topHovered, setTopHovered] = useState(false);
  const [userHovered, setUserHovered] = useState(false);

  const [canvases, setCanvases] = useState<CanvasResponse[]>([]);
  const [loading, setLoading] = useState(true);

  const initials =
    userName
      ?.trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? "")
      .join("") || "U";

  const loadCanvases = useCallback(async () => {
    try {
      setLoading(true);
      const data = await getCanvases();

      const sortedCanvases = [...data].sort((a, b) => {
        const dateA = new Date(a.updated_at || a.created_at).getTime();
        const dateB = new Date(b.updated_at || b.created_at).getTime();

        return dateB - dateA;
      });

      setCanvases(sortedCanvases);
    } catch (error) {
      console.error("Failed to load canvas history:", error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCanvases();
  }, [loadCanvases]);

  async function handleDeleteCanvas(canvasId: number) {
    try {
      await deleteCanvas(canvasId);
      await loadCanvases();
    } catch (error) {
      console.error("Failed to delete canvas:", error);
    }
  }

  return (
    <aside
      className={`relative z-30 flex h-screen shrink-0 flex-col border-r border-slate-200 bg-white transition-all duration-300 dark:border-white/10 dark:bg-[#171526] ${isExpanded ? "w-[260px]" : "w-[68px]"
        }`}
    >
      {/* Nexus Header */}
      <div
        className={`flex h-[65px] shrink-0 items-center ${isExpanded ? "justify-between px-4" : "justify-center"
          }`}
      >
        {isExpanded ? (
          <>
            <div className="flex items-center gap-2">
              <span className="bg-gradient-to-br from-violet-500 to-indigo-600 bg-clip-text text-3xl font-black italic text-transparent">
                N
              </span>

              <span className="whitespace-nowrap text-sm font-bold text-slate-900 dark:text-white">
                NEXUS
              </span>
            </div>

            <button
              type="button"
              onClick={() => setIsExpanded(false)}
              title="Collapse drawer"
              className="rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-white/10"
            >
              <PanelLeftOpen
                size={19}
                className="rotate-180"
              />
            </button>
          </>
        ) : (
          <button
            type="button"
            onClick={() => setIsExpanded(true)}
            onMouseEnter={() => setTopHovered(true)}
            onMouseLeave={() => setTopHovered(false)}
            title="Expand drawer"
            className="flex h-10 w-10 items-center justify-center rounded-xl transition hover:bg-slate-100 dark:hover:bg-white/10"
          >
            {topHovered ? (
              <PanelLeftOpen size={21} />
            ) : (
              <span className="bg-gradient-to-br from-violet-500 to-indigo-600 bg-clip-text text-3xl font-black italic text-transparent">
                N
              </span>
            )}
          </button>
        )}
      </div>

      {/* Recent / History */}
      <div className="mt-5 flex min-h-0 flex-1 flex-col">
        {isExpanded ? (
          <>
            <div className="mb-3 flex items-center gap-2 px-4 text-xs font-semibold uppercase tracking-wider text-slate-400">
              <Clock3 size={15} />
              <span>Recent / History</span>
            </div>

            <div className="flex-1 space-y-1 overflow-y-auto px-2 pb-4">
              {loading ? (
                <p className="px-3 py-4 text-xs text-slate-400">
                  Loading history...
                </p>
              ) : canvases.length === 0 ? (
                <p className="px-3 py-4 text-xs text-slate-400">
                  No recent canvases
                </p>
              ) : (
                canvases.map((canvas) => (
                  <div
                    key={canvas.id}
                    className="group flex items-center gap-1 rounded-lg text-slate-600 transition hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-white/5"
                  >
                    <button
                      type="button"
                      onClick={() =>
                        onSelectCanvas(canvas.id)
                      }
                      title={canvas.title}
                      className="flex min-w-0 flex-1 items-center gap-3 px-3 py-2.5 text-left text-sm"
                    >
                      <FileText
                        size={16}
                        className="shrink-0"
                      />
                      <span className="truncate">
                        {canvas.title}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        handleDeleteCanvas(canvas.id)
                      }
                      title={`Delete ${canvas.title}`}
                      aria-label={`Delete ${canvas.title}`}
                      className="mr-1 rounded-md p-2 text-slate-400 opacity-0 transition hover:bg-red-100 hover:text-red-600 group-hover:opacity-100 dark:hover:bg-red-500/10 dark:hover:text-red-400"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                ))
              )}
            </div>
          </>
        ) : (
          <div className="flex justify-center">
            <div
              title="Recent / History"
              className="flex h-10 w-10 items-center justify-center rounded-lg text-slate-500 dark:text-slate-400"
            >
              <Clock3 size={20} />
            </div>
          </div>
        )}
      </div>

      {/* User Profile */}
      <div className="shrink-0 border-t border-slate-200 p-3 dark:border-white/10">
        {isExpanded ? (
          <div className="flex items-center gap-3 px-1 py-2">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-violet-500 to-indigo-600 text-xs font-bold text-white">
              {initials}
            </div>

            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-slate-800 dark:text-white">
                {userName || "User"}
              </p>
              <p className="text-xs text-slate-400">
                Account
              </p>
            </div>

            <button
              type="button"
              onClick={onLogout}
              title="Logout"
              className="rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 hover:text-red-500 dark:text-slate-400 dark:hover:bg-white/10 dark:hover:text-red-400"
            >
              <LogOut size={18} />
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setIsExpanded(true)}
            onMouseEnter={() => setUserHovered(true)}
            onMouseLeave={() => setUserHovered(false)}
            title={`${userName || "User"} — Expand drawer`}
            className="flex h-10 w-full items-center justify-center rounded-lg transition hover:bg-slate-100 dark:hover:bg-white/10"
          >
            {userHovered ? (
              <PanelLeftOpen size={21} />
            ) : (
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-violet-500 to-indigo-600 text-xs font-bold text-white">
                {initials}
              </span>
            )}
          </button>
        )}
      </div>
    </aside>
  );
}
