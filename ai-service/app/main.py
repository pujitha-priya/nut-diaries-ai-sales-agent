"""Python intelligence service for Nut Diaries.

This service is deliberately stateless: the Node API owns persistence and passes
only the current catalogue and lead context needed for one analysis request.
"""
from __future__ import annotations

import re
from typing import Any
from fastapi import FastAPI
from pydantic import BaseModel, Field

app = FastAPI(
    title="Nut Diaries AI Intelligence Service",
    version="1.0.0",
    description="Intent classification, catalogue retrieval and transparent lead scoring.",
)

INTENT_RULES: list[tuple[str, re.Pattern[str]]] = [
    ("opt_out", re.compile(r"\b(stop|unsubscribe|do not contact|don't contact|no more messages?)\b", re.I)),
    ("human_handoff", re.compile(r"\b(human|person|representative|talk to someone|agent please)\b", re.I)),
    ("discount_objection", re.compile(r"\b(discount|coupon|cheaper|less price|negotiate)\b", re.I)),
    ("competitor_comparison", re.compile(r"\b(competitor|compare|compared to|versus|\bvs\b|other brand)\b", re.I)),
    ("purchase", re.compile(r"\b(buy|order|checkout|purchase|add to cart)\b", re.I)),
    ("pricing", re.compile(r"(?:\b(price|cost|how much)\b|₹|\brs\.?\s*\d*)", re.I)),
    ("recommendation", re.compile(r"\b(recommend|suggest|which|best for|looking for|need)\b", re.I)),
    ("product_question", re.compile(r"\b(ingredient|benefit|nutrition|what is|contains)\b", re.I)),
    ("delivery", re.compile(r"\b(delivery|shipping|arrive|pin code|pincode)\b", re.I)),
]


class Product(BaseModel):
    id: str
    name: str
    category: str | None = ""
    description: str | None = ""
    benefits: str | None = ""
    price: float | None = None
    stock: int | None = None


class LeadContext(BaseModel):
    name: str | None = None
    email: str | None = None
    phone: str | None = None
    goal: str | None = None
    budget: float | None = None
    consent: bool = False
    dietary: str | None = None


class AnalyzeRequest(BaseModel):
    message: str = Field(min_length=1, max_length=2000)
    products: list[Product] = Field(default_factory=list, max_length=500)
    lead: LeadContext = Field(default_factory=LeadContext)


def detect_intent(message: str) -> str:
    """Return the first matching intent using explicit, inspectable rules."""
    for intent, pattern in INTENT_RULES:
        if pattern.search(message):
            return intent
    return "general"


def retrieve_products(message: str, products: list[Product], limit: int = 3) -> list[dict[str, Any]]:
    """Simple explainable lexical retrieval baseline; scores token overlap."""
    tokens = {token for token in re.findall(r"[a-z0-9]+", message.lower()) if len(token) > 2}
    ranked: list[tuple[int, str, Product]] = []
    for product in products:
        if product.stock is not None and product.stock <= 0:
            continue
        text = " ".join([product.name, product.category or "", product.description or "", product.benefits or ""]).lower()
        score = sum(1 for token in tokens if token in text)
        ranked.append((score, product.id, product))
    ranked.sort(key=lambda item: (-item[0], item[1]))
    return [
        {"id": p.id, "score": score}
        for score, _, p in ranked[:limit]
        if score > 0
    ]


def score_lead(lead: LeadContext) -> dict[str, Any]:
    """Transparent heuristic; not a trained conversion-probability model."""
    score = 10
    score += 15 if lead.email else 0
    score += 10 if lead.phone else 0
    score += 20 if lead.goal else 0
    score += 15 if lead.budget is not None else 0
    score += 20 if lead.consent else 0
    score += 10 if lead.dietary else 0
    score = min(score, 100)
    qualification = "qualified" if score >= 70 else "warm" if score >= 40 else "unqualified"
    return {"score": score, "qualification": qualification, "method": "transparent_heuristic"}


@app.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok", "service": "nut-diaries-ai", "version": app.version}


@app.post("/v1/analyze")
def analyze(payload: AnalyzeRequest) -> dict[str, Any]:
    return {
        "intent": detect_intent(payload.message),
        "retrieval": retrieve_products(payload.message, payload.products),
        "lead": score_lead(payload.lead),
        "service": "python-ai",
    }
