"""Train a match-held-out logistic model from StatsBomb event JSON files."""

from __future__ import annotations

import argparse
import json
import os
import random
import sqlite3
from contextlib import closing
from pathlib import Path
from typing import Any

from predictor import FEATURE_NAMES, sigmoid, shot_features


def load_shots(source_root: Path) -> list[dict[str, Any]]:
    events_directory = source_root / "events"
    if not events_directory.is_dir():
        raise ValueError(f"{source_root} must contain an events/ folder")

    rows: list[dict[str, Any]] = []
    for event_file in sorted(events_directory.glob("*.json")):
        try:
            events = json.loads(event_file.read_text(encoding="utf-8"))
        except (OSError, json.JSONDecodeError) as error:
            raise ValueError(f"Could not read {event_file.name}: {error}") from error
        if not isinstance(events, list):
            raise ValueError(f"Expected an event array in {event_file.name}")

        match_id = event_file.stem
        for event in events:
            if not isinstance(event, dict):
                continue
            if event.get("period") == 5:
                continue
            event_type = event.get("type")
            if not isinstance(event_type, dict) or event_type.get("name") != "Shot":
                continue
            location = event.get("location")
            shot = event.get("shot")
            if not isinstance(shot, dict):
                continue
            outcome_data = shot.get("outcome")
            outcome = outcome_data.get("name") if isinstance(outcome_data, dict) else None
            if not isinstance(location, list) or len(location) < 2 or outcome is None:
                continue
            body_part_data = shot.get("body_part")
            technique_data = shot.get("technique")
            try:
                features = shot_features({
                    "x": location[0],
                    "y": location[1],
                    "body_part": body_part_data.get("name") if isinstance(body_part_data, dict) else None,
                    "technique": technique_data.get("name") if isinstance(technique_data, dict) else None,
                })
            except ValueError:
                continue

            rows.append({
                "match_id": match_id,
                "features": features,
                "label": 1.0 if str(outcome).casefold() == "goal" else 0.0,
            })
    return rows


def load_database_shots(path: Path) -> tuple[list[dict[str, Any]], str | None]:
    if not path.is_file():
        raise ValueError(f"Database not found: {path}. Run scripts/sync_statsbomb.py first.")
    rows: list[dict[str, Any]] = []
    with closing(sqlite3.connect(path)) as database:
        revision = database.execute("SELECT value FROM dataset_metadata WHERE key='revision'").fetchone()
        for match_id, x, y, body_part, technique, outcome in database.execute(
            "SELECT match_id, x, y, body_part, technique, outcome FROM shots "
            "WHERE location_status='valid' AND period <> 5 ORDER BY match_id, event_id"
        ):
            try:
                features = shot_features({"x": x, "y": y, "body_part": body_part, "technique": technique})
            except ValueError:
                continue
            rows.append({"match_id": match_id, "features": features,
                         "label": 1.0 if outcome.casefold() == "goal" else 0.0})
    return rows, revision[0] if revision else None


def split_by_match(rows: list[dict[str, Any]], seed: int = 42) -> tuple[list[dict[str, Any]], list[dict[str, Any]]]:
    match_ids = sorted({row["match_id"] for row in rows})
    if len(match_ids) < 2:
        raise ValueError("At least two match event files are needed for a match-held-out evaluation.")

    random.Random(seed).shuffle(match_ids)
    validation_count = max(1, round(len(match_ids) * 0.2))
    validation_count = min(validation_count, len(match_ids) - 1)
    validation_ids = set(match_ids[:validation_count])
    training = [row for row in rows if row["match_id"] not in validation_ids]
    validation = [row for row in rows if row["match_id"] in validation_ids]
    if not training or not validation:
        raise ValueError("The selected match split has an empty training or validation set.")
    return training, validation


def train(rows: list[dict[str, Any]], learning_rate: float = 0.08, steps: int = 900, l2: float = 0.01) -> list[float]:
    weights = [0.0] * len(FEATURE_NAMES)
    row_count = len(rows)
    for _ in range(steps):
        gradient = [0.0] * len(weights)
        for row in rows:
            features = row["features"]
            prediction = sigmoid(sum(feature * weight for feature, weight in zip(features, weights, strict=True)))
            error = prediction - row["label"]
            for index, feature in enumerate(features):
                gradient[index] += error * feature
        for index in range(len(weights)):
            gradient[index] = gradient[index] / row_count + (l2 * weights[index] if index > 0 else 0.0)
            weights[index] -= learning_rate * gradient[index]
    return weights


def evaluate(rows: list[dict[str, Any]], weights: list[float]) -> dict[str, Any]:
    buckets = [
        {"range": f"{index * 10}–{(index + 1) * 10}%", "count": 0, "predicted_sum": 0.0, "goals": 0}
        for index in range(10)
    ]
    squared_error = 0.0
    for row in rows:
        probability = sigmoid(sum(
            feature * weight
            for feature, weight in zip(row["features"], weights, strict=True)
        ))
        label = row["label"]
        squared_error += (probability - label) ** 2
        bucket = buckets[min(9, int(probability * 10))]
        bucket["count"] += 1
        bucket["predicted_sum"] += probability
        bucket["goals"] += int(label)

    populated = []
    for bucket in buckets:
        if bucket["count"] == 0:
            continue
        populated.append({
            "range": bucket["range"],
            "count": bucket["count"],
            "mean_predicted_probability": round(bucket["predicted_sum"] / bucket["count"], 4),
            "actual_goal_rate": round(bucket["goals"] / bucket["count"], 4),
        })
    return {
        "shots": len(rows),
        "goals": sum(int(row["label"]) for row in rows),
        "brier_score": round(squared_error / len(rows), 6),
        "calibration_bins": populated,
    }


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source", type=Path, nargs="?", help="Optional StatsBomb data directory containing events/")
    parser.add_argument("--database", type=Path, help="Match Lens SQLite database (default when source is omitted)")
    parser.add_argument(
        "--output",
        type=Path,
        default=Path(__file__).with_name("model.json"),
        help="path for trained model JSON (default: python-service/model.json)",
    )
    args = parser.parse_args()
    if args.source and args.database:
        parser.error("Choose a source directory or --database, not both.")

    try:
        revision = None
        if args.source:
            rows = load_shots(args.source)
        else:
            default_database = Path(__file__).resolve().parents[1] / "storage" / "match-lens.sqlite"
            database_path = args.database or Path(os.environ.get("MATCH_LENS_DB", default_database))
            rows, revision = load_database_shots(database_path)
        training, validation = split_by_match(rows)
        weights = train(training)
        report = {
            "feature_names": list(FEATURE_NAMES),
            "weights": [round(weight, 8) for weight in weights],
            "split": "80/20 by match, seed 42",
            "source_revision": revision,
            "shootouts_excluded": True,
            "training_matches": len({row["match_id"] for row in training}),
            "validation_matches": len({row["match_id"] for row in validation}),
            "training": evaluate(training, weights),
            "validation": evaluate(validation, weights),
        }
        args.output.parent.mkdir(parents=True, exist_ok=True)
        args.output.write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    except (OSError, ValueError) as error:
        parser.error(str(error))

    print(json.dumps(report, ensure_ascii=False, indent=2))
    print(f"Saved model to {args.output}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
