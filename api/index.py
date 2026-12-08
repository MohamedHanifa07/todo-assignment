from __future__ import annotations

import json
import os
import re
from dataclasses import dataclass
from typing import Any, List, Literal, Optional

import httpx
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
    version="1.1.0",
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
    description: Optional[str] = Field(default="", max_length=1000)


class TodoUpdate(BaseModel):
    title: Optional[str] = Field(default=None, min_length=1, max_length=280)
    description: Optional[str] = Field(default=None, max_length=1000)
    is_complete: Optional[bool] = None


class TodoResponse(BaseModel):
    id: str
    user_id: str
    title: str
    description: str = ""
    is_complete: bool
    created_at: str


class AIAutocompleteRequest(BaseModel):
    prompt: str = Field(..., min_length=1, max_length=500)
    lang: Literal["en", "ar"] = "en"


class AIAutocompleteResponse(BaseModel):
    title: str
    description: str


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
        description=str(row.get("description") or ""),
        is_complete=bool(row.get("is_complete", False)),
        created_at=str(row.get("created_at", "")),
    )


def _is_missing_description_column_error(exc: Exception) -> bool:
    message = str(exc).lower()
    return "description" in message and (
        "does not exist" in message
        or "could not find" in message
        or "42703" in message
        or "pgrst204" in message
    )


def _build_ai_prompts(prompt: str, lang: Literal["en", "ar"]) -> tuple[str, str]:
    language_name = "Arabic (العربية)" if lang == "ar" else "English"
    system_prompt = (
        "You are an executive productivity assistant for Taskflow. "
        "Turn the user's rough task idea into a polished, concise task title and an actionable description. "
        f"Respond strictly in {language_name}. "
        'Return ONLY valid JSON matching this exact schema: {"title": string, "description": string}. '
        "Keep 'title' crisp and clear (under 90 characters) and 'description' concise and actionable (1-2 short sentences, under 240 characters). "
        "Do not wrap the JSON in markdown fences or add extra commentary."
    )
    user_prompt = f"Task idea: {prompt}"
    return system_prompt, user_prompt


def _parse_ai_json(raw_text: str) -> AIAutocompleteResponse:
    cleaned = raw_text.strip()
    fence_match = re.search(r"```(?:json)?\s*(\{.*?\})\s*```", cleaned, re.DOTALL)
    if fence_match:
        cleaned = fence_match.group(1).strip()
    else:
        brace_start = cleaned.find("{")
        brace_end = cleaned.rfind("}")
        if brace_start != -1 and brace_end != -1 and brace_end > brace_start:
            cleaned = cleaned[brace_start : brace_end + 1]

    data = json.loads(cleaned)
    title = str(data.get("title", "")).strip()
    description = str(data.get("description", "")).strip()

    if not title:
        raise ValueError("AI response did not include a non-empty title.")

    return AIAutocompleteResponse(
        title=title[:280],
        description=description[:1000],
    )


def _call_gemini(prompt: str, lang: Literal["en", "ar"], api_key: str) -> AIAutocompleteResponse:
    system_prompt, user_prompt = _build_ai_prompts(prompt, lang)
    models = ("gemini-2.5-flash", "gemini-2.0-flash")
    last_error: Optional[Exception] = None

    with httpx.Client(timeout=15.0) as http:
        for model in models:
            url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent"
            payload = {
                "system_instruction": {"parts": [{"text": system_prompt}]},
                "contents": [{"role": "user", "parts": [{"text": user_prompt}]}],
                "generationConfig": {
                    "temperature": 0.4,
                    "maxOutputTokens": 300,
                    "responseMimeType": "application/json",
                },
            }
            try:
                resp = http.post(
                    url,
                    headers={
                        "Content-Type": "application/json",
                        "x-goog-api-key": api_key,
                    },
                    json=payload,
                )
                if resp.status_code >= 400:
                    last_error = RuntimeError(
                        f"Gemini ({model}) HTTP {resp.status_code}: {resp.text[:200]}"
                    )
                    continue

                body = resp.json()
                candidates = body.get("candidates") or []
                if not candidates:
                    last_error = RuntimeError(f"Gemini ({model}) returned no candidates.")
                    continue

                parts = (candidates[0].get("content") or {}).get("parts") or []
                raw_text = "".join(str(p.get("text", "")) for p in parts).strip()
                if not raw_text:
                    last_error = RuntimeError(f"Gemini ({model}) returned empty content.")
                    continue

                return _parse_ai_json(raw_text)
            except Exception as exc:
                last_error = exc

    raise last_error or RuntimeError("Gemini request failed.")


def _call_groq(prompt: str, lang: Literal["en", "ar"], api_key: str) -> AIAutocompleteResponse:
    system_prompt, user_prompt = _build_ai_prompts(prompt, lang)
    url = "https://api.groq.com/openai/v1/chat/completions"
    payload = {
        "model": "llama-3.3-70b-versatile",
        "temperature": 0.4,
        "max_tokens": 300,
        "response_format": {"type": "json_object"},
        "messages": [
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": user_prompt},
        ],
    }

    with httpx.Client(timeout=15.0) as http:
        resp = http.post(
            url,
            headers={
                "Content-Type": "application/json",
                "Authorization": f"Bearer {api_key}",
            },
            json=payload,
        )
        if resp.status_code >= 400:
            raise RuntimeError(f"Groq HTTP {resp.status_code}: {resp.text[:200]}")

        body = resp.json()
        choices = body.get("choices") or []
        if not choices:
            raise RuntimeError("Groq returned no choices.")

        raw_text = str((choices[0].get("message") or {}).get("content", "")).strip()
        if not raw_text:
            raise RuntimeError("Groq returned empty content.")

        return _parse_ai_json(raw_text)


@app.get("/api/health")
def health_check() -> dict[str, str]:
    return {"status": "ok"}


@app.post("/api/ai/autocomplete", response_model=AIAutocompleteResponse)
def ai_autocomplete(
    payload: AIAutocompleteRequest,
    _auth: AuthContext = Depends(get_auth_context),
) -> AIAutocompleteResponse:
    prompt = payload.prompt.strip()
    if not prompt:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Prompt cannot be empty.",
        )

    gemini_key = (os.getenv("GEMINI_API_KEY") or "").strip()
    groq_key = (os.getenv("GROQ_API_KEY") or "").strip()

    if not gemini_key and not groq_key:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Neither GEMINI_API_KEY nor GROQ_API_KEY is configured on the server.",
        )

    errors: list[str] = []

    if gemini_key:
        try:
            return _call_gemini(prompt, payload.lang, gemini_key)
        except Exception as exc:
            errors.append(f"Gemini failed: {exc}")

    if groq_key:
        try:
            return _call_groq(prompt, payload.lang, groq_key)
        except Exception as exc:
            errors.append(f"Groq fallback failed: {exc}")

    raise HTTPException(
        status_code=status.HTTP_502_BAD_GATEWAY,
        detail="AI auto-complete failed. " + " | ".join(errors),
    )


@app.get("/api/todos", response_model=List[TodoResponse])
def list_todos(auth: AuthContext = Depends(get_auth_context)) -> List[TodoResponse]:
    try:
        result = (
            auth.client.table("todos")
            .select("id, user_id, title, description, is_complete, created_at")
            .eq("user_id", auth.user_id)
            .order("created_at", desc=True)
            .execute()
        )
    except Exception as exc:
        if _is_missing_description_column_error(exc):
            try:
                result = (
                    auth.client.table("todos")
                    .select("id, user_id, title, is_complete, created_at")
                    .eq("user_id", auth.user_id)
                    .order("created_at", desc=True)
                    .execute()
                )
            except Exception as fallback_exc:
                raise HTTPException(
                    status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                    detail=f"Failed to fetch todos: {fallback_exc}",
                ) from fallback_exc
        else:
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

    description = (payload.description or "").strip()

    try:
        result = (
            auth.client.table("todos")
            .insert(
                {
                    "user_id": auth.user_id,
                    "title": title,
                    "description": description,
                    "is_complete": False,
                }
            )
            .execute()
        )
    except Exception as exc:
        if _is_missing_description_column_error(exc) and not description:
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
            except Exception as fallback_exc:
                raise HTTPException(
                    status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                    detail=f"Failed to create todo: {fallback_exc}",
                ) from fallback_exc
        else:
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

    if payload.description is not None:
        updates["description"] = payload.description.strip()

    if payload.is_complete is not None:
        updates["is_complete"] = payload.is_complete

    if not updates:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Provide at least one field ('title', 'description', or 'is_complete') to update.",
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
