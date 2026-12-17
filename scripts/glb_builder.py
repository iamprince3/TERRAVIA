"""Pure-Python glTF 2.0 binary (.glb) builder for TERRAVIA 3D asset library.

Produces Blender-compatible and Three.js-compatible .glb files with:
- Indexed triangle meshes (POSITION, NORMAL, TEXCOORD_0)
- Exact accessor min/max bounds per glTF 2.0 specification
- PBR metallic-roughness, emissive, double-sided, and alpha-blended materials
- Hierarchical named nodes for articulated sub-parts (e.g., vehicle wheels/steering)
"""

from __future__ import annotations

import json
import math
import struct
from dataclasses import dataclass, field
from pathlib import Path
from typing import Dict, List, Optional, Tuple

import numpy as np


@dataclass
class MaterialSpec:
    name: str
    base_color: Tuple[float, float, float, float] = (0.8, 0.8, 0.8, 1.0)
    metallic: float = 0.0
    roughness: float = 0.6
    emissive: Tuple[float, float, float] = (0.0, 0.0, 0.0)
    alpha_mode: str = "OPAQUE"
    double_sided: bool = False


@dataclass
class MeshData:
    positions: List[Tuple[float, float, float]] = field(default_factory=list)
    normals: List[Tuple[float, float, float]] = field(default_factory=list)
    uvs: List[Tuple[float, float]] = field(default_factory=list)
    indices: List[int] = field(default_factory=list)

    def add_triangle_mesh(
        self,
        verts: np.ndarray,
        tris: np.ndarray,
        uvs: Optional[np.ndarray] = None,
        smooth: bool = True,
    ) -> None:
        base = len(self.positions)
        v = np.asarray(verts, dtype=np.float32)
        f = np.asarray(tris, dtype=np.uint32)

        if smooth:
            nrm = np.zeros_like(v, dtype=np.float32)
            v0 = v[f[:, 0]]
            v1 = v[f[:, 1]]
            v2 = v[f[:, 2]]
            fn = np.cross(v1 - v0, v2 - v0)
            np.add.at(nrm, f[:, 0], fn)
            np.add.at(nrm, f[:, 1], fn)
            np.add.at(nrm, f[:, 2], fn)
            lens = np.linalg.norm(nrm, axis=1, keepdims=True)
            lens = np.where(lens < 1e-8, 1.0, lens)
            nrm = nrm / lens
        else:
            # Flat shading: duplicate vertices per face
            flat_v = v[f.reshape(-1)]
            v0 = flat_v[0::3]
            v1 = flat_v[1::3]
            v2 = flat_v[2::3]
            fn = np.cross(v1 - v0, v2 - v0)
            lens = np.linalg.norm(fn, axis=1, keepdims=True)
            lens = np.where(lens < 1e-8, 1.0, lens)
            fn = fn / lens
            nrm = np.repeat(fn, 3, axis=0)
            v = flat_v
            if uvs is not None:
                uvs = np.asarray(uvs, dtype=np.float32)[f.reshape(-1)]
            f = np.arange(len(v), dtype=np.uint32).reshape(-1, 3)

        if uvs is None:
            uv_arr = np.column_stack([v[:, 0] + v[:, 2], v[:, 1]]).astype(np.float32)
        else:
            uv_arr = np.asarray(uvs, dtype=np.float32)

        self.positions.extend(map(tuple, v.tolist()))
        self.normals.extend(map(tuple, nrm.tolist()))
        self.uvs.extend(map(tuple, uv_arr.tolist()))
        self.indices.extend((f.reshape(-1) + base).tolist())


class GlbScene:
    def __init__(self, name: str) -> None:
        self.name = name
        self.materials: List[MaterialSpec] = []
        self.material_index: Dict[str, int] = {}
        self.meshes: List[dict] = []
        self.nodes: List[dict] = []
        self.root_nodes: List[int] = []

    def add_material(self, mat: MaterialSpec) -> int:
        if mat.name in self.material_index:
            return self.material_index[mat.name]
        idx = len(self.materials)
        self.materials.append(mat)
        self.material_index[mat.name] = idx
        return idx

    def create_node(
        self,
        name: str,
        translation: Tuple[float, float, float] = (0.0, 0.0, 0.0),
        rotation: Tuple[float, float, float, float] = (0.0, 0.0, 0.0, 1.0),
        scale: Tuple[float, float, float] = (1.0, 1.0, 1.0),
        primitives: Optional[List[Tuple[MeshData, int]]] = None,
        parent: Optional[int] = None,
    ) -> int:
        node: dict = {"name": name}
        if translation != (0.0, 0.0, 0.0):
            node["translation"] = [float(x) for x in translation]
        if rotation != (0.0, 0.0, 0.0, 1.0):
            node["rotation"] = [float(x) for x in rotation]
        if scale != (1.0, 1.0, 1.0):
            node["scale"] = [float(x) for x in scale]

        if primitives:
            mesh_idx = len(self.meshes)
            self.meshes.append({"name": f"{name}_mesh", "primitives": primitives})
            node["mesh"] = mesh_idx

        node_idx = len(self.nodes)
        self.nodes.append(node)
        if parent is None:
            self.root_nodes.append(node_idx)
        else:
            self.nodes[parent].setdefault("children", []).append(node_idx)
        return node_idx

    def export_glb(self, path: Path) -> int:
        bin_chunks = bytearray()
        buffer_views: List[dict] = []
        accessors: List[dict] = []

        def append_buffer(data: bytes, target: Optional[int] = None) -> int:
            # Align to 4 bytes
            pad = (-len(bin_chunks)) % 4
            if pad:
                bin_chunks.extend(b"\x00" * pad)
            offset = len(bin_chunks)
            bin_chunks.extend(data)
            bv: dict = {
                "buffer": 0,
                "byteOffset": offset,
                "byteLength": len(data),
            }
            if target is not None:
                bv["target"] = target
            idx = len(buffer_views)
            buffer_views.append(bv)
            return idx

        gltf_meshes: List[dict] = []
        for mesh_entry in self.meshes:
            gltf_prims: List[dict] = []
            for mesh_data, mat_idx in mesh_entry["primitives"]:
                if not mesh_data.positions or not mesh_data.indices:
                    continue
                pos = np.asarray(mesh_data.positions, dtype=np.float32)
                nrm = np.asarray(mesh_data.normals, dtype=np.float32)
                uv = np.asarray(mesh_data.uvs, dtype=np.float32)
                ind = np.asarray(mesh_data.indices, dtype=np.uint32)

                pos_bv = append_buffer(pos.tobytes(), target=34962)
                nrm_bv = append_buffer(nrm.tobytes(), target=34962)
                uv_bv = append_buffer(uv.tobytes(), target=34962)
                ind_bv = append_buffer(ind.tobytes(), target=34963)

                pos_acc = len(accessors)
                accessors.append(
                    {
                        "bufferView": pos_bv,
                        "componentType": 5126,
                        "count": len(pos),
                        "type": "VEC3",
                        "min": [float(x) for x in pos.min(axis=0)],
                        "max": [float(x) for x in pos.max(axis=0)],
                    }
                )
                nrm_acc = len(accessors)
                accessors.append(
                    {
                        "bufferView": nrm_bv,
                        "componentType": 5126,
                        "count": len(nrm),
                        "type": "VEC3",
                    }
                )
                uv_acc = len(accessors)
                accessors.append(
                    {
                        "bufferView": uv_bv,
                        "componentType": 5126,
                        "count": len(uv),
                        "type": "VEC2",
                    }
                )
                ind_acc = len(accessors)
                accessors.append(
                    {
                        "bufferView": ind_bv,
                        "componentType": 5125,
                        "count": len(ind),
                        "type": "SCALAR",
                        "min": [int(ind.min())],
                        "max": [int(ind.max())],
                    }
                )

                gltf_prims.append(
                    {
                        "attributes": {
                            "POSITION": pos_acc,
                            "NORMAL": nrm_acc,
                            "TEXCOORD_0": uv_acc,
                        },
                        "indices": ind_acc,
                        "material": mat_idx,
                    }
                )
            gltf_meshes.append({"name": mesh_entry["name"], "primitives": gltf_prims})

        gltf_materials: List[dict] = []
        for mat in self.materials:
            m: dict = {
                "name": mat.name,
                "pbrMetallicRoughness": {
                    "baseColorFactor": [float(x) for x in mat.base_color],
                    "metallicFactor": float(mat.metallic),
                    "roughnessFactor": float(mat.roughness),
                },
            }
            if any(c > 0.0 for c in mat.emissive):
                m["emissiveFactor"] = [float(x) for x in mat.emissive]
            if mat.alpha_mode != "OPAQUE":
                m["alphaMode"] = mat.alpha_mode
            if mat.double_sided:
                m["doubleSided"] = True
            gltf_materials.append(m)

        # Pad BIN chunk to 4-byte boundary
        bin_pad = (-len(bin_chunks)) % 4
        if bin_pad:
            bin_chunks.extend(b"\x00" * bin_pad)

        gltf = {
            "asset": {
                "version": "2.0",
                "generator": "TERRAVIA Procedural GLB Exporter (Prince Kumar)",
                "copyright": "CC0 / MIT TERRAVIA Independent Architectural Visualization",
            },
            "scene": 0,
            "scenes": [{"name": self.name, "nodes": self.root_nodes}],
            "nodes": self.nodes,
            "meshes": gltf_meshes,
            "materials": gltf_materials,
            "buffers": [{"byteLength": len(bin_chunks)}],
            "bufferViews": buffer_views,
            "accessors": accessors,
        }

        json_bytes = json.dumps(gltf, separators=(",", ":")).encode("utf-8")
        json_pad = (-len(json_bytes)) % 4
        if json_pad:
            json_bytes += b" " * json_pad

        total_length = 12 + 8 + len(json_bytes) + 8 + len(bin_chunks)
        header = struct.pack("<III", 0x46546C67, 2, total_length)
        json_chunk = struct.pack("<II", len(json_bytes), 0x4E4F534A) + json_bytes
        bin_chunk = struct.pack("<II", len(bin_chunks), 0x004E4942) + bytes(bin_chunks)

        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_bytes(header + json_chunk + bin_chunk)
        return total_length


def make_box(
    cx: float, cy: float, cz: float, sx: float, sy: float, sz: float
) -> Tuple[np.ndarray, np.ndarray, np.ndarray]:
    hx, hy, hz = sx * 0.5, sy * 0.5, sz * 0.5
    # 24 vertices (4 per face) for crisp flat normals
    faces = [
        # +X
        ([(hx, -hy, -hz), (hx, hy, -hz), (hx, hy, hz), (hx, -hy, hz)], [(0, 0), (0, 1), (1, 1), (1, 0)]),
        # -X
        ([(-hx, -hy, hz), (-hx, hy, hz), (-hx, hy, -hz), (-hx, -hy, -hz)], [(0, 0), (0, 1), (1, 1), (1, 0)]),
        # +Y
        ([(-hx, hy, -hz), (-hx, hy, hz), (hx, hy, hz), (hx, hy, -hz)], [(0, 0), (0, 1), (1, 1), (1, 0)]),
        # -Y
        ([(-hx, -hy, hz), (-hx, -hy, -hz), (hx, -hy, -hz), (hx, -hy, hz)], [(0, 0), (0, 1), (1, 1), (1, 0)]),
        # +Z
        ([(-hx, -hy, hz), (hx, -hy, hz), (hx, hy, hz), (-hx, hy, hz)], [(0, 0), (1, 0), (1, 1), (0, 1)]),
        # -Z
        ([(hx, -hy, -hz), (-hx, -hy, -hz), (-hx, hy, -hz), (hx, hy, -hz)], [(0, 0), (1, 0), (1, 1), (0, 1)]),
    ]
    verts, uvs, tris = [], [], []
    for i, (fv, fuv) in enumerate(faces):
        base = i * 4
        for p in fv:
            verts.append((p[0] + cx, p[1] + cy, p[2] + cz))
        uvs.extend(fuv)
        tris.append((base, base + 1, base + 2))
        tris.append((base, base + 2, base + 3))
    return np.array(verts, dtype=np.float32), np.array(tris, dtype=np.uint32), np.array(uvs, dtype=np.float32)


def make_lathe(
    profile: List[Tuple[float, float]],
    segments: int = 24,
    axis: str = "y",
    offset: Tuple[float, float, float] = (0.0, 0.0, 0.0),
) -> Tuple[np.ndarray, np.ndarray, np.ndarray]:
    """Revolve a 2D (radius, axial_pos) profile around Y or X axis."""
    verts = []
    uvs = []
    rings = len(profile)
    for j, (r, h) in enumerate(profile):
        v_coord = j / max(1, rings - 1)
        for i in range(segments + 1):
            theta = (i / segments) * 2.0 * math.pi
            c, s = math.cos(theta), math.sin(theta)
            if axis == "y":
                verts.append((r * c + offset[0], h + offset[1], r * s + offset[2]))
            elif axis == "x":
                verts.append((h + offset[0], r * c + offset[1], r * s + offset[2]))
            else:
                verts.append((r * c + offset[0], r * s + offset[1], h + offset[2]))
            uvs.append((i / segments, v_coord))

    tris = []
    stride = segments + 1
    for j in range(rings - 1):
        for i in range(segments):
            a = j * stride + i
            b = a + stride
            c = a + 1
            d = b + 1
            tris.append((a, c, b))
            tris.append((c, d, b))

    return np.array(verts, dtype=np.float32), np.array(tris, dtype=np.uint32), np.array(uvs, dtype=np.float32)


def make_loft(
    sections: List[List[Tuple[float, float, float]]],
    closed_ring: bool = True,
    cap_ends: bool = True,
) -> Tuple[np.ndarray, np.ndarray, np.ndarray]:
    """Loft a watertight surface across ordered cross-section rings."""
    n_sec = len(sections)
    n_pts = len(sections[0])
    verts = []
    uvs = []
    for s_idx, ring in enumerate(sections):
        v_coord = s_idx / max(1, n_sec - 1)
        for p_idx, p in enumerate(ring):
            verts.append(p)
            uvs.append((p_idx / max(1, n_pts - 1), v_coord))

    tris = []
    for s_idx in range(n_sec - 1):
        row0 = s_idx * n_pts
        row1 = (s_idx + 1) * n_pts
        count = n_pts if closed_ring else n_pts - 1
        for i in range(count):
            ni = (i + 1) % n_pts
            a = row0 + i
            b = row0 + ni
            c = row1 + i
            d = row1 + ni
            tris.append((a, c, b))
            tris.append((b, c, d))

    if cap_ends and closed_ring:
        # Front cap (first section)
        c0 = tuple(np.mean(sections[0], axis=0).tolist())
        c0_idx = len(verts)
        verts.append(c0)
        uvs.append((0.5, 0.0))
        for i in range(n_pts):
            ni = (i + 1) % n_pts
            tris.append((c0_idx, i, ni))

        # Back cap (last section)
        c1 = tuple(np.mean(sections[-1], axis=0).tolist())
        c1_idx = len(verts)
        verts.append(c1)
        uvs.append((0.5, 1.0))
        last_row = (n_sec - 1) * n_pts
        for i in range(n_pts):
            ni = (i + 1) % n_pts
            tris.append((c1_idx, last_row + ni, last_row + i))

    return np.array(verts, dtype=np.float32), np.array(tris, dtype=np.uint32), np.array(uvs, dtype=np.float32)


def make_tube(
    points: List[Tuple[float, float, float]],
    radii: List[float],
    radial_segments: int = 8,
) -> Tuple[np.ndarray, np.ndarray, np.ndarray]:
    """Sweep a circular profile along a 3D polyline with variable radius."""
    pts = [np.array(p, dtype=np.float32) for p in points]
    sections: List[List[Tuple[float, float, float]]] = []
    for idx, p in enumerate(pts):
        if idx == 0:
            tangent = pts[1] - pts[0]
        elif idx == len(pts) - 1:
            tangent = pts[-1] - pts[-2]
        else:
            tangent = pts[idx + 1] - pts[idx - 1]
        t_len = float(np.linalg.norm(tangent))
        tangent = tangent / t_len if t_len > 1e-6 else np.array([0.0, 1.0, 0.0], dtype=np.float32)
        up = np.array([0.0, 0.0, 1.0], dtype=np.float32) if abs(tangent[1]) > 0.9 else np.array([0.0, 1.0, 0.0], dtype=np.float32)
        side = np.cross(up, tangent)
        side /= max(1e-6, float(np.linalg.norm(side)))
        binormal = np.cross(tangent, side)

        r = radii[idx]
        ring = []
        for s in range(radial_segments):
            ang = (s / radial_segments) * 2.0 * math.pi
            pt = p + r * (math.cos(ang) * side + math.sin(ang) * binormal)
            ring.append((float(pt[0]), float(pt[1]), float(pt[2])))
        sections.append(ring)

    return make_loft(sections, closed_ring=True, cap_ends=True)
