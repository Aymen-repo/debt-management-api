#!/usr/bin/env python3
# Deyoun Backend Inspector
# Read-only inspection: does not modify the backend or connect to the database.
# It deliberately skips environment files and never reads their contents.

from __future__ import annotations

import argparse
import json
import re
import sys
import urllib.error
import urllib.request
from datetime import datetime
from pathlib import Path

SKIP_DIRS = {
    "node_modules", ".git", ".expo", "dist", "build", "coverage",
    ".next", ".cache", "__pycache__", "vendor"
}
SKIP_NAMES = {
    ".env", ".env.local", ".env.production", ".env.development",
    ".env.neon", ".env.test", "package-lock.json", "yarn.lock",
    "pnpm-lock.yaml"
}
SOURCE_EXTS = {".js", ".mjs", ".cjs", ".ts", ".prisma"}
SECRET_PATTERNS = [
    re.compile(r"(?i)(DATABASE_URL|JWT_SECRET|SECRET_KEY|ACCESS_TOKEN|REFRESH_TOKEN|PASSWORD)\s*[:=]\s*['\"`][^'\"`]*['\"`]"),
    re.compile(r"(?i)(authorization\s*:\s*bearer)\s+[A-Za-z0-9._~-]+"),
]

def safe_text(path: Path) -> str:
    """Read source text while suppressing obvious inline secret assignments."""
    try:
        text = path.read_text(encoding="utf-8", errors="replace")
    except OSError:
        return ""
    for pattern in SECRET_PATTERNS:
        text = pattern.sub(r"\1: [REDACTED]", text)
    return text

def iter_project_files(root: Path):
    for current, dirs, files in __import__("os").walk(root):
        dirs[:] = [d for d in dirs if d not in SKIP_DIRS]
        for name in files:
            p = Path(current) / name
            if name in SKIP_NAMES or name.startswith(".env"):
                continue
            if p.suffix.lower() in SOURCE_EXTS:
                yield p

def relative(path: Path, root: Path) -> str:
    return str(path.relative_to(root)).replace("\\", "/")

def discover_openapi(base_url: str):
    candidates = [
        "/api-docs/swagger.json",
        "/api-docs.json",
        "/swagger.json",
        "/openapi.json",
        "/api-docs/openapi.json",
    ]
    errors = []
    for endpoint in candidates:
        url = base_url.rstrip("/") + endpoint
        req = urllib.request.Request(url, headers={"Accept": "application/json"})
        try:
            with urllib.request.urlopen(req, timeout=4) as response:
                payload = response.read(8 * 1024 * 1024 + 1)
                if len(payload) > 8 * 1024 * 1024:
                    errors.append(f"{endpoint}: response exceeds 8 MB")
                    continue
                parsed = json.loads(payload.decode("utf-8"))
                if isinstance(parsed, dict) and (
                    "openapi" in parsed or "swagger" in parsed
                ):
                    return parsed, f"Retrieved from {url}"
                errors.append(f"{endpoint}: response was not an OpenAPI document")
        except (urllib.error.URLError, TimeoutError, json.JSONDecodeError, OSError) as exc:
            errors.append(f"{endpoint}: {type(exc).__name__}")
    return None, "; ".join(errors)

def extract_routes(files, root):
    routes = []
    route_re = re.compile(
        r"\b(router|app)\s*\.\s*(get|post|put|patch|delete|options|head|all)\s*"
        r"\(\s*(['\"`])([^'\"`]+)\3",
        re.IGNORECASE
    )
    for path in files:
        if "route" not in path.name.lower() and "/routes/" not in relative(path, root).lower():
            continue
        text = safe_text(path)
        for match in route_re.finditer(text):
            routes.append({
                "file": relative(path, root),
                "target": match.group(1),
                "method": match.group(2).upper(),
                "path": match.group(4),
            })
    # Stable de-duplication
    unique = {}
    for item in routes:
        key = (item["file"], item["method"], item["path"])
        unique[key] = item
    return sorted(unique.values(), key=lambda x: (x["file"], x["path"], x["method"]))

def extract_prisma(files, root):
    models = []
    for path in files:
        if path.name != "schema.prisma":
            continue
        text = safe_text(path)
        for match in re.finditer(r"\bmodel\s+(\w+)\s*\{(.*?)\n\}", text, re.S):
            name, body = match.groups()
            fields = []
            for line in body.splitlines():
                line = line.strip()
                if not line or line.startswith("//") or line.startswith("@@"):
                    continue
                field_match = re.match(r"(\w+)\s+([^\s]+)", line)
                if field_match:
                    fields.append({"name": field_match.group(1), "type": field_match.group(2)})
            models.append({"name": name, "fields": fields, "file": relative(path, root)})
    return models

def extract_swagger_annotations(files, root):
    found = []
    for path in files:
        if path.suffix.lower() not in {".js", ".mjs", ".cjs", ".ts"}:
            continue
        text = safe_text(path)
        if "@swagger" in text or "@openapi" in text:
            tags = re.findall(r"^\s*\*\s*(@(?:swagger|openapi).*)$", text, re.M)
            found.append({"file": relative(path, root), "annotation_lines": tags[:250]})
    return found

def main():
    parser = argparse.ArgumentParser(
        description="Inspect an existing Deyoun Node/Express backend without changing it."
    )
    parser.add_argument(
        "backend_path", nargs="?",
        default=str(Path.home() / "Desktop" / "debt-management-api"),
        help="Path to the existing backend project"
    )
    parser.add_argument(
        "--url", default="http://localhost:3000",
        help="Local backend URL used only to try common OpenAPI JSON endpoints"
    )
    args = parser.parse_args()

    root = Path(args.backend_path).expanduser().resolve()
    if not root.exists() or not root.is_dir():
        print(f"ERROR: Backend folder not found: {root}")
        sys.exit(1)

    files = list(iter_project_files(root))
    routes = extract_routes(files, root)
    models = extract_prisma(files, root)
    swagger = extract_swagger_annotations(files, root)

    # Capture relevant project structure without reading config or environment values.
    structure = []
    for p in sorted(root.iterdir(), key=lambda x: x.name.lower()):
        if p.name in SKIP_DIRS or p.name.startswith(".env"):
            continue
        structure.append(("[DIR] " if p.is_dir() else "[FILE] ") + p.name)

    package_summary = {}
    package_path = root / "package.json"
    if package_path.exists():
        try:
            package = json.loads(package_path.read_text(encoding="utf-8"))
            package_summary = {
                "name": package.get("name"),
                "version": package.get("version"),
                "scripts": package.get("scripts", {}),
                "dependencies": sorted((package.get("dependencies") or {}).keys()),
                "devDependencies": sorted((package.get("devDependencies") or {}).keys()),
            }
        except (OSError, json.JSONDecodeError):
            package_summary = {"warning": "package.json could not be parsed"}

    openapi, openapi_status = discover_openapi(args.url)

    output_dir = root / "backend-inspection"
    output_dir.mkdir(exist_ok=True)

    mapping = {
        "generated_at": datetime.now().isoformat(timespec="seconds"),
        "backend_root": str(root),
        "package": package_summary,
        "routes_found_in_source": routes,
        "prisma_models": models,
        "swagger_annotations": swagger,
        "openapi_retrieval": openapi_status,
        "notes": [
            "Routes found by source scanning are clues, not a substitute for the live OpenAPI document.",
            "Only source files and package metadata were inspected.",
            "Environment files, node_modules, lockfiles, and build folders were skipped.",
            "No database connection was made and no backend files were modified."
        ]
    }

    (output_dir / "frontend_mapping.json").write_text(
        json.dumps(mapping, ensure_ascii=False, indent=2), encoding="utf-8"
    )

    report = [
        "DEYOUN BACKEND INSPECTION REPORT",
        f"Generated: {mapping['generated_at']}",
        f"Backend: {root}",
        "",
        "TOP-LEVEL PROJECT CONTENTS",
        *structure,
        "",
        "PACKAGE SUMMARY",
        json.dumps(package_summary, ensure_ascii=False, indent=2),
        "",
        f"ROUTES FOUND IN SOURCE ({len(routes)})",
    ]
    for item in routes:
        report.append(f"{item['method']:7} {item['path']}    [{item['file']}]")
    report += ["", f"PRISMA MODELS ({len(models)})"]
    for model in models:
        report.append(f"\n{model['name']} ({model['file']})")
        report.extend(f"  - {field['name']}: {field['type']}" for field in model["fields"])
    report += ["", f"FILES WITH SWAGGER/OPENAPI ANNOTATIONS ({len(swagger)})"]
    for item in swagger:
        report.append(f"\n{item['file']}")
        report.extend(f"  {line}" for line in item["annotation_lines"])
    report += [
        "",
        "OPENAPI RETRIEVAL",
        openapi_status,
        "",
        "SAFETY",
        "No environment files were read. No database connection was made.",
        "No existing backend source/configuration files were changed."
    ]
    (output_dir / "backend_report.txt").write_text("\n".join(report), encoding="utf-8")

    if openapi is not None:
        (output_dir / "openapi.json").write_text(
            json.dumps(openapi, ensure_ascii=False, indent=2), encoding="utf-8"
        )
        print("OpenAPI document saved: backend-inspection\\openapi.json")
    else:
        print("OpenAPI JSON was not found at the common local endpoints.")
        print("The source scan and Swagger annotations were still collected.")

    print("\nInspection completed.")
    print(f"Files inspected: {len(files)}")
    print(f"Routes detected: {len(routes)}")
    print(f"Prisma models detected: {len(models)}")
    print(f"Swagger annotation files: {len(swagger)}")
    print(f"Output folder: {output_dir}")
    print("Generated: backend_report.txt, frontend_mapping.json" +
          (", openapi.json" if openapi is not None else ""))

if __name__ == "__main__":
    main()
