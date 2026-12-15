const AGENT_BASE_URL = (
    import.meta.env.VITE_AGENT_API_BASE_URL || "http://127.0.0.1:8010"
).replace(/\/$/, "");

export interface AgentAction {
    id: string;
    tool_id: string;
    action: string;
    canvas_tool_id?: number;
    payload: Record<string, unknown>;
    requires_confirmation: boolean;
}

export interface AgentPlan {
    plan_id: string;
    canvas_id: number;
    conversation_id: string;
    assistant_message: string;
    intent_summary: string;
    actions: AgentAction[];
    requires_confirmation: boolean;
    model_used: string;
    created_at: string;
}

export interface AgentActionResult {
    action_id: string;
    status: "succeeded" | "failed";
    message: string;
    data?: unknown;
}

export interface AgentExecutionResponse {
    plan: AgentPlan;
    results: AgentActionResult[];
    completed: boolean;
}

async function agentRequest<T>(path: string, body: unknown): Promise<T> {
    const token = localStorage.getItem("loom_token");
    if (!token) {
        throw new Error("Your Loom session has expired. Please log in again.");
    }

    const response = await fetch(`${AGENT_BASE_URL}${path}`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(body),
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
        const detail =
            typeof data.detail === "string"
                ? data.detail
                : JSON.stringify(data.detail ?? data);
        throw new Error(`Nexus Agent error (${response.status}): ${detail}`);
    }

    return data as T;
}

export function executeAgentPrompt(
    canvasId: number,
    message: string,
    conversationId?: string | null
) {
    return agentRequest<AgentExecutionResponse>("/v1/execute", {
        canvas_id: canvasId,
        message,
        conversation_id: conversationId || undefined,
    });
}

export function confirmAgentPlan(
    canvasId: number,
    conversationId: string,
    planId: string
) {
    return agentRequest<AgentExecutionResponse>("/v1/confirm", {
        canvas_id: canvasId,
        conversation_id: conversationId,
        plan_id: planId,
        confirmed: true,
    });
}

export function cancelAgentPlan(
    canvasId: number,
    conversationId: string,
    planId: string
) {
    return agentRequest<{ cancelled: boolean; message: string }>("/v1/cancel", {
        canvas_id: canvasId,
        conversation_id: conversationId,
        plan_id: planId,
    });
}
