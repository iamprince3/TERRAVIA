"""Generate TERRAVIA's Blender-compatible .glb 3D asset library and PBR textures.

Run via: python scripts/generate_assets.py
Outputs:
  public/assets/models/*.glb
  public/assets/textures/*.png
"""

from __future__ import annotations

import json
import math
from pathlib import Path
from typing import List, Tuple

import numpy as np

from generate_textures import generate_all_textures
from glb_builder import GlbScene, MaterialSpec, MeshData, make_box, make_lathe, make_loft, make_tube


def build_wheel_mesh(
    radius: float,
    width: float,
    tire_mat: int,
    rim_mat: int,
    hub_mat: int,
) -> List[Tuple[MeshData, int]]:
    """Build a sculpted multi-spoke wheel + tire centered at (0,0,0), axis along X."""
    tire_m = MeshData()
    rim_m = MeshData()
    hub_m = MeshData()

    r_out = radius
    r_rim = radius * 0.66
    r_inner = radius * 0.62
    hw = width * 0.5
    shoulder = width * 0.42

    # Tire cross-section profile revolved around X axis
    tire_profile = [
        (r_inner, -hw * 0.85),
        (r_rim, -hw),
        (r_out * 0.96, -shoulder),
        (r_out, -shoulder * 0.65),
        (r_out, shoulder * 0.65),
        (r_out * 0.96, shoulder),
        (r_rim, hw),
        (r_inner, hw * 0.85),
        (r_inner, -hw * 0.85),
    ]
    v, t, uv = make_lathe(tire_profile, segments=28, axis="x")
    tire_m.add_triangle_mesh(v, t, uv, smooth=True)

    # Outer barrel + stepped inner lip
    rim_profile = [
        (r_inner * 0.35, -hw * 0.2),
        (r_inner, -hw * 0.72),
        (r_rim, -hw * 0.76),
        (r_rim, hw * 0.76),
        (r_inner, hw * 0.72),
        (r_inner * 0.35, hw * 0.2),
    ]
    v, t, uv = make_lathe(rim_profile, segments=28, axis="x")
    rim_m.add_triangle_mesh(v, t, uv, smooth=True)

    # 5 double-spokes spanning both faces subtly
    for k in range(5):
        ang = (k / 5.0) * 2.0 * math.pi
        cy = math.cos(ang) * (r_inner * 0.56)
        cz = math.sin(ang) * (r_inner * 0.56)
        # Build angled spoke prism along radial vector
        r0 = r_inner * 0.22
        r1 = r_inner * 0.96
        ca, sa = math.cos(ang), math.sin(ang)
        py, pz = -sa, ca
        sw = radius * 0.065
        sec0 = [
            (-hw * 0.52, r0 * ca - sw * py, r0 * sa - sw * pz),
            (-hw * 0.52, r0 * ca + sw * py, r0 * sa + sw * pz),
            (hw * 0.58, r0 * ca + sw * py, r0 * sa + sw * pz),
            (hw * 0.58, r0 * ca - sw * py, r0 * sa - sw * pz),
        ]
        sec1 = [
            (-hw * 0.44, r1 * ca - sw * 0.7 * py, r1 * sa - sw * 0.7 * pz),
            (-hw * 0.44, r1 * ca + sw * 0.7 * py, r1 * sa + sw * 0.7 * pz),
            (hw * 0.52, r1 * ca + sw * 0.7 * py, r1 * sa + sw * 0.7 * pz),
            (hw * 0.52, r1 * ca - sw * 0.7 * py, r1 * sa - sw * 0.7 * pz),
        ]
        sv, st, suv = make_loft([sec0, sec1], closed_ring=True, cap_ends=True)
        rim_m.add_triangle_mesh(sv, st, suv, smooth=False)

    # Brake rotor & center cap
    hub_prof = [
        (0.0, -hw * 0.35),
        (r_inner * 0.24, -hw * 0.35),
        (r_inner * 0.24, hw * 0.64),
        (0.0, hw * 0.64),
    ]
    hv, ht, huv = make_lathe(hub_prof, segments=18, axis="x")
    hub_m.add_triangle_mesh(hv, ht, huv, smooth=True)

    return [(tire_m, tire_mat), (rim_m, rim_mat), (hub_m, hub_mat)]


def build_estate_sedan(out_path: Path) -> dict:
    """Build a 4.72m luxury electric estate/touring SUV with articulated steerable wheels."""
    scene = GlbScene("estate_sedan")
    paint = scene.add_material(MaterialSpec("WarmChampagnePaint", (0.77, 0.73, 0.66, 1.0), metallic=0.68, roughness=0.22))
    cladding = scene.add_material(MaterialSpec("MatteBasaltTrim", (0.12, 0.12, 0.13, 1.0), metallic=0.15, roughness=0.72))
    glass = scene.add_material(MaterialSpec("TintedCabinGlass", (0.09, 0.13, 0.16, 0.86), metallic=0.25, roughness=0.06, alpha_mode="BLEND"))
    chrome = scene.add_material(MaterialSpec("SatinBronzeTrim", (0.72, 0.63, 0.49, 1.0), metallic=0.88, roughness=0.24))
    tire_mat = scene.add_material(MaterialSpec("TireRubber", (0.08, 0.08, 0.09, 1.0), metallic=0.0, roughness=0.85))
    rim_mat = scene.add_material(MaterialSpec("MachinedAlloy", (0.82, 0.83, 0.85, 1.0), metallic=0.92, roughness=0.18))
    hub_mat = scene.add_material(MaterialSpec("BrakeHub", (0.35, 0.36, 0.38, 1.0), metallic=0.82, roughness=0.35))
    headlight = scene.add_material(MaterialSpec("HeadlightLED", (1.0, 0.97, 0.90, 1.0), metallic=0.0, roughness=0.1, emissive=(1.0, 0.95, 0.84)))
    taillight = scene.add_material(MaterialSpec("TaillightLED", (0.85, 0.10, 0.08, 1.0), metallic=0.0, roughness=0.15, emissive=(0.95, 0.08, 0.05)))

    body_mesh = MeshData()
    trim_mesh = MeshData()
    glass_mesh = MeshData()
    chrome_mesh = MeshData()
    head_mesh = MeshData()
    tail_mesh = MeshData()

    # Lofted lower fuselage stations along Z (-2.36 rear to +2.36 front, +Z is forward)
    # Each station: (z, half_width_bottom, half_width_shoulder, y_bottom, y_waist, y_crown)
    stations = [
        (-2.34, 0.72, 0.76, 0.30, 0.88, 0.92),
        (-2.12, 0.88, 0.91, 0.25, 0.95, 1.00),
        (-1.60, 0.92, 0.94, 0.23, 0.97, 1.02),
        (-0.90, 0.93, 0.94, 0.22, 0.97, 1.01),
        (0.00, 0.93, 0.94, 0.22, 0.97, 1.01),
        (0.95, 0.92, 0.94, 0.22, 0.97, 1.01),
        (1.65, 0.90, 0.91, 0.23, 0.93, 0.97),
        (2.14, 0.82, 0.84, 0.24, 0.80, 0.84),
        (2.35, 0.66, 0.68, 0.27, 0.62, 0.66),
    ]
    lower_sections = []
    for z, w_b, w_s, y_b, y_w, y_c in stations:
        lower_sections.append([
            (-w_b, y_b, z),
            (-w_s, y_w * 0.72, z),
            (-w_s * 0.92, y_w, z),
            (-w_s * 0.55, y_c, z),
            (w_s * 0.55, y_c, z),
            (w_s * 0.92, y_w, z),
            (w_s, y_w * 0.72, z),
            (w_b, y_b, z),
        ])
    v, t, uv = make_loft(lower_sections, closed_ring=True, cap_ends=True)
    body_mesh.add_triangle_mesh(v, t, uv, smooth=True)

    # Sculpted greenhouse cabin (glazed upper shell + roof crown)
    cabin_stations = [
        (-1.88, 0.78, 0.66, 0.96, 1.33),
        (-1.25, 0.80, 0.67, 0.97, 1.44),
        (-0.35, 0.81, 0.68, 0.97, 1.46),
        (0.42, 0.80, 0.67, 0.96, 1.44),
        (1.12, 0.78, 0.65, 0.94, 1.08),
    ]
    cabin_sections = []
    for z, w_base, w_top, y_base, y_top in cabin_stations:
        cabin_sections.append([
            (-w_base, y_base, z),
            (-w_top, y_top - 0.03, z),
            (-w_top * 0.6, y_top, z),
            (w_top * 0.6, y_top, z),
            (w_top, y_top - 0.03, z),
            (w_base, y_base, z),
        ])
    gv, gt, guv = make_loft(cabin_sections, closed_ring=True, cap_ends=True)
    glass_mesh.add_triangle_mesh(gv, gt, guv, smooth=True)

    # Painted roof spine cap & pillars
    roof_stations = [
        (-1.45, 0.63, 1.38, 1.44),
        (-0.40, 0.65, 1.41, 1.47),
        (0.44, 0.64, 1.39, 1.45),
    ]
    roof_secs = []
    for z, w, y0, y1 in roof_stations:
        roof_secs.append([(-w, y0, z), (-w * 0.82, y1, z), (w * 0.82, y1, z), (w, y0, z)])
    rv, rt, ruv = make_loft(roof_secs, closed_ring=True, cap_ends=True)
    body_mesh.add_triangle_mesh(rv, rt, ruv, smooth=True)

    # Lower rocker cladding, front grille & rear diffuser
    for box_args in [
        (0.0, 0.21, 0.0, 1.72, 0.14, 4.45),
        (0.0, 0.54, 2.34, 1.24, 0.24, 0.08),
        (0.0, 0.34, -2.33, 1.36, 0.18, 0.10),
    ]:
        bv, bt, buv = make_box(*box_args)
        trim_mesh.add_triangle_mesh(bv, bt, buv, smooth=False)

    # Side mirrors
    for sx in (-0.98, 0.98):
        mv, mt, muv = make_box(sx, 0.99, 0.82, 0.16, 0.09, 0.18)
        body_mesh.add_triangle_mesh(mv, mt, muv, smooth=False)

    # Satin bronze grille surround & window beltline accents
    cv, ct, cuv = make_box(0.0, 0.66, 2.35, 1.28, 0.04, 0.06)
    chrome_mesh.add_triangle_mesh(cv, ct, cuv, smooth=False)
    for sx in (-0.82, 0.82):
        bv, bt, buv = make_box(sx, 0.96, -0.32, 0.03, 0.03, 2.70)
        chrome_mesh.add_triangle_mesh(bv, bt, buv, smooth=False)

    # Headlights & full-width taillight bar
    for sx in (-0.64, 0.64):
        hv, ht, huv = make_box(sx, 0.70, 2.33, 0.28, 0.08, 0.08)
        head_mesh.add_triangle_mesh(hv, ht, huv, smooth=False)
    tv, tt, tuv = make_box(0.0, 0.86, -2.33, 1.44, 0.06, 0.06)
    tail_mesh.add_triangle_mesh(tv, tt, tuv, smooth=False)

    chassis_node = scene.create_node(
        "Chassis",
        primitives=[
            (body_mesh, paint),
            (trim_mesh, cladding),
            (glass_mesh, glass),
            (chrome_mesh, chrome),
            (head_mesh, headlight),
            (tail_mesh, taillight),
        ],
    )

    wheel_radius = 0.34
    wheel_prims = build_wheel_mesh(wheel_radius, 0.24, tire_mat, rim_mat, hub_mat)

    # Articulated steering knuckles + spinning wheels (front Z = +1.44, rear Z = -1.42)
    steer_fl = scene.create_node("Steer_FL", translation=(-0.86, wheel_radius, 1.44), parent=chassis_node)
    scene.create_node("Wheel_FL", primitives=wheel_prims, parent=steer_fl)

    steer_fr = scene.create_node("Steer_FR", translation=(0.86, wheel_radius, 1.44), scale=(-1.0, 1.0, 1.0), parent=chassis_node)
    scene.create_node("Wheel_FR", primitives=wheel_prims, parent=steer_fr)

    scene.create_node("Wheel_RL", translation=(-0.86, wheel_radius, -1.42), primitives=wheel_prims, parent=chassis_node)
    scene.create_node("Wheel_RR", translation=(0.86, wheel_radius, -1.42), scale=(-1.0, 1.0, 1.0), primitives=wheel_prims, parent=chassis_node)

    byte_len = scene.export_glb(out_path)
    return {"file": out_path.name, "bytes": byte_len, "wheel_radius": wheel_radius, "wheelbase": 2.86}


def build_vineyard_shuttle(out_path: Path) -> dict:
    """Build a 2.95m open-air electric vineyard hospitality buggy."""
    scene = GlbScene("vineyard_shuttle")
    olive = scene.add_material(MaterialSpec("EstateOliveBody", (0.24, 0.31, 0.22, 1.0), metallic=0.35, roughness=0.36))
    tan = scene.add_material(MaterialSpec("SaddleTanSeats", (0.58, 0.40, 0.24, 1.0), metallic=0.0, roughness=0.68))
    metal = scene.add_material(MaterialSpec("BrushedBronzeFrame", (0.26, 0.23, 0.20, 1.0), metallic=0.78, roughness=0.35))
    canopy = scene.add_material(MaterialSpec("LinenCanopyTop", (0.88, 0.84, 0.75, 1.0), metallic=0.0, roughness=0.75))
    glass = scene.add_material(MaterialSpec("WindscreenGlass", (0.72, 0.84, 0.88, 0.42), metallic=0.1, roughness=0.05, alpha_mode="BLEND"))
    tire_mat = scene.add_material(MaterialSpec("ShuttleTire", (0.10, 0.10, 0.11, 1.0), metallic=0.0, roughness=0.88))
    rim_mat = scene.add_material(MaterialSpec("ShuttleRim", (0.74, 0.75, 0.76, 1.0), metallic=0.85, roughness=0.25))
    hub_mat = scene.add_material(MaterialSpec("ShuttleHub", (0.30, 0.30, 0.32, 1.0), metallic=0.75, roughness=0.4))
    headlight = scene.add_material(MaterialSpec("ShuttleHeadlight", (1.0, 0.96, 0.86, 1.0), emissive=(1.0, 0.93, 0.78)))
    taillight = scene.add_material(MaterialSpec("ShuttleTaillight", (0.85, 0.12, 0.08, 1.0), emissive=(0.9, 0.08, 0.05)))

    body = MeshData()
    seats = MeshData()
    frame = MeshData()
    top = MeshData()
    wind = MeshData()
    heads = MeshData()
    tails = MeshData()

    # Contoured front cowl + floor tub + rear deck
    cowl_secs = [
        [(-0.62, 0.25, -1.44), (-0.64, 0.64, -1.44), (0.64, 0.64, -1.44), (0.62, 0.25, -1.44)],
        [(-0.64, 0.24, -0.55), (-0.65, 0.48, -0.55), (0.65, 0.48, -0.55), (0.64, 0.24, -0.55)],
        [(-0.64, 0.24, 0.72), (-0.64, 0.44, 0.72), (0.64, 0.44, 0.72), (0.64, 0.24, 0.72)],
        [(-0.60, 0.26, 1.25), (-0.58, 0.82, 1.20), (0.58, 0.82, 1.20), (0.60, 0.26, 1.25)],
        [(-0.52, 0.32, 1.48), (-0.50, 0.66, 1.46), (0.50, 0.66, 1.46), (0.52, 0.32, 1.48)],
    ]
    v, t, uv = make_loft(cowl_secs, closed_ring=True, cap_ends=True)
    body.add_triangle_mesh(v, t, uv, smooth=True)

    # 2 contoured tan leather bench seats + backrests
    for sz in (0.18, -0.68):
        sv, st, suv = make_box(0.0, 0.60, sz, 1.16, 0.12, 0.48)
        seats.add_triangle_mesh(sv, st, suv, smooth=False)
        bv, bt, buv = make_box(0.0, 0.90, sz - 0.20, 1.14, 0.44, 0.11)
        seats.add_triangle_mesh(bv, bt, buv, smooth=False)

    # Canopy pillars + steering column
    for px, pz in [(-0.56, 0.96), (0.56, 0.96), (-0.58, -1.16), (0.58, -1.16)]:
        pv, pt, puv = make_tube([(px, 0.68, pz), (px * 0.96, 1.80, pz - 0.06 if pz > 0 else pz)], [0.028, 0.026], 8)
        frame.add_triangle_mesh(pv, pt, puv, smooth=True)
    scv, sct, scuv = make_tube([(-0.28, 0.48, 0.94), (-0.28, 0.92, 0.70)], [0.024, 0.02], 8)
    frame.add_triangle_mesh(scv, sct, scuv, smooth=True)

    # Curved linen sun canopy roof
    roof_secs = [
        [(-0.62, 1.79, -1.30), (-0.42, 1.85, -1.30), (0.42, 1.85, -1.30), (0.62, 1.79, -1.30)],
        [(-0.62, 1.80, 0.00), (-0.42, 1.87, 0.00), (0.42, 1.87, 0.00), (0.62, 1.80, 0.00)],
        [(-0.60, 1.79, 1.02), (-0.40, 1.85, 1.02), (0.40, 1.85, 1.02), (0.60, 1.79, 1.02)],
    ]
    rv, rt, ruv = make_loft(roof_secs, closed_ring=True, cap_ends=True)
    top.add_triangle_mesh(rv, rt, ruv, smooth=True)

    # Windscreen panel
    wv, wt, wuv = make_box(0.0, 1.24, 0.96, 1.08, 0.78, 0.02)
    wind.add_triangle_mesh(wv, wt, wuv, smooth=False)

    # Lights
    for sx in (-0.44, 0.44):
        hv, ht, huv = make_box(sx, 0.56, 1.47, 0.14, 0.07, 0.04)
        heads.add_triangle_mesh(hv, ht, huv, smooth=False)
        tv, tt, tuv = make_box(sx, 0.58, -1.44, 0.14, 0.06, 0.04)
        tails.add_triangle_mesh(tv, tt, tuv, smooth=False)

    chassis = scene.create_node(
        "ShuttleBody",
        primitives=[
            (body, olive),
            (seats, tan),
            (frame, metal),
            (top, canopy),
            (wind, glass),
            (heads, headlight),
            (tails, taillight),
        ],
    )

    wr = 0.25
    wheel_prims = build_wheel_mesh(wr, 0.18, tire_mat, rim_mat, hub_mat)
    sfl = scene.create_node("Steer_FL", translation=(-0.60, wr, 0.96), parent=chassis)
    scene.create_node("Wheel_FL", primitives=wheel_prims, parent=sfl)
    sfr = scene.create_node("Steer_FR", translation=(0.60, wr, 0.96), scale=(-1.0, 1.0, 1.0), parent=chassis)
    scene.create_node("Wheel_FR", primitives=wheel_prims, parent=sfr)
    scene.create_node("Wheel_RL", translation=(-0.60, wr, -0.96), primitives=wheel_prims, parent=chassis)
    scene.create_node("Wheel_RR", translation=(0.60, wr, -0.96), scale=(-1.0, 1.0, 1.0), primitives=wheel_prims, parent=chassis)

    byte_len = scene.export_glb(out_path)
    return {"file": out_path.name, "bytes": byte_len, "wheel_radius": wr, "wheelbase": 1.92}


def build_oak_barrique(out_path: Path) -> dict:
    """Build a 0.95m tall French-oak wine barrel (barrique) with steel hoops."""
    scene = GlbScene("oak_barrique")
    oak = scene.add_material(MaterialSpec("FrenchOakStaves", (0.48, 0.31, 0.18, 1.0), metallic=0.0, roughness=0.68))
    hoop = scene.add_material(MaterialSpec("GalvanizedHoop", (0.28, 0.29, 0.30, 1.0), metallic=0.86, roughness=0.34))
    bung = scene.add_material(MaterialSpec("BrassBung", (0.72, 0.56, 0.28, 1.0), metallic=0.85, roughness=0.25))

    oak_m = MeshData()
    hoop_m = MeshData()
    bung_m = MeshData()

    # Barrel profile along Y: 0.0 to 0.95m, recessed chime heads
    prof = [
        (0.00, 0.04),
        (0.26, 0.04),
        (0.28, 0.00),
        (0.31, 0.14),
        (0.34, 0.32),
        (0.35, 0.475),
        (0.34, 0.63),
        (0.31, 0.81),
        (0.28, 0.95),
        (0.26, 0.91),
        (0.00, 0.91),
    ]
    v, t, uv = make_lathe(prof, segments=28, axis="y")
    oak_m.add_triangle_mesh(v, t, uv, smooth=True)

    # 6 steel hoops
    for hy, hr in [(0.06, 0.298), (0.20, 0.328), (0.34, 0.348), (0.61, 0.348), (0.75, 0.328), (0.89, 0.298)]:
        hp = [(hr, hy - 0.022), (hr + 0.008, hy - 0.020), (hr + 0.008, hy + 0.020), (hr, hy + 0.022)]
        hv, ht, huv = make_lathe(hp, segments=28, axis="y")
        hoop_m.add_triangle_mesh(hv, ht, huv, smooth=True)

    bv, bt, buv = make_box(0.355, 0.475, 0.0, 0.03, 0.05, 0.05)
    bung_m.add_triangle_mesh(bv, bt, buv, smooth=False)

    scene.create_node("OakBarrique", primitives=[(oak_m, oak), (hoop_m, hoop), (bung_m, bung)])
    byte_len = scene.export_glb(out_path)
    return {"file": out_path.name, "bytes": byte_len}


def build_terrace_bistro_set(out_path: Path) -> dict:
    """Build a sculpted travertine & teak bistro table with 2 chairs and wine glasses."""
    scene = GlbScene("terrace_bistro_set")
    stone = scene.add_material(MaterialSpec("TravertineTop", (0.83, 0.78, 0.70, 1.0), metallic=0.0, roughness=0.45))
    bronze = scene.add_material(MaterialSpec("CastBronze", (0.19, 0.17, 0.15, 1.0), metallic=0.78, roughness=0.38))
    teak = scene.add_material(MaterialSpec("SeasonedTeak", (0.48, 0.32, 0.19, 1.0), metallic=0.0, roughness=0.62))
    linen = scene.add_material(MaterialSpec("WovenCushion", (0.82, 0.79, 0.72, 1.0), metallic=0.0, roughness=0.88))
    glass = scene.add_material(MaterialSpec("WineCrystal", (0.88, 0.94, 0.96, 0.48), metallic=0.1, roughness=0.05, alpha_mode="BLEND"))
    wine = scene.add_material(MaterialSpec("ShirazWine", (0.32, 0.04, 0.09, 0.92), metallic=0.0, roughness=0.08, alpha_mode="BLEND"))

    stone_m, bronze_m, teak_m, linen_m, glass_m, wine_m = (
        MeshData(), MeshData(), MeshData(), MeshData(), MeshData(), MeshData()
    )

    # Pedestal & travertine top (0.74m table height, 0.84m diameter)
    ped_prof = [(0.0, 0.0), (0.28, 0.0), (0.26, 0.03), (0.06, 0.08), (0.045, 0.68), (0.18, 0.70), (0.0, 0.70)]
    v, t, uv = make_lathe(ped_prof, segments=22, axis="y")
    bronze_m.add_triangle_mesh(v, t, uv, smooth=True)

    top_prof = [(0.0, 0.70), (0.42, 0.70), (0.425, 0.72), (0.42, 0.74), (0.0, 0.74)]
    v, t, uv = make_lathe(top_prof, segments=28, axis="y")
    stone_m.add_triangle_mesh(v, t, uv, smooth=True)

    # Bottle & 2 crystal wine glasses on tabletop
    bot_prof = [(0.0, 0.74), (0.04, 0.74), (0.04, 0.91), (0.016, 0.97), (0.015, 1.04), (0.0, 1.04)]
    bv, bt, buv = make_lathe(bot_prof, segments=16, axis="y", offset=(0.04, 0.0, 0.05))
    wine_m.add_triangle_mesh(bv, bt, buv, smooth=True)

    for gx, gz in [(-0.14, -0.06), (0.14, 0.08)]:
        gp = [(0.0, 0.74), (0.034, 0.74), (0.006, 0.75), (0.006, 0.84), (0.038, 0.89), (0.034, 0.96), (0.028, 0.96), (0.0, 0.86)]
        gv, gt, guv = make_lathe(gp, segments=14, axis="y", offset=(gx, 0.0, gz))
        glass_m.add_triangle_mesh(gv, gt, guv, smooth=True)

    # 2 sculpted chairs facing table along X (-0.64 and +0.64)
    for side in (-1.0, 1.0):
        cx = side * 0.64
        # 4 tapered legs
        for lx, lz in [(-0.18, -0.18), (-0.18, 0.18), (0.18, -0.18), (0.18, 0.18)]:
            lv, lt, luv = make_tube([(cx + lx, 0.0, lz), (cx + lx * 0.92, 0.44, lz * 0.92)], [0.018, 0.022], 8)
            teak_m.add_triangle_mesh(lv, lt, luv, smooth=True)
        # Seat frame & cushion
        sv, st, suv = make_box(cx, 0.44, 0.0, 0.44, 0.05, 0.44)
        teak_m.add_triangle_mesh(sv, st, suv, smooth=False)
        cv, ct, cuv = make_box(cx, 0.48, 0.0, 0.40, 0.05, 0.40)
        linen_m.add_triangle_mesh(cv, ct, cuv, smooth=False)
        # Backrest uprights & curved horizontal slats
        bx = cx + side * 0.20
        for bz in (-0.18, 0.18):
            uv_p, ut_p, uuv_p = make_tube([(bx, 0.44, bz), (bx + side * 0.05, 0.86, bz)], [0.02, 0.018], 8)
            teak_m.add_triangle_mesh(uv_p, ut_p, uuv_p, smooth=True)
        for ry in (0.63, 0.78):
            rv, rt, ruv = make_box(bx + side * 0.03, ry, 0.0, 0.03, 0.09, 0.40)
            teak_m.add_triangle_mesh(rv, rt, ruv, smooth=False)

    scene.create_node(
        "TerraceBistroSet",
        primitives=[
            (stone_m, stone),
            (bronze_m, bronze),
            (teak_m, teak),
            (linen_m, linen),
            (glass_m, glass),
            (wine_m, wine),
        ],
    )
    byte_len = scene.export_glb(out_path)
    return {"file": out_path.name, "bytes": byte_len}


def build_heritage_fountain(out_path: Path) -> dict:
    """Build a 3.2m carved Nashik limestone tiered courtyard fountain."""
    scene = GlbScene("heritage_fountain")
    stone = scene.add_material(MaterialSpec("LimestoneCarved", (0.76, 0.71, 0.63, 1.0), metallic=0.0, roughness=0.72))
    bronze = scene.add_material(MaterialSpec("AgedBronzeSpout", (0.28, 0.25, 0.20, 1.0), metallic=0.82, roughness=0.38))
    water = scene.add_material(MaterialSpec("BasinWater", (0.14, 0.36, 0.39, 0.82), metallic=0.1, roughness=0.06, alpha_mode="BLEND"))

    stone_m, bronze_m, water_m = MeshData(), MeshData(), MeshData()

    # Outer coping rim + inner basin
    basin_prof = [
        (0.0, 0.0), (1.62, 0.0), (1.62, 0.48), (1.56, 0.52), (1.42, 0.52),
        (1.38, 0.48), (1.38, 0.14), (0.48, 0.14), (0.42, 0.42),
        (0.24, 0.62), (0.28, 1.05), (0.82, 1.15), (0.86, 1.24), (0.78, 1.26),
        (0.22, 1.18), (0.18, 1.56), (0.0, 1.62),
    ]
    v, t, uv = make_lathe(basin_prof, segments=24, axis="y")
    stone_m.add_triangle_mesh(v, t, uv, smooth=True)

    # Water disc inside lower basin & upper bowl
    w_prof = [(0.0, 0.38), (1.37, 0.38), (1.37, 0.36), (0.0, 0.36)]
    wv, wt, wuv = make_lathe(w_prof, segments=24, axis="y")
    water_m.add_triangle_mesh(wv, wt, wuv, smooth=True)

    sp_prof = [(0.0, 1.58), (0.09, 1.58), (0.04, 1.85), (0.08, 1.92), (0.0, 2.02)]
    sv, st, suv = make_lathe(sp_prof, segments=16, axis="y")
    bronze_m.add_triangle_mesh(sv, st, suv, smooth=True)

    scene.create_node("HeritageFountain", primitives=[(stone_m, stone), (water_m, water), (bronze_m, bronze)])
    byte_len = scene.export_glb(out_path)
    return {"file": out_path.name, "bytes": byte_len}


def build_architectural_bollard(out_path: Path) -> dict:
    """Build a 0.85m patinated bronze louvered pathway bollard luminaire."""
    scene = GlbScene("architectural_bollard")
    bronze = scene.add_material(MaterialSpec("PatinatedBronze", (0.16, 0.14, 0.12, 1.0), metallic=0.82, roughness=0.40))
    glow = scene.add_material(MaterialSpec("WarmBollardDiffuser", (1.0, 0.82, 0.56, 1.0), metallic=0.0, roughness=0.25, emissive=(0.95, 0.68, 0.34)))

    body_m, glow_m = MeshData(), MeshData()
    post_prof = [(0.0, 0.0), (0.11, 0.0), (0.09, 0.04), (0.085, 0.58), (0.06, 0.58), (0.06, 0.78), (0.095, 0.78), (0.095, 0.85), (0.0, 0.85)]
    v, t, uv = make_lathe(post_prof, segments=16, axis="y")
    body_m.add_triangle_mesh(v, t, uv, smooth=True)

    # Louver rings
    for ly in (0.64, 0.71):
        lv, lt, luv = make_lathe([(0.065, ly), (0.092, ly - 0.01), (0.092, ly + 0.015), (0.065, ly + 0.015)], segments=16, axis="y")
        body_m.add_triangle_mesh(lv, lt, luv, smooth=True)

    gv, gt, guv = make_lathe([(0.062, 0.59), (0.072, 0.59), (0.072, 0.77), (0.062, 0.77)], segments=16, axis="y")
    glow_m.add_triangle_mesh(gv, gt, guv, smooth=True)

    scene.create_node("ArchitecturalBollard", primitives=[(body_m, bronze), (glow_m, glow)])
    byte_len = scene.export_glb(out_path)
    return {"file": out_path.name, "bytes": byte_len}


def build_solar_pv_module(out_path: Path) -> dict:
    """Build a 2.10m x 1.05m monocrystalline PERC solar module with anodized frame."""
    scene = GlbScene("solar_pv_module")
    frame = scene.add_material(MaterialSpec("AnodizedAlumFrame", (0.18, 0.20, 0.22, 1.0), metallic=0.86, roughness=0.32))
    wafer = scene.add_material(MaterialSpec("MonoSiliconPV", (0.07, 0.12, 0.24, 1.0), metallic=0.45, roughness=0.14))

    frame_m, wafer_m = MeshData(), MeshData()
    # Frame rails around 2.10 x 1.05 panel
    for args in [
        (0.0, 0.02, -0.525, 2.10, 0.04, 0.03),
        (0.0, 0.02, 0.525, 2.10, 0.04, 0.03),
        (-1.035, 0.02, 0.0, 0.03, 0.04, 1.02),
        (1.035, 0.02, 0.0, 0.03, 0.04, 1.02),
    ]:
        bv, bt, buv = make_box(*args)
        frame_m.add_triangle_mesh(bv, bt, buv, smooth=False)

    wv, wt, wuv = make_box(0.0, 0.022, 0.0, 2.04, 0.015, 1.00)
    wafer_m.add_triangle_mesh(wv, wt, wuv, smooth=False)

    scene.create_node("SolarPVModule", primitives=[(frame_m, frame), (wafer_m, wafer)])
    byte_len = scene.export_glb(out_path)
    return {"file": out_path.name, "bytes": byte_len}


def build_vineyard_trellis_bay(out_path: Path) -> dict:
    """Build a 2.0m vineyard trellis post + gnarled woody grapevine trunk & cordons."""
    scene = GlbScene("vineyard_trellis_bay")
    post_mat = scene.add_material(MaterialSpec("GalvanizedPost", (0.34, 0.35, 0.33, 1.0), metallic=0.68, roughness=0.52))
    bark_mat = scene.add_material(MaterialSpec("GnarledVineBark", (0.24, 0.17, 0.12, 1.0), metallic=0.0, roughness=0.92))
    grape_mat = scene.add_material(MaterialSpec("ShirazCluster", (0.14, 0.05, 0.17, 1.0), metallic=0.0, roughness=0.42))

    post_m, bark_m, grape_m = MeshData(), MeshData(), MeshData()

    # Main vertical post + Y-arms
    v, t, uv = make_tube([(0.0, 0.0, -1.0), (0.0, 1.62, -1.0)], [0.035, 0.032], 8)
    post_m.add_triangle_mesh(v, t, uv, smooth=True)
    for sx in (-0.22, 0.22):
        av, at, auv = make_tube([(0.0, 1.25, -1.0), (sx, 1.65, -1.0)], [0.02, 0.016], 6)
        post_m.add_triangle_mesh(av, at, auv, smooth=True)

    # 3 tension wire lines along Z (-1.0 to +1.0)
    for wy, wx in [(0.92, 0.0), (1.34, -0.14), (1.34, 0.14)]:
        wv, wt, wuv = make_tube([(wx, wy, -1.0), (wx, wy, 1.0)], [0.006, 0.006], 5)
        post_m.add_triangle_mesh(wv, wt, wuv, smooth=True)

    # Gnarled twisted grapevine trunk + bilateral cordons
    trunk_pts = [(0.0, 0.0, 0.0), (0.03, 0.28, 0.02), (-0.02, 0.56, -0.02), (0.01, 0.90, 0.0)]
    tv, tt, tuv = make_tube(trunk_pts, [0.055, 0.044, 0.038, 0.032], 8)
    bark_m.add_triangle_mesh(tv, tt, tuv, smooth=True)

    for dz in (-1.0, 1.0):
        cv, ct, cuv = make_tube(
            [(0.01, 0.90, 0.0), (0.02, 0.93, dz * 0.45), (-0.01, 0.91, dz * 0.94)],
            [0.026, 0.020, 0.014],
            6,
        )
        bark_m.add_triangle_mesh(cv, ct, cuv, smooth=True)

    # Realistic compact Shiraz berry clusters tucked beneath cordons
    for gz, gx in [(-0.48, 0.06), (0.14, -0.06), (0.60, 0.05)]:
        for dy, dr in [(0.0, 0.022), (-0.032, 0.026), (-0.064, 0.018)]:
            gv, gt, guv = make_lathe(
                [(0.0, 0.84 + dy - dr), (dr, 0.84 + dy), (0.0, 0.84 + dy + dr)],
                segments=7,
                axis="y",
                offset=(gx, 0.0, gz),
            )
            grape_m.add_triangle_mesh(gv, gt, guv, smooth=True)

    scene.create_node("VineyardTrellisBay", primitives=[(post_m, post_mat), (bark_m, bark_mat), (grape_m, grape_mat)])
    byte_len = scene.export_glb(out_path)
    return {"file": out_path.name, "bytes": byte_len}


def main() -> None:
    import sys
    root = Path(__file__).resolve().parent.parent
    models_dir = root / "public" / "assets" / "models"
    textures_dir = root / "public" / "assets" / "textures"

    if "--models-only" not in sys.argv:
        generate_all_textures(textures_dir)

    manifest = [
        build_estate_sedan(models_dir / "estate_sedan.glb"),
        build_vineyard_shuttle(models_dir / "vineyard_shuttle.glb"),
        build_oak_barrique(models_dir / "oak_barrique.glb"),
        build_terrace_bistro_set(models_dir / "terrace_bistro_set.glb"),
        build_heritage_fountain(models_dir / "heritage_fountain.glb"),
        build_architectural_bollard(models_dir / "architectural_bollard.glb"),
        build_solar_pv_module(models_dir / "solar_pv_module.glb"),
        build_vineyard_trellis_bay(models_dir / "vineyard_trellis_bay.glb"),
    ]
    manifest_path = root / "public" / "assets" / "manifest.json"
    manifest_path.write_text(json.dumps({"models": manifest}, indent=2), encoding="utf-8")
    print("Generated GLB assets:", json.dumps(manifest, indent=2))


if __name__ == "__main__":
    main()
