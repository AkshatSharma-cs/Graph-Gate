"""Generate or check the manifest for the current release only."""
import argparse
import hashlib
import runpy
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
VERSION = runpy.run_path(str(ROOT / "backend/app/version.py"))["VERSION"]
DIST = ROOT / "dist"


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true", help="Verify against the existing manifest")
    args = parser.parse_args()
    manifest = DIST / "SHA256SUMS"
    names = (f"graphgate_ci-{VERSION}-py3-none-any.whl", f"graphgate_ci-{VERSION}.tar.gz",
             f"graphgate-skill-{VERSION}.zip")
    lines = []
    for name in names:
        with (DIST / name).open("rb") as stream:
            lines.append(f"{hashlib.file_digest(stream, 'sha256').hexdigest()}  {name}\n")
    contents = "".join(lines)
    if args.check:
        if contents != manifest.read_text(encoding="ascii"):
            raise SystemExit("Release checksum mismatch.")
    else:
        manifest.write_text(contents, encoding="ascii", newline="\n")
    print(contents, end="")


if __name__ == "__main__":
    main()
