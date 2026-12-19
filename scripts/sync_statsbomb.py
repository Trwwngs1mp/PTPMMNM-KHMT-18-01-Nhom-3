"""Import the public StatsBomb catalogue and shot events into the local database.

The source is fetched at one Git commit. Event files are processed in memory;
the full JSON event archive is not kept on disk.
"""

from __future__ import annotations

import argparse
import gzip
import http.client
import json
import math
import os
import sqlite3
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from concurrent.futures import FIRST_COMPLETED, ThreadPoolExecutor, wait
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Callable, Iterable, Iterator, TypeVar

ROOT = Path(__file__).resolve().parents[1]
REPOSITORY = "https://github.com/hudl/open-data"
API = "https://api.github.com/repos/hudl/open-data"
RAW = "https://raw.githubusercontent.com/hudl/open-data"
T = TypeVar("T")
R = TypeVar("R")


def read_json(url: str) -> Any:
    request = urllib.request.Request(url, headers={
        "User-Agent": "Match-Lens-StatsBomb-Importer",
        "Accept-Encoding": "gzip",
        "Accept": "application/json",
    })
    for attempt in range(6):
        try:
            with urllib.request.urlopen(request, timeout=90) as response:
                body = response.read()
                if response.headers.get("Content-Encoding", "").lower() == "gzip":
                    body = gzip.decompress(body)
                return json.loads(body)
        except urllib.error.HTTPError as error:
            if error.code not in (403, 429, 500, 502, 503, 504) or attempt == 5:
                raise RuntimeError(f"Could not download {url}: HTTP {error.code}") from error
            delay = min(20, 2 ** attempt)
            retry_after = error.headers.get("Retry-After", "")
            if retry_after.isdigit():
                delay = min(60, max(delay, int(retry_after)))
        except (OSError, ValueError, EOFError, http.client.HTTPException) as error:
            if attempt == 5:
                raise RuntimeError(f"Could not read {url}: {error}") from error
            delay = min(20, 2 ** attempt)
        time.sleep(delay)
    raise RuntimeError(f"Could not download {url}")


def fetch_concurrently(items: Iterable[T], fetch: Callable[[T], R], workers: int) -> Iterator[tuple[T, R]]:
    """Keep only a small number of downloads in flight at once."""
    iterator = iter(items)
    with ThreadPoolExecutor(max_workers=workers) as pool:
        pending = {}

        def fill() -> None:
            while len(pending) < workers * 2:
                try:
                    item = next(iterator)
                except StopIteration:
                    break
                pending[pool.submit(fetch, item)] = item

        fill()
        while pending:
            completed, _ = wait(pending, return_when=FIRST_COMPLETED)
            for future in completed:
                item = pending.pop(future)
                yield item, future.result()
            fill()


def open_database(path: Path) -> sqlite3.Connection:
    path.parent.mkdir(parents=True, exist_ok=True)
    database = sqlite3.connect(path, timeout=60)
    database.execute("PRAGMA foreign_keys = ON")
    database.execute("PRAGMA journal_mode = WAL")
    database.executescript((ROOT / "database" / "schema.sql").read_text(encoding="utf-8"))
    columns = {row[1] for row in database.execute("PRAGMA table_info(shots)")}
    if "source_xg" not in columns:
        database.execute("ALTER TABLE shots ADD COLUMN source_xg REAL CHECK (source_xg IS NULL OR source_xg BETWEEN 0 AND 1)")
    return database


def metadata(database: sqlite3.Connection, **values: str) -> None:
    database.executemany(
        "INSERT INTO dataset_metadata(key, value) VALUES (?, ?) "
        "ON CONFLICT(key) DO UPDATE SET value=excluded.value",
        values.items(),
    )


def number(value: Any) -> float | None:
    if isinstance(value, bool) or not isinstance(value, (int, float)):
        return None
    return float(value) if math.isfinite(value) else None


def name(value: Any, fallback: str | None = None) -> str | None:
    return value.get("name") or fallback if isinstance(value, dict) else fallback


def shot_rows(events: Any, match_id: int) -> list[tuple[Any, ...]]:
    if not isinstance(events, list):
        raise ValueError(f"Expected an event array for match {match_id}")
    rows = []
    for event in events:
        if not isinstance(event, dict) or name(event.get("type")) != "Shot" or not event.get("id"):
            continue
        shot = event.get("shot") or {}
        location = event.get("location")
        x = number(location[0]) if isinstance(location, list) and len(location) >= 2 else None
        y = number(location[1]) if isinstance(location, list) and len(location) >= 2 else None
        if x is None or y is None:
            status, x, y = "missing", None, None
        elif not (0 <= x <= 120 and 0 <= y <= 80):
            status, x, y = "out_of_bounds", None, None
        else:
            status = "valid"
        xg = number(shot.get("statsbomb_xg"))
        if xg is not None and not 0 <= xg <= 1:
            xg = None
        rows.append((
            str(event["id"]), match_id, name(event.get("team"), "Unknown team"),
            name(event.get("player"), "Unknown player"), int(event.get("period") or 1),
            int(event.get("minute") or 0), int(event.get("second") or 0), x, y, status,
            name(shot.get("outcome"), "Unknown"), name(shot.get("body_part")),
            name(shot.get("technique")), name(shot.get("type")), xg,
        ))
    return rows


def sync(database: sqlite3.Connection, ref: str, workers: int) -> None:
    escaped_ref = urllib.parse.quote(ref, safe="")
    revision = ref if len(ref) == 40 and all(c in "0123456789abcdef" for c in ref) else read_json(
        f"{API}/commits/{escaped_ref}"
    )["sha"]
    print(f"StatsBomb revision: {revision}", flush=True)
    tree = read_json(f"{API}/git/trees/{revision}?recursive=1")
    if tree.get("truncated"):
        raise ValueError("GitHub returned a truncated file tree; import stopped.")
    files = {entry["path"]: entry["sha"] for entry in tree["tree"] if entry["type"] == "blob"}
    base = f"{RAW}/{revision}/data"
    competitions = read_json(f"{base}/competitions.json")
    if not isinstance(competitions, list) or not competitions:
        raise ValueError("The source catalogue is empty or invalid.")
    seasons = {(int(c["competition_id"]), int(c["season_id"])): c for c in competitions}
    match_paths = [path for path in files if path.startswith("data/matches/") and path.endswith(".json")]
    if not match_paths:
        raise ValueError("No match files were found in the source catalogue.")

    def read_matches(path: str) -> Any:
        return read_json(f"{RAW}/{revision}/{path}")

    matches = {}
    for path, rows in fetch_concurrently(match_paths, read_matches, workers):
        _, _, competition, filename = path.split("/")
        key = (int(competition), int(Path(filename).stem))
        if key not in seasons or not isinstance(rows, list):
            raise ValueError(f"Invalid match file: {path}")
        for match in rows:
            match_id = int(match["match_id"])
            if match_id in matches:
                raise ValueError(f"Duplicate match ID: {match_id}")
            matches[match_id] = (key, match, path)
    if not matches:
        raise ValueError("No matches were found in the source catalogue.")
    print(f"Catalogue: {len(seasons)} competition seasons, {len(matches)} matches", flush=True)

    with database:
        metadata(database, sync_status="running", target_revision=revision, source_url=REPOSITORY)
        database.executemany(
            "INSERT INTO competitions(competition_id, competition_name) VALUES (?, ?) "
            "ON CONFLICT(competition_id) DO UPDATE SET competition_name=excluded.competition_name",
            ((c["competition_id"], c["competition_name"]) for c in seasons.values()),
        )
        database.executemany(
            "INSERT INTO seasons(competition_id, season_id, season_name) VALUES (?, ?, ?) "
            "ON CONFLICT(competition_id, season_id) DO UPDATE SET season_name=excluded.season_name",
            ((key[0], key[1], c["season_name"]) for key, c in seasons.items()),
        )
        database.executemany(
            "INSERT INTO matches(match_id, competition_id, season_id, match_date, kick_off, "
            "home_team, away_team, home_score, away_score, source_url) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?) "
            "ON CONFLICT(match_id) DO UPDATE SET competition_id=excluded.competition_id, "
            "season_id=excluded.season_id, match_date=excluded.match_date, kick_off=excluded.kick_off, "
            "home_team=excluded.home_team, away_team=excluded.away_team, home_score=excluded.home_score, "
            "away_score=excluded.away_score, source_url=excluded.source_url",
            ((match_id, key[0], key[1], m.get("match_date"), m.get("kick_off"),
              (m.get("home_team") or {}).get("home_team_name") or "Unknown team",
              (m.get("away_team") or {}).get("away_team_name") or "Unknown team",
              m.get("home_score"), m.get("away_score"), f"{REPOSITORY}/blob/{revision}/{path}")
             for match_id, (key, m, path) in matches.items()),
        )

    previous = {row[0]: (row[1], row[2]) for row in database.execute(
        "SELECT match_id, event_hash, event_status FROM match_imports"
    )}
    event_hashes = {match_id: files.get(f"data/events/{match_id}.json") for match_id in matches}
    todo = []
    imported = reused = missing = 0
    with database:
        for match_id, event_hash in event_hashes.items():
            if event_hash is None:
                database.execute("DELETE FROM shots WHERE match_id=?", (match_id,))
                database.execute(
                    "INSERT INTO match_imports VALUES (?, ?, NULL, 'missing') "
                    "ON CONFLICT(match_id) DO UPDATE SET revision=excluded.revision, "
                    "event_hash=NULL, event_status='missing'", (match_id, revision),
                )
                missing += 1
            elif previous.get(match_id) == (event_hash, "imported"):
                database.execute("UPDATE match_imports SET revision=? WHERE match_id=?", (revision, match_id))
                reused += 1
            else:
                todo.append(match_id)
    print(f"Events to download: {len(todo)}; unchanged: {reused}; unavailable: {missing}", flush=True)

    def read_events(match_id: int) -> list[tuple[Any, ...]]:
        return shot_rows(read_json(f"{base}/events/{match_id}.json"), match_id)

    insert_shot = (
        "INSERT INTO shots(event_id, match_id, team_name, player_name, period, minute, second, x, y, "
        "location_status, outcome, body_part, technique, shot_type, source_xg) "
        "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)"
    )
    for match_id, rows in fetch_concurrently(todo, read_events, workers):
        database.execute("DELETE FROM shots WHERE match_id=?", (match_id,))
        database.executemany(insert_shot, rows)
        database.execute(
            "INSERT INTO match_imports VALUES (?, ?, ?, 'imported') "
            "ON CONFLICT(match_id) DO UPDATE SET revision=excluded.revision, "
            "event_hash=excluded.event_hash, event_status='imported'",
            (match_id, revision, event_hashes[match_id]),
        )
        imported += 1
        if imported % 50 == 0:
            database.commit()
            print(f"Imported {imported}/{len(todo)} event files", flush=True)
    database.commit()

    with database:
        # Only remove matches previously managed by this synchronizer.
        database.execute("DELETE FROM matches WHERE match_id IN (SELECT match_id FROM match_imports WHERE revision <> ?)", (revision,))
        metadata(database, sync_status="complete", revision=revision, source_url=REPOSITORY,
                 imported_at=datetime.now(timezone.utc).isoformat())
    shot_count = database.execute("SELECT COUNT(*) FROM shots").fetchone()[0]
    print(f"Complete: {len(matches)} matches, {shot_count} stored shots, {imported} files downloaded.", flush=True)


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--ref", default="master", help="Git branch, tag or commit (default: master)")
    parser.add_argument("--workers", type=int, default=12, help="Concurrent downloads, 1 to 24 (default: 12)")
    parser.add_argument("--database", type=Path, default=Path(os.environ.get("MATCH_LENS_DB", ROOT / "storage" / "match-lens.sqlite")))
    args = parser.parse_args()
    if not 1 <= args.workers <= 24:
        parser.error("--workers must be between 1 and 24")
    try:
        database = open_database(args.database)
        try:
            sync(database, args.ref, args.workers)
        finally:
            database.close()
    except (OSError, ValueError, KeyError, RuntimeError, sqlite3.Error) as error:
        print(f"Import stopped: {error}. Run the same command to resume.", file=sys.stderr, flush=True)
        return 1
    except KeyboardInterrupt:
        print("Import interrupted. Run the same command to resume.", file=sys.stderr, flush=True)
        return 130
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
