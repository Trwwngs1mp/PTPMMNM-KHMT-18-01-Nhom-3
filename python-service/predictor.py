"""Logistic model for Match Lens shot estimates."""

from __future__ import annotations

import json
import math
from pathlib import Path
from typing import Any

MODEL_VERSION = "baseline-logistic-v1"
TRAINED_MODEL_VERSION = "statsbomb-logistic-v1"
FIELD_LENGTH = 120.0
FIELD_WIDTH = 80.0
GOAL_HALF_WIDTH = 4.18
FEATURE_NAMES = ("bias", "distance_x10", "angle_over_pi", "is_header", "is_backheel")
DEFAULT_WEIGHTS = (-1.7, -1.4, 4.4, -0.55, -0.2)


def _number(value: object, field: str) -> float:
    if isinstance(value, bool) or not isinstance(value, (int, float)):
        raise ValueError(f"{field} must be numeric")
    converted = float(value)
    if not math.isfinite(converted):
        raise ValueError(f"{field} must be finite")
    return converted


def shot_features(shot: dict[str, object]) -> list[float]:
    """Return pre-shot features only; source xG and outcome are never read."""
    x = _number(shot.get("x"), "x")
    y = _number(shot.get("y"), "y")
    if not 0 <= x <= FIELD_LENGTH or not 0 <= y <= FIELD_WIDTH:
        raise ValueError("shot coordinates are outside the StatsBomb pitch")

    distance = math.hypot(FIELD_LENGTH - x, 40.0 - y)
    dx = max(0.0, FIELD_LENGTH - x)
    denominator = dx * dx + (y - 40.0) ** 2 - GOAL_HALF_WIDTH**2
    angle = math.atan2(2.0 * dx * GOAL_HALF_WIDTH, denominator)
    if dx == 0 and abs(y - 40.0) <= GOAL_HALF_WIDTH:
        angle = math.pi

    body_part = str(shot.get("body_part") or "").casefold()
    technique = str(shot.get("technique") or "").casefold()
    return [
        1.0,
        distance / 10.0,
        angle / math.pi,
        1.0 if "head" in body_part else 0.0,
        1.0 if "backheel" in technique else 0.0,
    ]


def sigmoid(logit: float) -> float:
    if logit >= 0:
        return 1.0 / (1.0 + math.exp(-logit))
    exponent = math.exp(logit)
    return exponent / (1.0 + exponent)


def default_model() -> dict[str, Any]:
    return {
        "name": MODEL_VERSION,
        "weights": list(DEFAULT_WEIGHTS),
        "trained": False,
        "validation": None,
    }


def load_model(path: Path | None = None) -> dict[str, Any]:
    model_path = path or Path(__file__).with_name("model.json")
    if not model_path.is_file():
        return default_model()

    try:
        payload = json.loads(model_path.read_text(encoding="utf-8"))
        if not isinstance(payload, dict):
            raise ValueError("model file must contain a JSON object")
        weights = payload.get("weights")
        if payload.get("feature_names") != list(FEATURE_NAMES):
            raise ValueError("model feature names do not match this service")
        if not isinstance(weights, list) or len(weights) != len(FEATURE_NAMES):
            raise ValueError("model weights have an invalid shape")
        normalized_weights = []
        for weight in weights:
            if isinstance(weight, bool) or not isinstance(weight, (int, float)) or not math.isfinite(weight):
                raise ValueError("model weights must be finite numbers")
            normalized_weights.append(float(weight))
        return {
            "name": TRAINED_MODEL_VERSION,
            "weights": normalized_weights,
            "trained": True,
            "validation": payload.get("validation"),
        }
    except (OSError, json.JSONDecodeError, TypeError, ValueError) as error:
        print(f"Could not load {model_path.name}; using the default baseline: {error}")
        return default_model()


def predict_shot(shot: dict[str, object], model: dict[str, Any] | None = None) -> dict[str, object]:
    event_id = shot.get("event_id")
    if not isinstance(event_id, str) or not event_id.strip():
        raise ValueError("event_id is required")

    active_model = model or default_model()
    features = shot_features(shot)
    weights = active_model["weights"]
    logit = sum(feature * weight for feature, weight in zip(features, weights, strict=True))
    probability = sigmoid(logit)

    return {
        "event_id": event_id,
        "probability": round(probability, 4),
    }


def predict_shots(
    shots: list[dict[str, object]], model: dict[str, Any] | None = None
) -> list[dict[str, object]]:
    if len(shots) > 2000:
        raise ValueError("A prediction request may contain at most 2000 shots")
    if any(not isinstance(shot, dict) for shot in shots):
        raise ValueError("each shot must be a JSON object")
    return [predict_shot(shot, model) for shot in shots]
