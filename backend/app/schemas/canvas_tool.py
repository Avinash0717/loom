
from datetime import date, datetime
from typing import Literal

from pydantic import BaseModel, Field


# --------------------------------
# Tasks
# --------------------------------

class TaskCreate(BaseModel):
    title: str = Field(min_length=1, max_length=255)
    description: str | None = None
    priority: Literal["low", "medium", "high"] = "medium"
    due_date: date | None = None


class TaskUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=1, max_length=255)
    description: str | None = None
    priority: Literal["low", "medium", "high"] | None = None
    due_date: date | None = None
    completed: bool | None = None


class TaskResponse(BaseModel):
    id: int
    canvas_tool_id: int
    title: str
    description: str | None
    priority: Literal["low", "medium", "high"]
    due_date: date | None
    completed: bool
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


# --------------------------------
# Notes
# --------------------------------

class NoteCreate(BaseModel):
    title: str = Field(min_length=1, max_length=255)
    content: str


class NoteUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=1, max_length=255)
    content: str | None = None


class NoteResponse(BaseModel):
    id: int
    canvas_tool_id: int
    title: str
    content: str
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


# --------------------------------
# Calendar
# --------------------------------

class CalendarEventCreate(BaseModel):
    title: str = Field(min_length=1, max_length=255)
    description: str | None = None
    start_at: datetime
    end_at: datetime


class CalendarEventUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=1, max_length=255)
    description: str | None = None
    start_at: datetime | None = None
    end_at: datetime | None = None


class CalendarEventResponse(BaseModel):
    id: int
    canvas_tool_id: int
    title: str
    description: str | None
    start_at: datetime
    end_at: datetime
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


# --------------------------------
# Inventory Categories
# --------------------------------

class InventoryCategoryCreate(BaseModel):
    name: str = Field(min_length=1, max_length=100)


class InventoryCategoryResponse(BaseModel):
    id: int
    user_id: int
    name: str
    created_at: datetime

    model_config = {"from_attributes": True}


# --------------------------------
# Inventory Items
# --------------------------------

class InventoryItemCreate(BaseModel):
    name: str = Field(min_length=1, max_length=255)
    description: str | None = None
    category_id: int | None = None
    quantity: float = Field(default=0, ge=0)
    unit: str = Field(min_length=1, max_length=50)


class InventoryItemUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=1, max_length=255)
    description: str | None = None
    category_id: int | None = None
    quantity: float | None = Field(default=None, ge=0)
    unit: str | None = Field(default=None, min_length=1, max_length=50)


class InventoryItemResponse(BaseModel):
    id: int
    canvas_tool_id: int
    name: str
    description: str | None
    category_id: int | None
    quantity: float
    unit: str
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}
