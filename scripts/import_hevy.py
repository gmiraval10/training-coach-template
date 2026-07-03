#!/usr/bin/env python3
"""Importa export CSV de Hevy → workouts/*.md + memory/exercise-registry.yaml"""

from __future__ import annotations

import argparse
import csv
import json
import re
import unicodedata
from collections import defaultdict
from dataclasses import dataclass, field
from datetime import datetime
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DEFAULT_CSV = ROOT / "data" / "hevy" / "workout_data.csv"
WORKOUTS_DIR = ROOT / "workouts"
REGISTRY_PATH = ROOT / "memory" / "exercise-registry.yaml"

MONTHS_ES = {
    "ene": 1,
    "feb": 2,
    "mar": 3,
    "abr": 4,
    "may": 5,
    "jun": 6,
    "jul": 7,
    "ago": 8,
    "sep": 9,
    "oct": 10,
    "nov": 11,
    "dic": 12,
    # English fallback
    "jan": 1,
    "apr": 4,
    "aug": 8,
    "dec": 12,
}


def slugify(text: str, max_len: int = 48) -> str:
    text = unicodedata.normalize("NFKD", text)
    text = text.encode("ascii", "ignore").decode("ascii")
    text = re.sub(r"[^a-zA-Z0-9]+", "_", text.lower()).strip("_")
    return text[:max_len] or "workout"


def parse_hevy_datetime(value: str) -> datetime | None:
    value = (value or "").strip()
    if not value:
        return None
    m = re.match(r"(\d{1,2})\s+([a-zA-Z]{3})\s+(\d{4}),\s*(\d{1,2}):(\d{2})", value)
    if not m:
        return None
    day, mon, year, hour, minute = m.groups()
    month = MONTHS_ES.get(mon.lower())
    if not month:
        return None
    return datetime(int(year), month, int(day), int(hour), int(minute))


def parse_float(value: str) -> float | None:
    value = (value or "").strip()
    if not value:
        return None
    try:
        return float(value.replace(",", "."))
    except ValueError:
        return None


def parse_int(value: str) -> int | None:
    value = (value or "").strip()
    if not value:
        return None
    try:
        return int(float(value))
    except ValueError:
        return None


def weight_column(fieldnames: list[str] | None) -> str:
    if not fieldnames:
        return "weight_kg"
    if "weight_kg" in fieldnames:
        return "weight_kg"
    if "weight_lbs" in fieldnames:
        return "weight_lbs"
    return "weight_kg"


def lbs_to_kg(lbs: float) -> float:
    return round(lbs * 0.453592, 2)


@dataclass
class SetRow:
    set_index: int
    set_type: str
    weight_kg: float | None
    reps: int | None
    rpe: float | None
    duration_seconds: int | None


@dataclass
class ExerciseBlock:
    name: str
    exercise_id: str
    notes: str
    superset_id: str
    sets: list[SetRow] = field(default_factory=list)


@dataclass
class WorkoutSession:
    title: str
    start_time: str
    end_time: str
    description: str
    start_dt: datetime
    end_dt: datetime | None
    exercises: list[ExerciseBlock] = field(default_factory=list)


def group_workouts(rows: list[dict]) -> list[WorkoutSession]:
    wcol = weight_column(list(rows[0].keys()) if rows else None)
    use_lbs = wcol == "weight_lbs"
    grouped: dict[tuple[str, str], WorkoutSession] = {}
    exercise_order: dict[tuple[str, str], list[str]] = defaultdict(list)

    for row in rows:
        key = (row.get("title") or "Sin título", row.get("start_time") or "")
        if key not in grouped:
            start_dt = parse_hevy_datetime(row.get("start_time") or "")
            end_dt = parse_hevy_datetime(row.get("end_time") or "")
            if not start_dt:
                continue
            grouped[key] = WorkoutSession(
                title=key[0],
                start_time=row.get("start_time") or "",
                end_time=row.get("end_time") or "",
                description=(row.get("description") or "").strip(),
                start_dt=start_dt,
                end_dt=end_dt,
            )

        session = grouped[key]
        ex_name = (row.get("exercise_title") or "Ejercicio").strip()
        ex_key = (ex_name, (row.get("exercise_notes") or "").strip())

        ex_map = {e.name: e for e in session.exercises}
        if ex_name not in ex_map:
            block = ExerciseBlock(
                name=ex_name,
                exercise_id=slugify(ex_name),
                notes=(row.get("exercise_notes") or "").strip(),
                superset_id=(row.get("superset_id") or "").strip(),
            )
            session.exercises.append(block)
            exercise_order[key].append(ex_name)

        block = next(e for e in session.exercises if e.name == ex_name)
        w = parse_float(row.get(wcol) or "")
        if w is not None and use_lbs:
            w = lbs_to_kg(w)

        block.sets.append(
            SetRow(
                set_index=parse_int(row.get("set_index") or "") or 0,
                set_type=(row.get("set_type") or "normal").strip() or "normal",
                weight_kg=w,
                reps=parse_int(row.get("reps") or ""),
                rpe=parse_float(row.get("rpe") or ""),
                duration_seconds=parse_int(row.get("duration_seconds") or ""),
            )
        )

    sessions = sorted(grouped.values(), key=lambda s: s.start_dt)
    return sessions


def session_filename(session: WorkoutSession) -> str:
    date = session.start_dt.strftime("%Y-%m-%d")
    time_slug = session.start_dt.strftime("%H%M")
    title_slug = slugify(session.title)
    return f"{date}-{time_slug}-{title_slug}.md"


def duration_minutes(session: WorkoutSession) -> int | None:
    if session.end_dt:
        delta = session.end_dt - session.start_dt
        return max(int(delta.total_seconds() // 60), 1)
    return None


def yaml_scalar(value) -> str:
    if value is None:
        return "null"
    if isinstance(value, bool):
        return "true" if value else "false"
    if isinstance(value, (int, float)):
        return str(value)
    return json.dumps(str(value), ensure_ascii=False)


def render_workout_md(session: WorkoutSession) -> str:
    date = session.start_dt.strftime("%Y-%m-%d")
    dur = duration_minutes(session)

    lines = [
        "---",
        f"date: {date}",
        "source: hevy_csv",
        f"title: {yaml_scalar(session.title)}",
        f"startTime: {yaml_scalar(session.start_dt.isoformat(timespec='minutes'))}",
        f"durationMinutes: {dur if dur is not None else 'null'}",
        "exercises:",
    ]

    for ex in session.exercises:
        lines.append(f"  - id: {ex.exercise_id}")
        lines.append(f"    name: {yaml_scalar(ex.name)}")
        if ex.notes:
            lines.append(f"    notes: {yaml_scalar(ex.notes)}")
        lines.append("    sets:")
        for s in sorted(ex.sets, key=lambda x: x.set_index):
            lines.append("      - reps: " + (str(s.reps) if s.reps is not None else "null"))
            w = s.weight_kg if s.weight_kg is not None else "null"
            lines.append(f"        weightKg: {w}")
            lines.append(f"        setType: {yaml_scalar(s.set_type)}")
            if s.rpe is not None:
                lines.append(f"        rpe: {s.rpe}")
        lines.append("")

    lines.append("---")
    lines.append("")
    lines.append(f"# {session.title}")
    lines.append("")
    lines.append(f"- **Inicio:** {session.start_time}")
    lines.append(f"- **Fin:** {session.end_time or '—'}")
    lines.append("")

    if session.description:
        lines.extend(["## Notas del entrenamiento", "", session.description, ""])

    lines.append("## Detalle importado de Hevy")
    lines.append("")
    for ex in session.exercises:
        lines.append(f"### {ex.name}")
        if ex.notes:
            lines.append(f"*{ex.notes}*")
            lines.append("")
        for s in sorted(ex.sets, key=lambda x: x.set_index):
            w = f"{s.weight_kg} kg" if s.weight_kg is not None else "—"
            rpe = f" @RPE{s.rpe}" if s.rpe is not None else ""
            lines.append(f"- Set {s.set_index + 1} ({s.set_type}): {w} × {s.reps or '—'} reps{rpe}")
        lines.append("")

    lines.extend(
        [
            "## Análisis",
            "",
            "_Pendiente — importado desde CSV. Pedí análisis al agente o compartí la próxima sesión desde Hevy._",
            "",
        ]
    )
    return "\n".join(lines)


def update_registry(sessions: list[WorkoutSession], existing: dict) -> dict:
    exercises = existing.get("exercises") or {}
    if not isinstance(exercises, dict):
        exercises = {}

    for session in sessions:
        date = session.start_dt.strftime("%Y-%m-%d")
        for ex in session.exercises:
            rec = exercises.get(ex.exercise_id) or {
                "name": ex.name,
                "sessionCount": 0,
                "mindMuscleScores": [],
            }
            rec["name"] = ex.name
            rec["sessionCount"] = int(rec.get("sessionCount") or 0) + 1
            rec["lastPerformed"] = date
            best_weight = max((s.weight_kg or 0) for s in ex.sets) if ex.sets else None
            best_reps = max((s.reps or 0) for s in ex.sets) if ex.sets else None
            if best_weight:
                rec["lastWeightKg"] = best_weight
            if best_reps:
                rec["lastReps"] = best_reps
            if ex.notes and ex.notes not in (rec.get("mindMuscleNotes") or ""):
                rec["mindMuscleNotes"] = ex.notes
            exercises[ex.exercise_id] = rec

    return {
        "meta": {
            "lastUpdated": datetime.now().strftime("%Y-%m-%d"),
            "totalSessions": len(sessions),
            "importSource": "hevy_csv",
        },
        "recommendedPrimary": existing.get("recommendedPrimary") or {},
        "exercises": exercises,
    }


def registry_to_yaml(data: dict) -> str:
    """Minimal YAML writer without PyYAML dependency for registry."""
    lines = [
        "# Registro acumulado por ejercicio. Actualizado por import Hevy CSV.",
        "",
        "meta:",
    ]
    for k, v in data.get("meta", {}).items():
        lines.append(f"  {k}: {json.dumps(v) if isinstance(v, str) else v}")
    lines.append("")
    lines.append("recommendedPrimary: {}")
    lines.append("")
    lines.append("exercises:")
    for ex_id, rec in sorted((data.get("exercises") or {}).items()):
        lines.append(f"  {ex_id}:")
        for k, v in rec.items():
            if isinstance(v, list):
                lines.append(f"    {k}: {json.dumps(v, ensure_ascii=False)}")
            elif isinstance(v, str):
                lines.append(f"    {k}: {json.dumps(v, ensure_ascii=False)}")
            else:
                lines.append(f"    {k}: {v}")
    lines.append("")
    return "\n".join(lines)


def import_csv(
    csv_path: Path,
    *,
    force: bool = False,
    dry_run: bool = False,
) -> dict:
    if not csv_path.exists():
        raise FileNotFoundError(f"No existe: {csv_path}")

    with csv_path.open(newline="", encoding="utf-8-sig") as f:
        rows = list(csv.DictReader(f))

    sessions = group_workouts(rows)
    WORKOUTS_DIR.mkdir(parents=True, exist_ok=True)

    created, skipped = 0, 0

    for session in sessions:
        path = WORKOUTS_DIR / session_filename(session)
        if path.exists() and not force:
            skipped += 1
            continue
        if not dry_run:
            path.write_text(render_workout_md(session), encoding="utf-8")
        created += 1

    registry_existing = {"exercises": {}, "recommendedPrimary": {}}
    if REGISTRY_PATH.exists() and not dry_run:
        # Keep it simple: rebuild from all sessions in workouts would be heavy;
        # merge from this import batch into fresh registry from CSV full history
        pass

    registry = update_registry(sessions, registry_existing)
    if not dry_run:
        REGISTRY_PATH.write_text(registry_to_yaml(registry), encoding="utf-8")

    return {
        "ok": True,
        "csv": str(csv_path),
        "rows": len(rows),
        "workouts": len(sessions),
        "created": created,
        "skipped": skipped,
        "dryRun": dry_run,
    }


def main() -> None:
    parser = argparse.ArgumentParser(description="Importar CSV de Hevy")
    parser.add_argument("csv", nargs="?", default=str(DEFAULT_CSV), help="Ruta al CSV")
    parser.add_argument("--force", action="store_true", help="Sobrescribir workouts existentes")
    parser.add_argument("--dry-run", action="store_true", help="Simular sin escribir")
    args = parser.parse_args()
    result = import_csv(Path(args.csv), force=args.force, dry_run=args.dry_run)
    print(json.dumps(result, indent=2, ensure_ascii=False))


if __name__ == "__main__":
    main()
