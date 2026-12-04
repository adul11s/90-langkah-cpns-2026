#!/usr/bin/env python3
"""Create, preview or restore a CPNS backup using the local workspace."""

import argparse
import json
import os
from pathlib import Path
import sys
from tempfile import NamedTemporaryFile

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

from core import backup  # noqa: E402


def _export(root, destination):
    # Publish only a complete private file, and fail if the name already exists.
    archive = backup.create(root)
    temporary = None
    try:
        with NamedTemporaryFile("w", encoding="utf-8", dir=destination.parent,
                                prefix=".cpns-backup-", delete=False) as output:
            temporary = Path(output.name)
            json.dump(archive, output, ensure_ascii=False, separators=(",", ":"), allow_nan=False)
            output.flush()
            os.fsync(output.fileno())
        os.link(temporary, destination, follow_symlinks=False)
    finally:
        if temporary:
            temporary.unlink()
    return archive["manifest"]


def main(args=None):
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--root", type=Path, default=ROOT)
    commands = parser.add_subparsers(dest="command", required=True)
    for name in ("export", "preview", "restore"):
        command = commands.add_parser(name)
        command.add_argument("file", type=Path)
        if name == "restore":
            command.add_argument("--preview-id", required=True)
            command.add_argument("--confirm", action="store_true", required=True)
    options = parser.parse_args(args)
    try:
        if options.command == "export":
            result = _export(options.root, options.file)
        else:
            with options.file.open("rb") as source:
                archive = backup.decode(source.read(backup.MAX_ARCHIVE_BYTES + 1))
            if options.command == "preview":
                result = backup.preview(options.root, archive)
            else:
                result = backup.restore(options.root, archive, options.preview_id)
    except (OSError, ValueError, RecursionError) as error:
        print(f"Operasi backup gagal: {error}", file=sys.stderr)
        return 1
    print(json.dumps(result, ensure_ascii=False, indent=2))
    return 0


if __name__ == "__main__":
    sys.exit(main())
