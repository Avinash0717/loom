
import json

from app.services.canvas_command_handler import (
    handle_canvas_command,
    CanvasCommandError
)

from app.models import Canvas
from sqlalchemy.orm import Session


def parse_canvas_action(
    prompt: str,
    db: Session,
    canvas: Canvas
) -> str | None:

    prefix = "CanvasAction:"

    if not prompt.startswith(prefix):
        return None

    raw_action = prompt[len(prefix):].strip()

    if not raw_action:
        raise CanvasCommandError(
            "Canvas action is empty"
        )

    try:
        action = json.loads(raw_action)

    except json.JSONDecodeError:
        raise CanvasCommandError(
            "Invalid canvasAction JSON"
        )

    if not isinstance(action, dict):
        raise CanvasCommandError(
            "Canvas action must contain a JSON object"
        )

    return handle_canvas_command(
        prompt,
        db,
        canvas
    )






# import json

# class CanvasCommandError(Exception):
#     pass

# def parse_canvas_action(prompt: str) -> dict | None:
#     prefix = "CanvasAction:"

#     if not prompt.startswith(prefix):
#         return None

#     raw_action = prompt[len(prefix):].strip()

#     if not raw_action:
#         raise CanvasCommandError(
#             "Canvas action is empty"
#         )

#     try:
#         action = json.loads(raw_action)
    
#     except json.JSONDecodeError:
#         raise CanvasCommandError(
#             "Invalid canvasAction JSON"
#         )

#     if not isinstance(action, dict):
#         raise CanvasCommandError(
#             "Canvas action must contain a JSON object"
#         )

#     return action