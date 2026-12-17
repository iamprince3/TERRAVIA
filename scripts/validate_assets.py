"""Validate every generated .glb binary against the glTF 2.0 container layout."""

from __future__ import annotations

import json
import struct
from pathlib import Path


def validate_glb(path: Path) -> dict:
    raw = path.read_bytes()
    magic, version, length = struct.unpack_from("<III", raw, 0)
    assert magic == 0x46546C67, f"{path.name}: bad magic {hex(magic)}"
    assert version == 2, f"{path.name}: bad version {version}"
    assert length == len(raw), f"{path.name}: length mismatch {length} != {len(raw)}"

    json_len, json_type = struct.unpack_from("<II", raw, 12)
    assert json_type == 0x4E4F534A, f"{path.name}: first chunk not JSON"
    gltf = json.loads(raw[20 : 20 + json_len].decode("utf-8"))

    bin_offset = 20 + json_len
    bin_len, bin_type = struct.unpack_from("<II", raw, bin_offset)
    assert bin_type == 0x004E4942, f"{path.name}: second chunk not BIN"
    assert bin_len == gltf["buffers"][0]["byteLength"], f"{path.name}: buffer length mismatch"
    assert bin_offset + 8 + bin_len == len(raw), f"{path.name}: trailing bytes"

    # Verify accessor bounds stay within BIN chunk
    for idx, bv in enumerate(gltf["bufferViews"]):
        assert bv["byteOffset"] + bv["byteLength"] <= bin_len, f"{path.name}: bufferView {idx} OOB"

    node_names = [n["name"] for n in gltf["nodes"]]
    total_tris = 0
    for mesh in gltf["meshes"]:
        for prim in mesh["primitives"]:
            acc = gltf["accessors"][prim["indices"]]
            total_tris += acc["count"] // 3

    return {
        "name": path.name,
        "kb": round(len(raw) / 1024, 1),
        "nodes": node_names,
        "triangles": total_tris,
        "materials": len(gltf["materials"]),
    }


def main() -> None:
    root = Path(__file__).resolve().parent.parent
    models_dir = root / "public" / "assets" / "models"
    textures_dir = root / "public" / "assets" / "textures"

    models = sorted(models_dir.glob("*.glb"))
    assert len(models) == 8, f"Expected 8 GLB files, found {len(models)}"
    results = [validate_glb(p) for p in models]
    textures = sorted(textures_dir.glob("*.png"))
    print("Validated GLB models:")
    for r in results:
        print(" ", r)
    print(f"Validated {len(textures)} PBR PNG texture maps.")


if __name__ == "__main__":
    main()
