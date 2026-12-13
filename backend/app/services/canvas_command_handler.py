
import json

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models import Canvas, CanvasTool, Tool


class CanvasCommandError(Exception):
    pass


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
        "y": 100.0 + (row * y_spacing)
    }


def handle_canvas_command(
    prompt: str,
    db: Session,
    canvas: Canvas
) -> str:

    prefix = "CanvasAction:"
    raw_action = prompt[len(prefix):].strip()
    action = json.loads(raw_action)

    action_type = action.get("action")

    if action_type == "add_tool":

        tool_id = action.get("tool")

        if not tool_id:
            raise CanvasCommandError(
                "add_tool requires a 'tool' field"
            )

        tool = db.scalar(
            select(Tool).where(
                Tool.id == tool_id
            )
        )

        if not tool:
            raise CanvasCommandError(
                f"Tool not found: {tool_id}"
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

        return f"Added {tool.name} to the canvas."

    elif action_type == "remove_tool":

        canvas_tool_id = action.get("canvas_tool_id")

        if canvas_tool_id is None:
            raise CanvasCommandError(
                "remove_tool requires a 'canvas_tool_id' field"
            )

        canvas_tool = db.scalar(
            select(CanvasTool).where(
                CanvasTool.id == canvas_tool_id,
                CanvasTool.canvas_id == canvas.id
            )
        )

        if not canvas_tool:
            raise CanvasCommandError(
                "Canvas tool not found"
            )

        db.delete(canvas_tool)

        return "Tool removed from the canvas."

    elif action_type == "tool_action":

        raise CanvasCommandError(
            "tool_action is not supported yet"
        )

    else:

        raise CanvasCommandError(
            f"Unsupported canvas action: {action_type}"
        )
