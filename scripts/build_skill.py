"""Validate and package the GraphGate skill, including a fresh extraction check."""
import json
import re
import runpy
import tempfile
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo

import yaml

ROOT = Path(__file__).resolve().parents[1]
VERSION = runpy.run_path(str(ROOT / "backend/app/version.py"))["VERSION"]
FILES = (
    "SKILL.md",
    "LICENSE",
    *(f"references/{name}.md" for name in (
        "installation", "commands", "supported-formats", "workflows", "troubleshooting", "privacy"
    )),
    *(f"examples/{kind}-{revision}.json" for kind in ("native", "claude")
      for revision in ("original", "proposed")),
)
LIMIT = 50_000_000


def validate(folder: Path):
    payload = {}
    for name in FILES:
        file = folder / name
        if (not file.is_file() or file.resolve() != folder.resolve() / name
                or not 0 < file.stat().st_size <= 1_000_000):
            raise ValueError(f"Missing, linked, empty or oversized skill file: {name}")
        text = file.read_text(encoding="utf-8")
        if re.search(r"(?<![A-Za-z])[A-Za-z]:[\\/]|/(?:home|Users)/", text):
            raise ValueError(f"Machine-specific path in {name}")
        if name.endswith(".json"):
            if not isinstance(json.loads(text), dict):
                raise ValueError(f"Expected a JSON object in {name}")
        else:
            for target in re.findall(r"\]\(([^)]+)\)", text):
                if target == "https://github.com/AkshatSharma-cs/Graph-Gate/releases/tag/v1.0.0-rc.1":
                    continue
                resolved = (file.parent / target).resolve().relative_to(folder.resolve())
                if resolved.as_posix() not in FILES:
                    raise ValueError(f"Unpackaged reference in {name}: {target}")
        payload[name] = text.encode()
    if payload["LICENSE"] != (ROOT / "LICENSE").read_text(encoding="utf-8").encode():
        raise ValueError("Skill license must match the repository license.")
    start, header, body = payload["SKILL.md"].decode().split("---\n", 2)
    meta = yaml.safe_load(header)
    if start or not body.strip() or not isinstance(meta, dict) or set(meta) != {"name", "description"}:
        raise ValueError("Expected name and description frontmatter followed by instructions.")
    desc = meta["description"]
    if (meta["name"] != "graphgate" or meta["name"] != folder.name or
            not isinstance(desc, str) or not 1 <= len(desc.strip()) <= 1024):
        raise ValueError("Invalid skill name or description.")
    return payload


def extract_verified(path: Path, destination: Path):
    if path.stat().st_size > LIMIT:
        raise ValueError("ZIP exceeds 50 MB.")
    with ZipFile(path) as archive:
        if (sorted(archive.namelist()) != sorted(FILES) or
                any(item.file_size > 1_000_000 for item in archive.infolist()) or
                archive.testzip() is not None):
            raise ValueError("Invalid ZIP manifest, file size or checksum.")
        destination.mkdir()
        archive.extractall(destination)
    return validate(destination)


def main():
    payload = validate(ROOT / "skills/graphgate")
    path = ROOT / "dist" / f"graphgate-skill-{VERSION}.zip"
    path.parent.mkdir(exist_ok=True)
    with ZipFile(path, "w") as archive:
        for name, data in payload.items():
            info = ZipInfo(name, (1980, 1, 1, 0, 0, 0))
            info.create_system = 3
            info.external_attr = 0o100644 << 16
            archive.writestr(info, data, compress_type=ZIP_DEFLATED, compresslevel=9)
    with tempfile.TemporaryDirectory() as work:
        if extract_verified(path, Path(work) / "graphgate") != payload:
            raise ValueError("Extracted content differs from source.")
    print(f"{path.name}: {len(payload)} files, {path.stat().st_size} bytes")


if __name__ == "__main__":
    main()
