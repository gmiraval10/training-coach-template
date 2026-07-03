#!/usr/bin/env python3
"""Servidor local del panel Training Coach. Mac + celular en la misma Wi‑Fi."""

from __future__ import annotations

import cgi
import json
import socket
import subprocess
import sys
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from io import BytesIO
from pathlib import Path
from urllib.parse import urlparse

ROOT = Path(__file__).resolve().parents[1]
PUBLIC = Path(__file__).resolve().parent / "public"
ATHLETE_JSON = ROOT / "config" / "athlete.json"
COACHES_JSON = ROOT / "config" / "coaches.json"
COACHES_DIR = ROOT / "prompts" / "coaches"
PROFILE_MD = ROOT / "memory" / "athlete-profile.md"
HEVY_CSV = ROOT / "data" / "hevy" / "workout_data.csv"
IMPORT_SCRIPT = ROOT / "scripts" / "import_hevy.py"
PORT = 8765
COACH_LAB_PORT = 5176

WEEKDAY_FROM_PROFILE = {
    "lun": "lunes",
    "mar": "martes",
    "mie": "miércoles",
    "jue": "jueves",
    "vie": "viernes",
    "sab": "sábado",
    "dom": "domingo",
}

GOAL_FROM_PROFILE = {
    "hipertrofia": "hypertrophy",
    "fuerza": "strength",
    "perdida_grasa": "general",
    "mantenimiento": "general",
}

BARRIER_NOTES = {
    "tiempo": "Falta de tiempo",
    "motivacion": "Motivación inconsistente",
    "verguenza": "Vergüenza en el gym",
    "lesion": "Lesión o molestia previa",
    "ninguna": "",
}

DAY_OPTIONS = [
    "lunes",
    "martes",
    "miércoles",
    "jueves",
    "viernes",
    "sábado",
    "domingo",
]

EXPERIENCE_OPTIONS = ["principiante", "intermedio", "avanzado"]
GOAL_OPTIONS = [
    ("hypertrophy", "Hipertrofia"),
    ("strength", "Fuerza"),
    ("powerlifting", "Powerlifting"),
    ("general", "General / salud"),
    ("mind-muscle", "Conexión mente-músculo"),
]


def local_ip() -> str:
    try:
        with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as s:
            s.connect(("8.8.8.8", 80))
            return s.getsockname()[0]
    except OSError:
        return "127.0.0.1"


def read_json(path: Path, fallback: dict | list) -> dict | list:
    if not path.exists():
        return fallback
    return json.loads(path.read_text(encoding="utf-8"))


def write_json(path: Path, data: dict | list) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


def coach_name(coach_id: str) -> str:
    coaches = read_json(COACHES_JSON, {"coaches": []})
    for c in coaches.get("coaches", []):
        if c["id"] == coach_id:
            return f"{c.get('emoji', '')} {c['name']}".strip()
    return coach_id


def sync_profile_md(athlete: dict) -> None:
    """Regenera la sección Datos base en athlete-profile.md sin tocar lo aprendido."""
    p = athlete.get("profile", {})
    g = athlete.get("goals", {})
    s = athlete.get("schedule", {})
    h = athlete.get("health", {})
    c = athlete.get("coaching", {})

    days = ", ".join(s.get("preferredDays") or []) or "—"
    injuries = ", ".join(h.get("injuries") or []) or "—"
    weight = p.get("weightKg")
    weight_str = f"{weight} kg" if weight is not None else "—"
    height = p.get("heightCm")
    height_str = f"{height} cm" if height is not None else "—"

    base = f"""## Datos base

> Editado desde el panel web (`config/athlete.json`). El agente lee esto en cada sesión.

- **Nombre / alias:** {p.get("name") or "—"} / {p.get("alias") or "—"}
- **Edad:** {p.get("age") if p.get("age") is not None else "—"}
- **Peso / altura:** {weight_str} / {height_str}
- **Experiencia:** {p.get("experience") or "—"}
- **Objetivo principal:** {g.get("primary") or "—"} — {g.get("description") or ""}
- **Días por semana (objetivo):** {g.get("targetDaysPerWeek") or "—"}
- **Días preferidos:** {days}
- **Lesiones:** {injuries}
- **Limitaciones:** {h.get("limitations") or "—"}
- **Notas de salud:** {h.get("notes") or "—"}
- **Coach predeterminado:** {coach_name(c.get("defaultCoachId", "general"))}
"""

    if PROFILE_MD.exists():
        text = PROFILE_MD.read_text(encoding="utf-8")
        marker = "## Estado actual"
        if marker in text:
            learned = text.split(marker, 1)[1]
            header = "# Perfil del atleta\n\n> Memoria del atleta. **Datos base** = panel web; **Estado actual** = aprendido por el agente.\n\n"
            PROFILE_MD.write_text(header + base + "\n" + marker + learned, encoding="utf-8")
            return

    PROFILE_MD.parent.mkdir(parents=True, exist_ok=True)
    PROFILE_MD.write_text(
        "# Perfil del atleta\n\n"
        "> Memoria del atleta. **Datos base** = panel web; **Estado actual** = aprendido por el agente.\n\n"
        + base
        + "\n## Estado actual (aprendido)\n\n_Pendiente — se completa con la primera sesión analizada._\n",
        encoding="utf-8",
    )


def save_athlete(data: dict) -> None:
    write_json(ATHLETE_JSON, data)
    coaches = read_json(COACHES_JSON, {"coaches": []})
    if isinstance(coaches, dict):
        coaches["defaultCoachId"] = data.get("coaching", {}).get("defaultCoachId", "general")
        write_json(COACHES_JSON, coaches)
    sync_profile_md(data)


def coach_id_from_code(code: str) -> str:
    return code.lower().replace("-", "_")


def athlete_from_onboarding(profile: dict) -> dict:
    athlete = read_json(ATHLETE_JSON, {})
    if not isinstance(athlete, dict):
        athlete = {}

    injuries = list(athlete.get("health", {}).get("injuries") or [])
    barrier = profile.get("barrier")
    barrier_note = BARRIER_NOTES.get(barrier, "")
    if barrier == "lesion" and barrier_note and barrier_note not in injuries:
        injuries.append(barrier_note)

    preferred = [WEEKDAY_FROM_PROFILE[d] for d in profile.get("preferredDays", []) if d in WEEKDAY_FROM_PROFILE]

    athlete.setdefault("profile", {})
    athlete.setdefault("goals", {})
    athlete.setdefault("schedule", {})
    athlete.setdefault("health", {})
    athlete.setdefault("coaching", {})

    athlete["profile"].update(
        {
            "age": profile.get("age"),
            "weightKg": profile.get("weightKg"),
            "heightCm": profile.get("heightCm"),
            "experience": profile.get("experience", athlete["profile"].get("experience", "intermedio")),
        }
    )
    athlete["goals"].update(
        {
            "primary": GOAL_FROM_PROFILE.get(profile.get("goal"), "general"),
            "description": athlete["goals"].get("description") or f"Coach generado · objetivo {profile.get('goal')}",
            "targetDaysPerWeek": profile.get("daysPerWeek", athlete["goals"].get("targetDaysPerWeek", 3)),
        }
    )
    athlete["schedule"]["preferredDays"] = preferred
    notes = [n for n in [barrier_note, athlete["health"].get("notes")] if n]
    athlete["health"].update(
        {
            "injuries": injuries,
            "notes": " · ".join(dict.fromkeys(notes)) if notes else athlete["health"].get("notes", ""),
        }
    )
    athlete["coaching"]["language"] = athlete["coaching"].get("language", "es")
    return athlete


def save_generated_coach(payload: dict) -> dict:
    code = payload.get("code", "").strip()
    markdown = payload.get("markdown", "").strip()
    display_name = payload.get("displayName") or payload.get("archetypeName") or "Mi Coach"
    internal_md = (payload.get("internalMarkdown") or "").strip()
    profile = payload.get("profile") or {}

    if not code or not markdown:
        return {"ok": False, "error": "Faltan code o markdown"}

    coach_id = coach_id_from_code(code)
    COACHES_DIR.mkdir(parents=True, exist_ok=True)
    coach_path = COACHES_DIR / f"{coach_id}.md"

    body = f"""---
generated: true
code: {code}
displayName: {display_name}
---

{markdown}
"""
    if internal_md:
        body += f"\n\n<!-- INTERNAL_TEAM_ONLY\n{internal_md}\n-->\n"

    coach_path.write_text(body, encoding="utf-8")

    coaches_data = read_json(COACHES_JSON, {"coaches": [], "defaultCoachId": "general"})
    if not isinstance(coaches_data, dict):
        coaches_data = {"coaches": [], "defaultCoachId": "general"}
    coaches_list = coaches_data.get("coaches") or []

    entry = {
        "id": coach_id,
        "name": display_name,
        "emoji": "🎯",
        "description": f"Generado · {code}",
        "generated": True,
        "code": code,
    }
    coaches_list = [c for c in coaches_list if c.get("id") != coach_id]
    coaches_list.append(entry)
    coaches_data["coaches"] = coaches_list

    if payload.get("setAsDefault", True):
        coaches_data["defaultCoachId"] = coach_id

    write_json(COACHES_JSON, coaches_data)

    athlete = athlete_from_onboarding(profile)
    athlete["coaching"]["defaultCoachId"] = coaches_data["defaultCoachId"]
    save_athlete(athlete)

    return {
        "ok": True,
        "coachId": coach_id,
        "path": str(coach_path.relative_to(ROOT)),
        "defaultCoachId": coaches_data["defaultCoachId"],
    }


def run_hevy_import(force: bool = False) -> dict:
    if not IMPORT_SCRIPT.exists():
        return {"ok": False, "error": "import_hevy.py no encontrado"}
    if not HEVY_CSV.exists():
        return {"ok": False, "error": "No hay CSV en data/hevy/workout_data.csv"}
    cmd = [sys.executable, str(IMPORT_SCRIPT), str(HEVY_CSV)]
    if force:
        cmd.append("--force")
    result = subprocess.run(cmd, capture_output=True, text=True, cwd=str(ROOT))
    if result.returncode != 0:
        return {"ok": False, "error": result.stderr or result.stdout or "Import falló"}
    try:
        return {"ok": True, **json.loads(result.stdout)}
    except json.JSONDecodeError:
        return {"ok": True, "output": result.stdout.strip()}


def save_hevy_csv(content: bytes) -> None:
    HEVY_CSV.parent.mkdir(parents=True, exist_ok=True)
    HEVY_CSV.write_bytes(content)


def hevy_status() -> dict:
    workouts_dir = ROOT / "workouts"
    if not HEVY_CSV.exists():
        return {"ok": True, "hasCsv": False, "workoutFiles": len(list(workouts_dir.glob("*.md")))}
    lines = HEVY_CSV.read_text(encoding="utf-8-sig").count("\n")
    return {
        "ok": True,
        "hasCsv": True,
        "path": str(HEVY_CSV.relative_to(ROOT)),
        "csvLines": lines,
        "workoutFiles": len(list(workouts_dir.glob("*.md"))),
    }


class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(PUBLIC), **kwargs)

    def log_message(self, fmt, *args):
        print(f"[dashboard] {self.address_string()} — {fmt % args}")

    def end_headers(self):
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")
        super().end_headers()

    def do_OPTIONS(self):
        self.send_response(204)
        self.end_headers()

    def do_GET(self):
        path = urlparse(self.path).path
        if path == "/api/athlete":
            self._json_response(read_json(ATHLETE_JSON, {}))
            return
        if path == "/api/coaches":
            self._json_response(read_json(COACHES_JSON, {}))
            return
        if path == "/api/meta":
            self._json_response(
                {
                    "port": PORT,
                    "localUrl": f"http://127.0.0.1:{PORT}",
                    "networkUrl": f"http://{local_ip()}:{PORT}",
                    "coachLabUrl": f"http://127.0.0.1:{COACH_LAB_PORT}",
                    "coachLabNetworkUrl": f"http://{local_ip()}:{COACH_LAB_PORT}",
                    "dayOptions": DAY_OPTIONS,
                    "experienceOptions": EXPERIENCE_OPTIONS,
                    "goalOptions": [{"id": k, "label": v} for k, v in GOAL_OPTIONS],
                }
            )
            return
        if path == "/api/default-coach":
            athlete = read_json(ATHLETE_JSON, {})
            cid = athlete.get("coaching", {}).get("defaultCoachId", "general")
            self._json_response({"coachId": cid, "label": coach_name(cid)})
            return
        if path == "/api/hevy/status":
            self._json_response(hevy_status())
            return
        return super().do_GET()

    def do_POST(self):
        path = urlparse(self.path).path
        length = int(self.headers.get("Content-Length", 0))
        body = self.rfile.read(length) if length else b"{}"
        content_type = self.headers.get("Content-Type", "")

        if path == "/api/hevy/upload" and "multipart/form-data" in content_type:
            self._handle_hevy_upload(content_type, body)
            return

        try:
            payload = json.loads(body.decode("utf-8") or "{}")
        except json.JSONDecodeError:
            self._json_response({"ok": False, "error": "JSON inválido"}, status=400)
            return

        if path == "/api/athlete":
            save_athlete(payload)
            self._json_response({"ok": True})
            return
        if path == "/api/coaches/generate":
            self._json_response(save_generated_coach(payload))
            return
        if path == "/api/hevy/import":
            force = bool(payload.get("force"))
            self._json_response(run_hevy_import(force=force))
            return

        self._json_response({"ok": False, "error": "Not found"}, status=404)

    def _handle_hevy_upload(self, content_type: str, body: bytes) -> None:
        environ = {
            "REQUEST_METHOD": "POST",
            "CONTENT_TYPE": content_type,
            "CONTENT_LENGTH": str(len(body)),
        }
        form = cgi.FieldStorage(fp=BytesIO(body), headers={"content-type": content_type}, environ=environ)
        if "file" not in form:
            self._json_response({"ok": False, "error": "Falta el archivo"}, status=400)
            return
        item = form["file"]
        if not item.file:
            self._json_response({"ok": False, "error": "Archivo vacío"}, status=400)
            return
        data = item.file.read()
        if not data:
            self._json_response({"ok": False, "error": "Archivo vacío"}, status=400)
            return
        save_hevy_csv(data)
        force = form.getfirst("force") == "true"
        result = run_hevy_import(force=force)
        self._json_response(result)

    def _json_response(self, data, status=200):
        encoded = json.dumps(data, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(encoded)))
        self.end_headers()
        self.wfile.write(encoded)


def main():
    ip = local_ip()
    print("\n  Training Coach — Panel local\n")
    print(f"  Mac:     http://127.0.0.1:{PORT}")
    print(f"  Celular: http://{ip}:{PORT}  (misma Wi‑Fi)")
    print(f"\n  Coach Lab: http://127.0.0.1:{COACH_LAB_PORT}  (npm run coach-lab)\n")
    server = ThreadingHTTPServer(("0.0.0.0", PORT), Handler)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\n  Detenido.")
        server.server_close()


if __name__ == "__main__":
    main()
