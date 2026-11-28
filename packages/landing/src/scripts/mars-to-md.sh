#!/usr/bin/env bash
# Convert every .mars notebook under packages/landing/mars into a Markdown
# file under packages/landing/md, preserving the directory structure.
#
# Conversion rules (matching the style of existing posts in md/):
#   - metadata.title            -> "# <title>"
#   - markdown cells            -> verbatim
#   - code cells                -> fenced ```rust block
#   - text outputs              -> fenced ```text block
#   - table outputs             -> Markdown table
#   - svg mime_bundle outputs   -> ![Notebook output](data:image/svg+xml;base64,...)
#
# Empty or invalid .mars files are skipped with a warning.
# Existing .md files are skipped unless --force is passed.

set -euo pipefail

FORCE=0
for arg in "$@"; do
  case "$arg" in
    --force|-f) FORCE=1 ;;
    *) echo "usage: $0 [--force]" >&2; exit 2 ;;
  esac
done

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
LANDING_DIR="$(cd "$SCRIPT_DIR/../.." && pwd)"
MARS_DIR="${MARS_DIR:-$LANDING_DIR/mars}"
MD_DIR="${MD_DIR:-$LANDING_DIR/md}"

if ! command -v python3 >/dev/null 2>&1; then
  echo "error: python3 is required" >&2
  exit 1
fi

MARS_DIR="$MARS_DIR" MD_DIR="$MD_DIR" FORCE="$FORCE" python3 - <<'PY'
import base64
import json
import os
import sys
from pathlib import Path

mars_dir = Path(os.environ["MARS_DIR"])
md_dir = Path(os.environ["MD_DIR"])


def esc(cell: str) -> str:
    return cell.replace("|", "\\|").replace("\n", " ").strip()


def render_table(output: dict) -> str:
    columns = [esc(c) for c in output.get("columns", [])]
    rows = [[esc(c) for c in row] for row in output.get("rows", [])]
    if not columns:
        return ""
    lines = [
        "| " + " | ".join(columns) + " |",
        "| " + " | ".join("---" for _ in columns) + " |",
    ]
    lines += ["| " + " | ".join(row) + " |" for row in rows]
    return "\n".join(lines)


def render_output(output: dict) -> str:
    otype = output.get("type")
    if otype == "text":
        text = output.get("text", "")
        if isinstance(text, list):
            text = "".join(text)
        return "```text\n" + text.rstrip("\n") + "\n```"
    if otype == "table":
        return render_table(output)
    if otype == "mime_bundle":
        svg = output.get("data", {}).get("image/svg+xml")
        if svg:
            b64 = base64.b64encode(svg.encode("utf-8")).decode("ascii")
            return f"![Notebook output](data:image/svg+xml;base64,{b64})"
    return ""


def yaml_scalar(value) -> str:
    s = str(value).replace("\n", " ").strip()
    if s == "":
        return "''"
    if any(ch in s for ch in ":#'\"[]{}") or s != s.strip():
        return "'" + s.replace("'", "''") + "'"
    return s


def render_frontmatter(fm: dict) -> str:
    lines = ["---"]
    for key, value in fm.items():
        if isinstance(value, (list, tuple)):
            lines.append(
                f"{key}: [{', '.join(yaml_scalar(v) for v in value)}]"
            )
        else:
            lines.append(f"{key}: {yaml_scalar(value)}")
    lines.append("---")
    return "\n".join(lines) + "\n\n"


def existing_frontmatter(dst: Path) -> str:
    try:
        text = dst.read_text(encoding="utf-8")
    except OSError:
        return ""
    if not text.startswith("---"):
        return ""
    end = text.find("\n---", 3)
    if end == -1:
        return ""
    return text[: end + len("\n---")] + "\n\n"


def frontmatter_for(nb: dict, dst: Path) -> str:
    meta = nb.get("metadata") or {}
    fm = meta.get("frontmatter")
    if isinstance(fm, dict) and fm:
        return render_frontmatter(fm)
    existing = existing_frontmatter(dst)
    if existing:
        return existing
    title = meta.get("title")
    if title:
        return render_frontmatter({"title": title})
    return ""


def convert(path: Path, dst: Path) -> str:
    with open(path, encoding="utf-8") as f:
        nb = json.load(f)

    parts = []
    title = nb.get("metadata", {}).get("title")
    if title:
        parts.append(f"# {title}\n")

    for cell in nb.get("cells", []):
        source = cell.get("source", "")
        if isinstance(source, list):
            source = "".join(source)
        source = source.rstrip("\n")
        if not source.strip():
            continue

        if cell.get("cell_type") == "markdown":
            parts.append(source)
        elif cell.get("cell_type") == "code":
            parts.append(f"```rust\n\n{source}\n```")
            for output in cell.get("outputs", []):
                rendered = render_output(output)
                if rendered:
                    parts.append(rendered)
        # other cell types are ignored

    return frontmatter_for(nb, dst) + "\n\n".join(parts) + "\n"


force = os.environ.get("FORCE") == "1"
converted = skipped = 0
for src in sorted(mars_dir.rglob("*.mars")):
    rel = src.relative_to(mars_dir)
    dst = md_dir / rel.with_suffix(".md")

    if dst.exists() and not force:
        print(f"skip (exists): {rel}", file=sys.stderr)
        skipped += 1
        continue

    if src.stat().st_size == 0:
        print(f"skip (empty): {rel}", file=sys.stderr)
        skipped += 1
        continue

    try:
        markdown = convert(src, dst)
    except (json.JSONDecodeError, KeyError, TypeError) as e:
        print(f"skip (invalid): {rel}: {e}", file=sys.stderr)
        skipped += 1
        continue

    dst.parent.mkdir(parents=True, exist_ok=True)
    dst.write_text(markdown, encoding="utf-8")
    converted += 1

print(f"converted {converted} notebook(s) -> {md_dir} ({skipped} skipped)")
PY
