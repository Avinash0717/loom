
import { useCallback, useEffect, useRef, useState } from "react";

import {
    ReactFlow,
    Background,
    BackgroundVariant,
    applyNodeChanges,
    type OnMove,
    type Node,
    type NodeProps,
    type NodeChange,
    type ReactFlowInstance,
} from "@xyflow/react";

import "@xyflow/react/dist/style.css";

import {
    Sun,
    Moon,
    MousePointer2,
    Hand,
    Plus,
    Minus,
    Maximize2,
} from "lucide-react";

import { logout } from "../../services/authApi";
import { executeAgentPrompt, confirmAgentPlan, cancelAgentPlan, type AgentPlan, type AgentExecutionResponse } from "../../services/agentApi";
import { CanvasProvider } from "./CanvasContext";
import { useTheme } from "../../ThemeContext";

import {
    sendPrompt,
    getCanvas,
    getCanvases,
    getCanvasTools,
    addCanvasTool,
    updateCanvasTool,
    type CanvasResponse,
    type CanvasToolResponse,
} from "../../services/canvasApi";

import CanvasMenu from "../drawers/CanvasMenu";
import PromptDrawer from "../drawers/PromptDrawer";
import { TOOL_COMPONENTS } from "../../tools";

function ToolNode({ data }: NodeProps) {
    const toolId = data.toolId as keyof typeof TOOL_COMPONENTS;
    const canvasId = data.canvasId as number;
    const canvasToolId = data.canvasToolId as number;

    const ToolComponent = TOOL_COMPONENTS[toolId];

    if (!ToolComponent) {
        return (
            <div className="rounded-xl border border-red-500/30 bg-red-950 p-4 text-sm text-red-300">
                Unknown tool: {String(toolId)}
            </div>
        );
    }

    return (
        <ToolComponent
            canvasId={canvasId}
            canvasToolId={canvasToolId}
        />
    );
}

interface CanvasPageProps {
    canvasId: number;
    userName: string;
    onHome: () => void;
    onLogout: () => void;
    onSelectCanvas: (canvasId: number) => void;
    onCanvasUpdated: () => void;
    initialPrompt?: string;
    onInitialPromptHandled?: () => void;
}

export default function CanvasPage({
    canvasId,
    userName,
    onHome,
    onLogout,
    onSelectCanvas,
    onCanvasUpdated,
    initialPrompt,
    onInitialPromptHandled,
}: CanvasPageProps) {
    const [zoom, setZoom] = useState(1);
    const [flowInstance, setFlowInstance] =
        useState<ReactFlowInstance | null>(null);

    const [canvas, setCanvas] = useState<
        Awaited<ReturnType<typeof getCanvas>> | null
    >(null);

    const [canvases, setCanvases] = useState<CanvasResponse[]>([]);
    const [loadingCanvases, setLoadingCanvases] = useState(true);

    const [prompt, setPrompt] = useState("");
    const [sendingPrompt, setSendingPrompt] = useState(false);
    const [conversationId, setConversationId] = useState<string | null>(() => localStorage.getItem(`nexus_conversation_${canvasId}`));
    const [pendingConfirmation, setPendingConfirmation] = useState<{ message: string; plan: AgentPlan } | null>(null);
    const [confirmingPlan, setConfirmingPlan] = useState(false);
    const initialPromptHandledForRef = useRef<number | null>(null);

    const [nodes, setNodes] = useState<Node[]>([]);

    const [toolLibraryOpen, setToolLibraryOpen] = useState(false);
    const [layersOpen, setLayersOpen] = useState(false);
    const [assistantOpen, setAssistantOpen] = useState(true);

    const { isDark: darkMode, toggleTheme } = useTheme();
    const [interactive, setInteractive] = useState(true);
    const [panMode, setPanMode] = useState(false);

    const workspaceRef = useRef<HTMLElement | null>(null);

    const loadCanvasTools = useCallback(async () => {
        try {
            const tools = await getCanvasTools(canvasId);

            const newNodes: Node[] = tools.map(
                (tool: CanvasToolResponse) => ({
                    id: tool.id.toString(),
                    type: "tool",
                    position: tool.position,
                    data: {
                        toolId: tool.tool_id,
                        canvasId,
                        canvasToolId: tool.id,
                    },
                })
            );

            setNodes(newNodes);
        } catch (error) {
            console.error("Failed to load canvas tools:", error);
        }
    }, [canvasId]);

    const handleAddTool = useCallback(
        async (toolId: string) => {
            if (!flowInstance || !workspaceRef.current) return;

            try {
                const bounds = workspaceRef.current.getBoundingClientRect();

                const position = flowInstance.screenToFlowPosition({
                    x: bounds.left + bounds.width / 2,
                    y: bounds.top + bounds.height / 2,
                });

                await addCanvasTool(canvasId, toolId, position);
                await loadCanvasTools();
            } catch (error) {
                console.error(`Failed to add ${toolId} tool:`, error);
            }
        },
        [canvasId, flowInstance, loadCanvasTools]
    );

    const loadCanvases = useCallback(async () => {
        try {
            setLoadingCanvases(true);
            const data = await getCanvases();
            setCanvases(
                [...data].sort(
                    (a, b) =>
                        new Date(b.updated_at).getTime() -
                        new Date(a.updated_at).getTime()
                )
            );
        } catch (error) {
            console.error("Failed to load canvas history:", error);
        } finally {
            setLoadingCanvases(false);
        }
    }, []);

    const handleNodesChange = useCallback((changes: NodeChange[]) => {
        setNodes((currentNodes) =>
            applyNodeChanges(changes, currentNodes)
        );
    }, []);

    const handleNodeDragStop = useCallback(
        (_event: MouseEvent | TouchEvent, node: Node) => {
            updateCanvasTool(
                canvasId,
                Number(node.id),
                {
                    x: node.position.x,
                    y: node.position.y,
                }
            ).catch((error) => {
                console.error("Failed to save tool position:", error);
            });
        },
        [canvasId]
    );

    useEffect(() => {
        async function loadCanvas() {
            try {
                const data = await getCanvas(canvasId);
                setCanvas(data);
                await loadCanvasTools();
            } catch (error) {
                console.error("Failed to load canvas:", error);
            }
        }

        loadCanvas();
    }, [canvasId, loadCanvasTools]);

    useEffect(() => {
        loadCanvases();
    }, [loadCanvases]);

    useEffect(() => {
        setConversationId(localStorage.getItem(`nexus_conversation_${canvasId}`));
        setPendingConfirmation(null);
    }, [canvasId]);

    useEffect(() => {
        if (!initialPrompt || initialPromptHandledForRef.current === canvasId) return;
        initialPromptHandledForRef.current = canvasId;
        void handleSendPrompt(initialPrompt);
        onInitialPromptHandled?.();
    }, [canvasId, initialPrompt, onInitialPromptHandled, handleSendPrompt]);

    const handleMove = useCallback<OnMove>(
        (_event, viewport) => {
            setZoom(viewport.zoom);
        },
        []
    );

    function formatAgentResponse(result: AgentExecutionResponse) {
        const lines = result.results.map((item) => {
            const status = item.status === "succeeded" ? "✓" : "✕";
            const details = item.data === undefined
                ? ""
                : `\n${JSON.stringify(item.data, null, 2)}`;
            return `${status} ${item.message}${details}`;
        });
        return lines.length ? `${result.plan.assistant_message}\n\n${lines.join("\n")}` : result.plan.assistant_message;
    }

    async function handleSendPrompt(messageOverride?: string) {
        const trimmedPrompt = (messageOverride ?? prompt).trim();
        if (!trimmedPrompt || sendingPrompt || pendingConfirmation) return;
        try {
            setSendingPrompt(true);
            const result = await executeAgentPrompt(canvasId, trimmedPrompt, conversationId);
            const nextConversationId = result.plan.conversation_id;
            setConversationId(nextConversationId);
            localStorage.setItem(`nexus_conversation_${canvasId}`, nextConversationId);

            if (result.plan.requires_confirmation) {
                setPendingConfirmation({ message: trimmedPrompt, plan: result.plan });
                setPrompt("");
                return;
            }

            await sendPrompt(canvasId, trimmedPrompt, formatAgentResponse(result));
            await loadCanvasTools();
            setCanvas(await getCanvas(canvasId));
            onCanvasUpdated();
            setPrompt("");
        } catch (error) {
            console.error("Failed to execute Nexus prompt:", error);
            window.alert(error instanceof Error ? error.message : "Nexus could not process this request.");
        } finally {
            setSendingPrompt(false);
        }
    }

    async function handleConfirmPlan() {
        if (!pendingConfirmation || confirmingPlan) return;
        try {
            setConfirmingPlan(true);
            const result = await confirmAgentPlan(canvasId, pendingConfirmation.plan.conversation_id, pendingConfirmation.plan.plan_id);
            await sendPrompt(canvasId, pendingConfirmation.message, formatAgentResponse(result));
            setPendingConfirmation(null);
            await loadCanvasTools();
            setCanvas(await getCanvas(canvasId));
            onCanvasUpdated();
        } catch (error) {
            console.error("Failed to confirm Nexus action:", error);
            window.alert(error instanceof Error ? error.message : "The action could not be confirmed.");
        } finally {
            setConfirmingPlan(false);
        }
    }

    async function handleCancelPlan() {
        if (!pendingConfirmation) return;
        try {
            await cancelAgentPlan(
                canvasId,
                pendingConfirmation.plan.conversation_id,
                pendingConfirmation.plan.plan_id
            );
            await sendPrompt(canvasId, pendingConfirmation.message, "Cancelled. No changes were made.");
            setPendingConfirmation(null);
            setCanvas(await getCanvas(canvasId));
        } catch (error) {
            console.error("Failed to record cancelled action:", error);
        }
    }

    async function handleLogout() {
        try {
            await logout();
        } catch (error) {
            console.error("Logout failed:", error);
        } finally {
            localStorage.removeItem("loom_token");
            onLogout();
        }
    }

    const initials =
        userName.trim().split(/\s+/).slice(0, 2)
            .map((part) => part[0]?.toUpperCase() ?? "")
            .join("") || "U";

    const shell = darkMode
        ? "bg-[#11101d] text-white"
        : "bg-[#f5f5fa] text-slate-900";

    const header = darkMode
        ? "bg-[#191827] border-white/10"
        : "bg-white border-slate-200";

    const muted = darkMode ? "text-slate-400" : "text-slate-500";

    const canvasBackground = darkMode ? "#11101d" : "#f8f8fc";

    const controlPanel = darkMode
        ? "border-white/10 bg-[#191827] text-slate-200 shadow-black/30"
        : "border-slate-200 bg-white text-slate-700 shadow-slate-900/10";

    const controlHover = darkMode
        ? "hover:bg-white/10"
        : "hover:bg-slate-100";

    const activeControl = "bg-purple-500/15 text-purple-400";

    return (
        <div className={`relative h-screen w-screen overflow-hidden ${shell}`}>
            {/* Top navigation */}
            <header className={`absolute left-0 right-0 top-0 z-30 flex h-16 items-center justify-between border-b px-5 ${header}`}>
                <div className="flex min-w-0 items-center gap-8">
                    <div className="flex shrink-0 items-center gap-2">
                        <span className="bg-gradient-to-br from-purple-400 to-violet-600 bg-clip-text text-3xl font-black italic text-transparent">
                            N
                        </span>
                        <span className="text-sm font-bold tracking-tight">
                            NEXUS
                        </span>
                    </div>

                    <div className="hidden h-7 w-px bg-current opacity-10 sm:block" />

                    <div className={`max-w-[300px] truncate text-xs ${muted}`}>
                        {canvas?.title ?? "Loading canvas..."}
                    </div>
                </div>

                <div className="flex shrink-0 items-center gap-3">
                    <button
                        type="button"
                        onClick={toggleTheme}
                        title={darkMode ? "Switch to day mode" : "Switch to night mode"}
                        className={`rounded-full border p-2 transition ${darkMode
                            ? "border-white/10 bg-white/5 text-purple-300 hover:bg-white/10"
                            : "border-slate-200 bg-slate-100 text-amber-500 hover:bg-slate-200"
                            }`}
                    >
                        {darkMode ? <Sun size={17} /> : <Moon size={17} />}
                    </button>

                    {/* Same initials avatar used in the home/history drawer */}
                    <div
                        title={userName || "User"}
                        className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-violet-500 to-indigo-600 text-xs font-bold text-white shadow-sm"
                    >
                        {initials}
                    </div>
                </div>
            </header>

            {/* Canvas navigation */}
            <CanvasMenu
                open={toolLibraryOpen}
                onToggle={() => {
                    setToolLibraryOpen((current) => !current);
                    setLayersOpen(false);
                }}
                layersOpen={layersOpen}
                onToggleLayers={() => {
                    setLayersOpen((current) => !current);
                    setToolLibraryOpen(false);
                }}
                onHome={onHome}
                onLogout={handleLogout}
                onSelectCanvas={onSelectCanvas}
                currentCanvasId={canvasId}
                canvases={canvases}
                loadingCanvases={loadingCanvases}
                darkMode={darkMode}
                onAddTool={handleAddTool}
            />

            {/* Workspace */}
            <main
                ref={workspaceRef}
                className="absolute bottom-0 top-16 transition-all duration-200"
                style={{
                    left: toolLibraryOpen || layersOpen
                        ? (toolLibraryOpen ? 280 : 310)
                        : 60,
                    right: assistantOpen ? 320 : 0,
                    backgroundColor: canvasBackground,
                }}
            >
                <CanvasProvider refreshCanvasTools={loadCanvasTools}>
                    <ReactFlow
                        proOptions={{ hideAttribution: true }}
                        nodes={nodes}
                        edges={[]}
                        nodeTypes={{ tool: ToolNode }}
                        onNodesChange={handleNodesChange}
                        onNodeDragStop={handleNodeDragStop}
                        onMove={handleMove}
                        onInit={setFlowInstance}
                        nodesDraggable={interactive && !panMode}
                        nodesConnectable={interactive}
                        elementsSelectable={interactive && !panMode}
                        panOnDrag={panMode ? true : [1]}
                        selectionOnDrag={interactive && !panMode}
                        fitView
                        fitViewOptions={{
                            padding: 0.2,
                            minZoom: 0.5,
                            maxZoom: 1.2,
                        }}
                        minZoom={0.1}
                        maxZoom={4}
                        zoomOnScroll
                        zoomOnPinch
                    >
                        <Background
                            variant={BackgroundVariant.Dots}
                            gap={20}
                            size={1}
                            color={darkMode ? "#77718f" : "#b8b5c8"}
                        />
                    </ReactFlow>
                </CanvasProvider>

                {/* Unified canvas controls */}
                <div className="absolute bottom-5 left-5 z-10 flex items-end gap-2">
                    {/* Vertical zoom control */}
                    <div className={`flex w-10 flex-col items-center overflow-hidden rounded-xl border shadow-lg ${controlPanel}`}>
                        <button
                            type="button"
                            title="Zoom in"
                            onClick={() => flowInstance?.zoomIn()}
                            className={`flex h-10 w-full items-center justify-center ${controlHover}`}
                        >
                            <Plus size={17} />
                        </button>

                        <div className={`flex h-9 w-full items-center justify-center border-y text-[10px] font-semibold tabular-nums ${darkMode ? "border-white/10" : "border-slate-200"
                            }`}>
                            {Math.round(zoom * 100)}%
                        </div>

                        <button
                            type="button"
                            title="Zoom out"
                            onClick={() => flowInstance?.zoomOut()}
                            className={`flex h-10 w-full items-center justify-center ${controlHover}`}
                        >
                            <Minus size={17} />
                        </button>

                        <button
                            type="button"
                            title="Fit canvas to view"
                            onClick={() => flowInstance?.fitView({ padding: 0.15 })}
                            className={`flex h-10 w-full items-center justify-center border-t ${darkMode ? "border-white/10" : "border-slate-200"
                                } ${controlHover}`}
                        >
                            <Maximize2 size={15} />
                        </button>
                    </div>

                    {/* Horizontal interaction controls */}
                    <div className={`flex h-10 items-center gap-1 rounded-xl border p-1 shadow-lg ${controlPanel}`}>
                        <button
                            type="button"
                            title="Select and interact"
                            aria-pressed={!panMode}
                            onClick={() => setPanMode(false)}
                            disabled={!interactive}
                            className={`flex h-8 w-9 items-center justify-center rounded-lg transition disabled:cursor-not-allowed disabled:opacity-40 ${!panMode ? activeControl : controlHover
                                }`}
                        >
                            <MousePointer2 size={17} />
                        </button>

                        <button
                            type="button"
                            title="Pan workspace"
                            aria-pressed={panMode}
                            onClick={() => setPanMode(true)}
                            className={`flex h-8 w-9 items-center justify-center rounded-lg transition ${panMode ? activeControl : controlHover
                                }`}
                        >
                            <Hand size={17} />
                        </button>

                        <div className={`mx-1 h-5 w-px ${darkMode ? "bg-white/15" : "bg-slate-200"
                            }`} />

                        <button
                            type="button"
                            role="switch"
                            aria-checked={interactive}
                            title={interactive ? "Disable node interaction" : "Enable node interaction"}
                            onClick={() => {
                                setInteractive((current) => !current);
                                setPanMode(false);
                            }}
                            className={`relative mx-1 flex h-6 w-11 shrink-0 items-center rounded-full transition-colors ${interactive
                                ? "bg-purple-500"
                                : darkMode
                                    ? "bg-slate-600"
                                    : "bg-slate-300"
                                }`}
                        >
                            <span
                                className={`absolute left-1 top-1/2 h-4 w-4 -translate-y-1/2 rounded-full bg-white shadow-sm transition-transform ${interactive ? "translate-x-5" : "translate-x-0"
                                    }`}
                            />
                        </button>
                    </div>
                </div>
            </main>

            {/* Nexus assistant */}
            <PromptDrawer
                prompts={canvas?.prompts ?? []}
                prompt={prompt}
                onPromptChange={setPrompt}
                onSend={handleSendPrompt}
                sending={sendingPrompt}
                open={assistantOpen}
                onToggle={() => setAssistantOpen((current) => !current)}
                darkMode={darkMode}
                userName={userName}
                pendingConfirmation={pendingConfirmation ? `${pendingConfirmation.message}\n\n${pendingConfirmation.plan.assistant_message}` : null}
                confirming={confirmingPlan}
                onConfirm={handleConfirmPlan}
                onCancel={handleCancelPlan}
            />
        </div>
    );
}
