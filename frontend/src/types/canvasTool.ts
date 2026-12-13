
export type TaskPriority = "low" | "medium" | "high";

export type TaskFilter = "all" | "active" | "completed";

export interface Task {
    id: number;
    canvas_tool_id: number;
    title: string;
    description: string | null;
    priority: TaskPriority;
    due_date: string | null;
    completed: boolean;
    created_at: string;
    updated_at: string;
}

export interface TaskRequest {
    title: string;
    description: string | null;
    priority: TaskPriority;
    due_date: string | null;
}

export interface Note {
    id: number;
    canvas_tool_id: number;
    title: string;
    content: string;
    created_at: string;
    updated_at: string;
}

export interface NoteRequest {
    title: string;
    content: string;
}

export interface CalendarEvent {
    id: number;
    canvas_tool_id: number;
    title: string;
    description: string | null;
    start_at: string;
    end_at: string;
    created_at: string;
    updated_at: string;
}

export interface CalendarEventRequest {
    title: string;
    description: string | null;
    start_at: string;
    end_at: string;
}

// Inventory Categories

export interface InventoryCategory {
    id: number;
    user_id: number;
    name: string;
    created_at: string;
}

export interface InventoryCategoryRequest {
    name: string;
}

// Inventory Items

export interface InventoryItem {
    id: number;
    canvas_tool_id: number;
    name: string;
    description: string | null;
    category_id: number | null;
    quantity: number;
    unit: string;
    created_at: string;
    updated_at: string;
}

export interface InventoryItemRequest {
    name: string;
    description: string | null;
    category_id: number | null;
    quantity: number;
    unit: string;
}
