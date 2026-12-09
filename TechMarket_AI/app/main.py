import hmac
import os
from contextlib import asynccontextmanager

import httpx
from fastapi import Depends, FastAPI, Header, HTTPException
from pydantic import BaseModel, Field

from app.images import ImageFetchError, fetch_image
from app.moderation import Moderator, decide

TOKEN = os.environ.get("AI_SERVICE_TOKEN", "")
state = {}


@asynccontextmanager
async def lifespan(_: FastAPI):
    state["moderator"] = Moderator()
    yield


app = FastAPI(title="PCMarket AI", lifespan=lifespan)


class ModerateRequest(BaseModel):
    categorySlug: str
    imageUrls: list[str] = Field(min_length=1, max_length=6)
    videoFrameUrls: list[str] = Field(default=[], max_length=5)


class ModerateResponse(BaseModel):
    passed: bool
    reasons: list[str]


def require_token(x_internal_token: str = Header(default="")):
    if not TOKEN or not hmac.compare_digest(x_internal_token, TOKEN):
        raise HTTPException(status_code=401, detail="Invalid token")


def get_moderator() -> Moderator:
    return state["moderator"]


@app.post("/moderate", dependencies=[Depends(require_token)])
def moderate(request: ModerateRequest, moderator: Moderator = Depends(get_moderator)) -> ModerateResponse:
    items = [(f"Ảnh {i + 1}", url, True) for i, url in enumerate(request.imageUrls)]
    items += [(f"Video (khung {i + 1})", url, False) for i, url in enumerate(request.videoFrameUrls)]
    scores = []
    with httpx.Client(timeout=15, follow_redirects=False) as client:
        for name, url, check_category in items:
            try:
                image = fetch_image(client, url)
            except ImageFetchError as error:
                raise HTTPException(status_code=422, detail=str(error)) from error
            scores.append(moderator.score(name, image, check_category))
    reasons = decide(scores, request.categorySlug)
    return ModerateResponse(passed=not reasons, reasons=reasons)


@app.get("/health")
def health():
    return {"status": "ok"}
