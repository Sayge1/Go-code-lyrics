"""Produce a reproducible Folium ZIP with the manifest at its root."""
import json
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo

root = Path(__file__).resolve().parents[1]
folder = root / "dist" / "go-code-lyrics"
manifest = json.loads((folder / "mod.json").read_text())
for field in ("client", "preview"):
    assert (folder / manifest[field]).is_file(), manifest[field]
dest = folder.parent / f"{manifest['id']}-{manifest['version']}.zip"
with ZipFile(dest, "w") as archive:
    for source in sorted(folder.rglob("*")):
        if source.is_file():
            info = ZipInfo(source.relative_to(folder).as_posix(), (2026, 1, 1, 0, 0, 0))
            info.external_attr = 0o100644 << 16
            archive.writestr(info, source.read_bytes(), compress_type=ZIP_DEFLATED)
print(dest)
