"""Explicit local configuration file operations, shared by save and restore."""
from __future__ import annotations

import argparse
import hashlib
import json
import os
import stat
import sys
import tempfile
from pathlib import Path
from collections.abc import Callable

from backend.app.configuration import MAX_BYTES, InvalidConfiguration, compare, inspect, load_document


def read_local(path: Path) -> tuple[bytes, os.stat_result]:
    before = path.lstat()
    if not stat.S_ISREG(before.st_mode):
        raise ValueError(f"Choose a regular file, without a symbolic link: {path}")
    with path.open("rb") as stream:
        data = stream.read(MAX_BYTES + 1)
        after = os.fstat(stream.fileno())
    if file_version(before) != file_version(after):
        raise ValueError(f"File changed while reading: {path}")
    if len(data) > MAX_BYTES:
        raise ValueError("Configuration exceeds the 1 MB limit.")
    return data, after


def file_version(info):
    return (info.st_dev, info.st_ino, info.st_size, info.st_mtime_ns, info.st_mode)


def digest(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def approval_token(operation, target_path, target, source_path, source, selected):
    """Bind approval to the operation, both file locations, format and exact bytes."""
    review = [operation, str(target_path.resolve()), digest(target),
              str(source_path.resolve()), digest(source), selected]
    return digest(json.dumps(review, ensure_ascii=True).encode("ascii"))


def write_temp(directory: Path, data: bytes, mode: int, prefix: str) -> Path:
    fd, name = tempfile.mkstemp(dir=directory, prefix=prefix)
    path = Path(name)
    try:
        with os.fdopen(fd, "wb") as stream:
            stream.write(data)
            stream.flush()
            os.fsync(stream.fileno())
        path.chmod(mode)
        return path
    except BaseException:
        path.unlink(missing_ok=True)
        raise


def replace_config(target: Path, proposed: bytes, expected: bytes, original_stat, selected: str,
                   *, check_source: Callable[[], None] | None = None) -> Path:
    """Back up the old bytes before atomically replacing an existing regular file."""
    working = load_document(proposed, selected)
    mode = stat.S_IMODE(original_stat.st_mode)
    lock = target.with_name(f".{target.name}.graphgate.lock")
    fd = os.open(lock, os.O_CREAT | os.O_EXCL | os.O_WRONLY, 0o600)
    os.close(fd)
    backup = None
    staged = None
    try:
        actual, info = read_local(target)
        if actual != expected or file_version(info) != file_version(original_stat):
            raise ValueError("The target changed since preview. Preview again.")
        if check_source is not None:
            check_source()
        # mkstemp creates an exclusive path, so an existing backup is never overwritten.
        backup = write_temp(target.parent, expected, 0o600, f"{target.name}.backup-")
        staged = write_temp(target.parent, proposed, mode, f".{target.name}.staged-")
        actual, info = read_local(target)
        if actual != expected or file_version(info) != file_version(original_stat):
            raise ValueError("The target changed during staging. Preview again.")
        if check_source is not None:
            check_source()
        os.replace(staged, target)
        written, _ = read_local(target)
        if written != proposed:
            raise ValueError("The target changed after replacement. Inspect it before restoring.")
        load_document(written, working.format)
        return backup
    except (OSError, ValueError) as exc:
        if backup is not None:
            raise ValueError(f"{exc} Recovery backup: {backup}") from exc
        raise
    finally:
        try:
            if staged is not None and staged.exists():
                if os.name == "nt":
                    staged.chmod(stat.S_IREAD | stat.S_IWRITE)
                staged.unlink()
        finally:
            lock.unlink(missing_ok=True)


def build_config_parser():
    parser = argparse.ArgumentParser(prog="graphgate", description="Validate, preview, save or restore a GraphGate workspace document.")
    commands = parser.add_subparsers(dest="operation", required=True)
    validation = commands.add_parser("validate")
    validation.add_argument("source", type=Path)
    validation.add_argument("--format", choices=("auto", "native", "claude"), default="auto")
    for operation in ("preview", "save", "restore"):
        command = commands.add_parser(operation)
        command.add_argument("--target", type=Path, required=True, help="Existing local file to compare or replace")
        command.add_argument("--backup" if operation == "restore" else "--source",
                             dest="source", type=Path, required=True)
        command.add_argument("--format", choices=("auto", "native", "claude"), default="auto")
        command.add_argument("--show-values", action="store_true", help="Include changed values in this local terminal")
        if operation in ("save", "restore"):
            command.add_argument("--confirm", metavar="PREVIEW_TOKEN",
                                 help="Approve the exact inputs listed in a matching preview")
        if operation == "restore":
            command.add_argument("--preview", action="store_true", help="Show the restoration without writing")
    return parser


def config_main(argv):
    args = build_config_parser().parse_args(argv)
    try:
        source, source_info = read_local(args.source)
        if args.operation == "validate":
            document = load_document(source, args.format)
            review = inspect(document)
            policy = review["policy"]
            print(f"Valid {document.format} configuration. Policy: {policy['status']}.")
            if permission_review := review.get("permission_review"):
                print(f"Permission declarations · Unsupported: {permission_review['unsupported']} · "
                      f"Duplicates: {permission_review['duplicates']}")
                for category, entries in permission_review["rules"].items():
                    for index, entry in enumerate(entries, start=1):
                        if entry["duplicate"] or entry["status"] == "unsupported":
                            messages = []
                            if entry["duplicate"]:
                                messages.append("Duplicate in this list.")
                            if entry["status"] == "unsupported":
                                messages.append(entry["message"])
                            print(f"  permissions.{category}[{index}]: {' '.join(messages)}")
            return 0

        target, info = read_local(args.target)
        if args.source.samefile(args.target):
            raise ValueError("Choose different source and target files.")
        restoring = args.operation == "restore"
        try:
            original = load_document(target, args.format)
        except InvalidConfiguration:
            if not restoring:
                raise
            original = None
        working = load_document(source, args.format)
        if original and working.format != original.format:
            raise ValueError("The target and proposal must have the same configuration format.")
        rows = [row for row in compare(original, working) if row["kind"] != "unchanged"] if original else []
        token = approval_token("restore" if restoring else "save", args.target, target,
                               args.source, source, working.format)
        print(f"Target: {args.target}")
        print(f"Proposal: {args.source}")
        print(f"Target digest: {digest(target)}")
        print(f"Proposal digest: {digest(source)}")
        print(f"Preview token: {token}")
        for row in rows:
            print(f"  {row['kind']}: {json.dumps(row['path'], ensure_ascii=True)}")
            for detail in row.get("details", []):
                print(f"    {detail['kind']}: {json.dumps(detail['key'], ensure_ascii=True)}")
            if args.show_values:
                print("    Before:", ascii(row["before"]) if row["before"] is not None else "(absent)")
                print("    After: ", ascii(row["after"]) if row["after"] is not None else "(absent)")
        print(f"{len(rows)} change(s).")
        if original is None:
            print("The current target is invalid. Restoration will replace it with the validated backup.")
        elif restoring and not rows and source != target:
            print("Restoration will recover the backup's original file bytes.")
        if args.operation == "preview" or restoring and args.preview:
            return 0
        if args.confirm is not None:
            if args.confirm != token:
                raise ValueError("Confirmation does not match the reviewed target and proposal. Preview again.")
        elif not sys.stdin.isatty() or input(f"Type {args.operation} to apply: ") != args.operation:
            raise ValueError("File replacement requires explicit confirmation.")
        if source == target or not restoring and not rows:
            print("No changes to apply.")
            return 0
        def check_source():
            current, current_info = read_local(args.source)
            if current != source or file_version(current_info) != file_version(source_info):
                raise ValueError("The proposal changed after preview. Preview again.")

        backup = replace_config(args.target, source, target, info, working.format, check_source=check_source)
        print(f"Updated and validated: {args.target}")
        print(f"Backup: {backup}")
        print(f"Review recovery with: graphgate restore --target {json.dumps(str(args.target))} "
              f"--backup {json.dumps(str(backup))} --format {working.format} --preview")
        return 0
    except (OSError, ValueError, EOFError) as exc:
        print(f"GraphGate: {exc}", file=sys.stderr)
        return 2
