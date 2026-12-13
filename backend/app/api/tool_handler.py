
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.db.database import get_db

from app.models import (
    Canvas,
    CanvasTool,
    User,
    Task,
    Note,
    CalendarEvent,
    InventoryItem,
    InventoryCategory,
    Tool
)

from app.schemas.canvas import (
    CanvasToolResponse,
    CanvasToolUpdate,
    CanvasToolCreate
)

from app.schemas.canvas_tool import (
    TaskCreate,
    TaskUpdate,
    TaskResponse,
    NoteCreate,
    NoteUpdate,
    NoteResponse,
    CalendarEventCreate,
    CalendarEventUpdate,
    CalendarEventResponse,
    InventoryCategoryCreate,
    InventoryCategoryResponse,
    InventoryItemCreate,
    InventoryItemUpdate,
    InventoryItemResponse,
)

from .user import get_current_user


router = APIRouter(
    prefix="/api/v1/canvas",
    tags=["Tool Handler"]
)


# --------------------------------
# General Canvas Tool Operations
# --------------------------------

# will be handled by agent later on when manual working is removed
def get_next_tool_position(
    db: Session,
    canvas_id: int
) -> dict[str, float]:

    existing_tools = db.scalars(
        select(CanvasTool).where(
            CanvasTool.canvas_id == canvas_id
        )
    ).all()

    index = len(existing_tools)

    columns = 3
    x_spacing = 350
    y_spacing = 300

    column = index % columns
    row = index // columns

    return {
        "x": 100.0 + (column * x_spacing),
        "y": 100.0 + (row * y_spacing),
    }


@router.post("/{canvas_id}/tools", response_model=CanvasToolResponse)
def add_canvas_tool(
    canvas_id: int,
    data: CanvasToolCreate,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    canvas = db.scalar(
        select(Canvas).where(
            Canvas.id == canvas_id,
            Canvas.user_id == user.id
        )
    )

    if not canvas:
        raise HTTPException(
            status_code=404,
            detail="Canvas not found"
        )

    tool = db.scalar(
        select(Tool).where(
            Tool.id == data.tool_id
        )
    )

    if not tool:
        raise HTTPException(
            status_code=404,
            detail="Tool not found"
        )

    canvas_tool = CanvasTool(
        canvas_id=canvas.id,
        tool_id=tool.id,
        position=get_next_tool_position(
            db,
            canvas.id
        )
    )

    db.add(canvas_tool)

    try:
        canvas.updated_at = datetime.now(timezone.utc)

        db.commit()
        db.refresh(canvas_tool)

        return canvas_tool

    except Exception:
        db.rollback()
        raise


@router.delete("/{canvas_id}/tools/{canvas_tool_id}")
def delete_canvas_tool(
    canvas_id: int,
    canvas_tool_id: int,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):

    canvas = db.scalar(
        select(Canvas).where(
            Canvas.id == canvas_id,
            Canvas.user_id == user.id
        )
    )

    if not canvas:
        raise HTTPException(
            status_code=404,
            detail="Canvas not found"
        )

    canvas_tool = db.scalar(
        select(CanvasTool).where(
            CanvasTool.id == canvas_tool_id,
            CanvasTool.canvas_id == canvas.id
        )
    )

    if not canvas_tool:
        raise HTTPException(
            status_code=404,
            detail="Canvas tool not found"
        )

    try:
        db.delete(canvas_tool)
        canvas.updated_at = datetime.now(timezone.utc)

        db.commit()

        return {
            "message": "Canvas tool deleted successfully"
        }

    except Exception:
        db.rollback()
        raise


@router.patch(
    "/{canvas_id}/tools/{canvas_tool_id}",
    response_model=CanvasToolResponse
)
def update_canvas_tool(
    canvas_id: int,
    canvas_tool_id: int,
    data: CanvasToolUpdate,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):

    canvas = db.scalar(
        select(Canvas).where(
            Canvas.id == canvas_id,
            Canvas.user_id == user.id
        )
    )

    if not canvas:
        raise HTTPException(
            status_code=404,
            detail="Canvas not found"
        )

    canvas_tool = db.scalar(
        select(CanvasTool).where(
            CanvasTool.id == canvas_tool_id,
            CanvasTool.canvas_id == canvas.id
        )
    )

    if not canvas_tool:
        raise HTTPException(
            status_code=404,
            detail="Canvas tool not found"
        )

    try:
        canvas_tool.position = data.position
        canvas.updated_at = datetime.now(timezone.utc)

        db.commit()
        db.refresh(canvas_tool)

        return canvas_tool

    except Exception:
        db.rollback()
        raise


# --------------------------------
# Tool Instance Helpers
# --------------------------------

def get_tool_instance(
    canvas_id: int,
    canvas_tool_id: int,
    tool_id: str,
    user: User,
    db: Session
):

    canvas = db.scalar(
        select(Canvas).where(
            Canvas.id == canvas_id,
            Canvas.user_id == user.id
        )
    )

    if not canvas:
        raise HTTPException(
            status_code=404,
            detail="Canvas not found"
        )

    canvas_tool = db.scalar(
        select(CanvasTool).where(
            CanvasTool.id == canvas_tool_id,
            CanvasTool.canvas_id == canvas.id,
            CanvasTool.tool_id == tool_id
        )
    )

    if not canvas_tool:
        raise HTTPException(
            status_code=404,
            detail=f"{tool_id.capitalize()} tool not found"
        )

    return canvas_tool


def get_tasks_tool(canvas_id, canvas_tool_id, user, db):
    return get_tool_instance(
        canvas_id, canvas_tool_id, "tasks", user, db
    )


def get_notes_tool(canvas_id, canvas_tool_id, user, db):
    return get_tool_instance(
        canvas_id, canvas_tool_id, "notes", user, db
    )


def get_calendar_tool(canvas_id, canvas_tool_id, user, db):
    return get_tool_instance(
        canvas_id, canvas_tool_id, "calendar", user, db
    )


def get_inventory_tool(canvas_id, canvas_tool_id, user, db):
    return get_tool_instance(
        canvas_id, canvas_tool_id, "inventory", user, db
    )


# --------------------------------
# Tasks Tool APIs
# --------------------------------

@router.get(
    "/{canvas_id}/tools/{canvas_tool_id}/tasks",
    response_model=list[TaskResponse]
)
def get_tasks(
    canvas_id: int,
    canvas_tool_id: int,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):

    get_tasks_tool(canvas_id, canvas_tool_id, user, db)

    return db.scalars(
        select(Task)
        .where(Task.canvas_tool_id == canvas_tool_id)
        .order_by(Task.created_at.desc())
    ).all()


@router.post(
    "/{canvas_id}/tools/{canvas_tool_id}/tasks",
    response_model=TaskResponse
)
def create_task(
    canvas_id: int,
    canvas_tool_id: int,
    data: TaskCreate,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):

    get_tasks_tool(canvas_id, canvas_tool_id, user, db)

    task = Task(
        canvas_tool_id=canvas_tool_id,
        title=data.title,
        description=data.description,
        priority=data.priority,
        due_date=data.due_date
    )

    try:
        db.add(task)
        db.commit()
        db.refresh(task)

        return task

    except Exception:
        db.rollback()
        raise


@router.patch(
    "/{canvas_id}/tools/{canvas_tool_id}/tasks/{task_id}",
    response_model=TaskResponse
)
def update_task(
    canvas_id: int,
    canvas_tool_id: int,
    task_id: int,
    data: TaskUpdate,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):

    get_tasks_tool(canvas_id, canvas_tool_id, user, db)

    task = db.scalar(
        select(Task).where(
            Task.id == task_id,
            Task.canvas_tool_id == canvas_tool_id
        )
    )

    if not task:
        raise HTTPException(
            status_code=404,
            detail="Task not found"
        )

    updates = data.model_dump(exclude_unset=True)

    try:
        for field, value in updates.items():
            if field in ("description", "due_date") or value is not None:
                setattr(task, field, value)

        db.commit()
        db.refresh(task)

        return task

    except Exception:
        db.rollback()
        raise


@router.delete(
    "/{canvas_id}/tools/{canvas_tool_id}/tasks/{task_id}"
)
def delete_task(
    canvas_id: int,
    canvas_tool_id: int,
    task_id: int,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):

    get_tasks_tool(canvas_id, canvas_tool_id, user, db)

    task = db.scalar(
        select(Task).where(
            Task.id == task_id,
            Task.canvas_tool_id == canvas_tool_id
        )
    )

    if not task:
        raise HTTPException(
            status_code=404,
            detail="Task not found"
        )

    try:
        db.delete(task)
        db.commit()

        return {"message": "Task deleted successfully"}

    except Exception:
        db.rollback()
        raise


# --------------------------------
# Notes Tool APIs
# --------------------------------

@router.get(
    "/{canvas_id}/tools/{canvas_tool_id}/notes",
    response_model=list[NoteResponse]
)
def get_notes(
    canvas_id: int,
    canvas_tool_id: int,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):

    get_notes_tool(canvas_id, canvas_tool_id, user, db)

    return db.scalars(
        select(Note)
        .where(Note.canvas_tool_id == canvas_tool_id)
        .order_by(Note.updated_at.desc())
    ).all()


@router.post(
    "/{canvas_id}/tools/{canvas_tool_id}/notes",
    response_model=NoteResponse
)
def create_note(
    canvas_id: int,
    canvas_tool_id: int,
    data: NoteCreate,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):

    get_notes_tool(canvas_id, canvas_tool_id, user, db)

    note = Note(
        canvas_tool_id=canvas_tool_id,
        title=data.title,
        content=data.content
    )

    try:
        db.add(note)
        db.commit()
        db.refresh(note)

        return note

    except Exception:
        db.rollback()
        raise


@router.patch(
    "/{canvas_id}/tools/{canvas_tool_id}/notes/{note_id}",
    response_model=NoteResponse
)
def update_note(
    canvas_id: int,
    canvas_tool_id: int,
    note_id: int,
    data: NoteUpdate,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):

    get_notes_tool(canvas_id, canvas_tool_id, user, db)

    note = db.scalar(
        select(Note).where(
            Note.id == note_id,
            Note.canvas_tool_id == canvas_tool_id
        )
    )

    if not note:
        raise HTTPException(
            status_code=404,
            detail="Note not found"
        )

    updates = data.model_dump(exclude_unset=True)

    try:
        for field, value in updates.items():
            if value is not None:
                setattr(note, field, value)

        db.commit()
        db.refresh(note)

        return note

    except Exception:
        db.rollback()
        raise


@router.delete(
    "/{canvas_id}/tools/{canvas_tool_id}/notes/{note_id}"
)
def delete_note(
    canvas_id: int,
    canvas_tool_id: int,
    note_id: int,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):

    get_notes_tool(canvas_id, canvas_tool_id, user, db)

    note = db.scalar(
        select(Note).where(
            Note.id == note_id,
            Note.canvas_tool_id == canvas_tool_id
        )
    )

    if not note:
        raise HTTPException(
            status_code=404,
            detail="Note not found"
        )

    try:
        db.delete(note)
        db.commit()

        return {"message": "Note deleted successfully"}

    except Exception:
        db.rollback()
        raise


# --------------------------------
# Calendar Tool APIs
# --------------------------------

@router.get(
    "/{canvas_id}/tools/{canvas_tool_id}/events",
    response_model=list[CalendarEventResponse]
)
def get_calendar_events(
    canvas_id: int,
    canvas_tool_id: int,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):

    get_calendar_tool(canvas_id, canvas_tool_id, user, db)

    return db.scalars(
        select(CalendarEvent)
        .where(CalendarEvent.canvas_tool_id == canvas_tool_id)
        .order_by(CalendarEvent.start_at.asc())
    ).all()


@router.post(
    "/{canvas_id}/tools/{canvas_tool_id}/events",
    response_model=CalendarEventResponse
)
def create_calendar_event(
    canvas_id: int,
    canvas_tool_id: int,
    data: CalendarEventCreate,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):

    get_calendar_tool(canvas_id, canvas_tool_id, user, db)

    if data.end_at <= data.start_at:
        raise HTTPException(
            status_code=400,
            detail="Event end time must be after start time"
        )

    event = CalendarEvent(
        canvas_tool_id=canvas_tool_id,
        title=data.title,
        description=data.description,
        start_at=data.start_at,
        end_at=data.end_at
    )

    try:
        db.add(event)
        db.commit()
        db.refresh(event)

        return event

    except Exception:
        db.rollback()
        raise


@router.patch(
    "/{canvas_id}/tools/{canvas_tool_id}/events/{event_id}",
    response_model=CalendarEventResponse
)
def update_calendar_event(
    canvas_id: int,
    canvas_tool_id: int,
    event_id: int,
    data: CalendarEventUpdate,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):

    get_calendar_tool(canvas_id, canvas_tool_id, user, db)

    event = db.scalar(
        select(CalendarEvent).where(
            CalendarEvent.id == event_id,
            CalendarEvent.canvas_tool_id == canvas_tool_id
        )
    )

    if not event:
        raise HTTPException(
            status_code=404,
            detail="Calendar event not found"
        )

    updates = data.model_dump(exclude_unset=True)

    new_start = updates.get("start_at", event.start_at)
    new_end = updates.get("end_at", event.end_at)

    if new_start is not None and new_end is not None and new_end <= new_start:
        raise HTTPException(
            status_code=400,
            detail="Event end time must be after start time"
        )

    try:
        for field, value in updates.items():
            if field in ("description",) or value is not None:
                setattr(event, field, value)

        db.commit()
        db.refresh(event)

        return event

    except Exception:
        db.rollback()
        raise


@router.delete(
    "/{canvas_id}/tools/{canvas_tool_id}/events/{event_id}"
)
def delete_calendar_event(
    canvas_id: int,
    canvas_tool_id: int,
    event_id: int,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):

    get_calendar_tool(canvas_id, canvas_tool_id, user, db)

    event = db.scalar(
        select(CalendarEvent).where(
            CalendarEvent.id == event_id,
            CalendarEvent.canvas_tool_id == canvas_tool_id
        )
    )

    if not event:
        raise HTTPException(
            status_code=404,
            detail="Calendar event not found"
        )

    try:
        db.delete(event)
        db.commit()

        return {"message": "Calendar event deleted successfully"}

    except Exception:
        db.rollback()
        raise


# --------------------------------
# Inventory Category APIs
# --------------------------------

@router.get(
    "/{canvas_id}/tools/{canvas_tool_id}/inventory/categories",
    response_model=list[InventoryCategoryResponse]
)
def get_inventory_categories(
    canvas_id: int,
    canvas_tool_id: int,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):

    get_inventory_tool(canvas_id, canvas_tool_id, user, db)

    return db.scalars(
        select(InventoryCategory)
        .where(InventoryCategory.user_id == user.id)
        .order_by(InventoryCategory.name.asc())
    ).all()


@router.post(
    "/{canvas_id}/tools/{canvas_tool_id}/inventory/categories",
    response_model=InventoryCategoryResponse
)
def create_inventory_category(
    canvas_id: int,
    canvas_tool_id: int,
    data: InventoryCategoryCreate,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):

    get_inventory_tool(canvas_id, canvas_tool_id, user, db)

    category = InventoryCategory(
        user_id=user.id,
        name=data.name.strip()
    )

    if not category.name:
        raise HTTPException(
            status_code=422,
            detail="Category name cannot be empty"
        )

    try:
        db.add(category)
        db.commit()
        db.refresh(category)

        return category

    except IntegrityError:
        db.rollback()

        raise HTTPException(
            status_code=409,
            detail="A category with this name already exists"
        )

    except Exception:
        db.rollback()
        raise


# --------------------------------
# Inventory Item APIs
# --------------------------------

@router.get(
    "/{canvas_id}/tools/{canvas_tool_id}/inventory",
    response_model=list[InventoryItemResponse]
)
def get_inventory_items(
    canvas_id: int,
    canvas_tool_id: int,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):

    get_inventory_tool(canvas_id, canvas_tool_id, user, db)

    return db.scalars(
        select(InventoryItem)
        .where(InventoryItem.canvas_tool_id == canvas_tool_id)
        .order_by(InventoryItem.created_at.desc())
    ).all()


@router.post(
    "/{canvas_id}/tools/{canvas_tool_id}/inventory",
    response_model=InventoryItemResponse
)
def create_inventory_item(
    canvas_id: int,
    canvas_tool_id: int,
    data: InventoryItemCreate,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):

    get_inventory_tool(canvas_id, canvas_tool_id, user, db)

    if data.category_id is not None:
        category = db.scalar(
            select(InventoryCategory).where(
                InventoryCategory.id == data.category_id,
                InventoryCategory.user_id == user.id
            )
        )

        if not category:
            raise HTTPException(
                status_code=404,
                detail="Inventory category not found"
            )

    item = InventoryItem(
        canvas_tool_id=canvas_tool_id,
        name=data.name,
        description=data.description,
        category_id=data.category_id,
        quantity=data.quantity,
        unit=data.unit
    )

    try:
        db.add(item)
        db.commit()
        db.refresh(item)

        return item

    except Exception:
        db.rollback()
        raise


@router.patch(
    "/{canvas_id}/tools/{canvas_tool_id}/inventory/{item_id}",
    response_model=InventoryItemResponse
)
def update_inventory_item(
    canvas_id: int,
    canvas_tool_id: int,
    item_id: int,
    data: InventoryItemUpdate,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):

    get_inventory_tool(canvas_id, canvas_tool_id, user, db)

    item = db.scalar(
        select(InventoryItem).where(
            InventoryItem.id == item_id,
            InventoryItem.canvas_tool_id == canvas_tool_id
        )
    )

    if not item:
        raise HTTPException(
            status_code=404,
            detail="Inventory item not found"
        )

    updates = data.model_dump(exclude_unset=True)

    if "category_id" in updates and updates["category_id"] is not None:
        category = db.scalar(
            select(InventoryCategory).where(
                InventoryCategory.id == updates["category_id"],
                InventoryCategory.user_id == user.id
            )
        )

        if not category:
            raise HTTPException(
                status_code=404,
                detail="Inventory category not found"
            )

    try:
        for field, value in updates.items():
            if field in ("description", "category_id") or value is not None:
                setattr(item, field, value)

        db.commit()
        db.refresh(item)

        return item

    except Exception:
        db.rollback()
        raise


@router.delete(
    "/{canvas_id}/tools/{canvas_tool_id}/inventory/{item_id}"
)
def delete_inventory_item(
    canvas_id: int,
    canvas_tool_id: int,
    item_id: int,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):

    get_inventory_tool(canvas_id, canvas_tool_id, user, db)

    item = db.scalar(
        select(InventoryItem).where(
            InventoryItem.id == item_id,
            InventoryItem.canvas_tool_id == canvas_tool_id
        )
    )

    if not item:
        raise HTTPException(
            status_code=404,
            detail="Inventory item not found"
        )

    try:
        db.delete(item)
        db.commit()

        return {"message": "Inventory item deleted successfully"}

    except Exception:
        db.rollback()
        raise


@router.delete(
    "/{canvas_id}/tools/{canvas_tool_id}/inventory/categories/{category_id}"
)
def delete_inventory_category(
    canvas_id: int,
    canvas_tool_id: int,
    category_id: int,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):

    get_inventory_tool(canvas_id, canvas_tool_id, user, db)

    category = db.scalar(
        select(InventoryCategory).where(
            InventoryCategory.id == category_id,
            InventoryCategory.user_id == user.id
        )
    )

    if not category:
        raise HTTPException(
            status_code=404,
            detail="Inventory category not found"
        )

    try:
        db.delete(category)
        db.commit()

        return {
            "message": "Inventory category deleted successfully"
        }

    except Exception:
        db.rollback()
        raise