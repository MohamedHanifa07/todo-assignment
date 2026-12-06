from __future__ import annotations

import os
from dataclasses import dataclass
from typing import Any, List, Optional

from dotenv import load_dotenv
from fastapi import Depends, FastAPI, Header, HTTPException, Response, status
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from supabase import Client, create_client

# Load local environment variables without overriding production/Vercel env vars
load_dotenv(".env.local")
load_dotenv()

app = FastAPI(
    title="Taskflow Todo API",
    version="1.0.0",
    docs_url="/api/docs",
    openapi_url="/api/openapi.json",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class TodoCreate(BaseModel):
    title: str = Field(..., min_length=1, max_length=280)


class TodoUpdate(BaseModel):
    title: Optional[str] = Field(default=None, min_length=1, max_length=280)
    is_complete: Optional[bool] = None


class TodoResponse(BaseModel):
    id: str
    user_id: str
    title: str
    is_complete: bool
    created_at: str


@dataclass
class AuthContext:
    user_id: str
    client: Client


def _get_supabase_config() -> tuple[str, str]:
    url = os.getenv("SUPABASE_URL") or os.getenv("NEXT_PUBLIC_SUPABASE_URL")
    key = os.getenv("SUPABASE_KEY") or os.getenv("NEXT_PUBLIC_SUPABASE_ANON_KEY")
    if not url or not key:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Supabase environment variables (SUPABASE_URL, SUPABASE_KEY) are not configured.",
        )
    return url, key


def _extract_bearer_token(authorization: Optional[str]) -> str:
    if not authorization:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Missing Authorization header.",
            headers={"WWW-Authenticate": "Bearer"},
        )
    parts = authorization.split(" ", 1)
    if len(parts) != 2 or parts[0].lower() != "bearer" or not parts[1].strip():
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid Authorization header format. Expected 'Bearer <token>'.",
            headers={"WWW-Authenticate": "Bearer"},
        )
    return parts[1].strip()


def get_auth_context(
    authorization: Optional[str] = Header(default=None),
) -> AuthContext:
    token = _extract_bearer_token(authorization)
    url, key = _get_supabase_config()
    client = create_client(url, key)

    try:
        user_response = client.auth.get_user(token)
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail=f"Failed to validate authentication token: {exc}",
            headers={"WWW-Authenticate": "Bearer"},
        ) from exc

    user = getattr(user_response, "user", None)
    if not user or not getattr(user, "id", None):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired access token.",
            headers={"WWW-Authenticate": "Bearer"},
        )

    # Attach the user's JWT so Supabase Row Level Security (RLS) policies authorize the query.
    client.postgrest.auth(token)
    return AuthContext(user_id=str(user.id), client=client)


def _serialize_todo(row: dict[str, Any]) -> TodoResponse:
    return TodoResponse(
        id=str(row["id"]),
        user_id=str(row["user_id"]),
        title=str(row["title"]),
        is_complete=bool(row.get("is_complete", False)),
        created_at=str(row.get("created_at", "")),
    )


@app.get("/api/health")
def health_check() -> dict[str, str]:
    return {"status": "ok"}


@app.get("/api/todos", response_model=List[TodoResponse])
def list_todos(auth: AuthContext = Depends(get_auth_context)) -> List[TodoResponse]:
    try:
        result = (
            auth.client.table("todos")
            .select("id, user_id, title, is_complete, created_at")
            .eq("user_id", auth.user_id)
            .order("created_at", desc=True)
            .execute()
        )
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to fetch todos: {exc}",
        ) from exc

    rows = result.data or []
    return [_serialize_todo(row) for row in rows]


@app.post(
    "/api/todos",
    response_model=TodoResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_todo(
    payload: TodoCreate,
    auth: AuthContext = Depends(get_auth_context),
) -> TodoResponse:
    title = payload.title.strip()
    if not title:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Todo title cannot be empty.",
        )

    try:
        result = (
            auth.client.table("todos")
            .insert(
                {
                    "user_id": auth.user_id,
                    "title": title,
                    "is_complete": False,
                }
            )
            .execute()
        )
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to create todo: {exc}",
        ) from exc

    rows = result.data or []
    if not rows:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Todo was not returned after creation.",
        )
    return _serialize_todo(rows[0])


def _update_todo_impl(
    todo_id: str,
    payload: TodoUpdate,
    auth: AuthContext,
) -> TodoResponse:
    updates: dict[str, Any] = {}
    if payload.title is not None:
        cleaned_title = payload.title.strip()
        if not cleaned_title:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail="Todo title cannot be empty.",
            )
        updates["title"] = cleaned_title

    if payload.is_complete is not None:
        updates["is_complete"] = payload.is_complete

    if not updates:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Provide at least one field ('title' or 'is_complete') to update.",
        )

    try:
        result = (
            auth.client.table("todos")
            .update(updates)
            .eq("id", todo_id)
            .eq("user_id", auth.user_id)
            .execute()
        )
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to update todo: {exc}",
        ) from exc

    rows = result.data or []
    if not rows:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Todo not found.",
        )
    return _serialize_todo(rows[0])


@app.patch("/api/todos/{todo_id}", response_model=TodoResponse)
def patch_todo(
    todo_id: str,
    payload: TodoUpdate,
    auth: AuthContext = Depends(get_auth_context),
) -> TodoResponse:
    return _update_todo_impl(todo_id, payload, auth)


@app.put("/api/todos/{todo_id}", response_model=TodoResponse)
def put_todo(
    todo_id: str,
    payload: TodoUpdate,
    auth: AuthContext = Depends(get_auth_context),
) -> TodoResponse:
    return _update_todo_impl(todo_id, payload, auth)


@app.delete("/api/todos/{todo_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_todo(
    todo_id: str,
    auth: AuthContext = Depends(get_auth_context),
) -> Response:
    try:
        result = (
            auth.client.table("todos")
            .delete()
            .eq("id", todo_id)
            .eq("user_id", auth.user_id)
            .execute()
        )
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to delete todo: {exc}",
        ) from exc

    rows = result.data or []
    if not rows:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Todo not found.",
        )
    return Response(status_code=status.HTTP_204_NO_CONTENT)
