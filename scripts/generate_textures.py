"""Generate seamless high-resolution PBR texture maps for TERRAVIA.

All textures are procedurally synthesized using numpy/scipy/PIL with zero
external copyright dependencies (CC0 / MIT TERRAVIA original textures).
"""

from __future__ import annotations

import math
from pathlib import Path
from typing import Tuple

import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter


def tileable_noise(size: int, octaves: Tuple[int, ...] = (4, 8, 16, 32, 64), seed: int = 42) -> np.ndarray:
    """Create seamless periodic multi-octave value noise via FFT / smooth grid."""
    rng = np.random.default_rng(seed)
    acc = np.zeros((size, size), dtype=np.float32)
    weight_sum = 0.0
    for idx, freq in enumerate(octaves):
        grid = rng.random((freq, freq), dtype=np.float32)
        # Tile up using periodic bicubic/bilinear interpolation
        ys = np.linspace(0, freq, size, endpoint=False)
        xs = np.linspace(0, freq, size, endpoint=False)
        yi = np.floor(ys).astype(int)
        xi = np.floor(xs).astype(int)
        yf = (ys - yi)[:, None]
        xf = (xs - xi)[None, :]
        # Smoothstep
        yf = yf * yf * (3.0 - 2.0 * yf)
        xf = xf * xf * (3.0 - 2.0 * xf)
        y0 = yi % freq
        y1 = (yi + 1) % freq
        x0 = xi % freq
        x1 = (xi + 1) % freq

        c00 = grid[np.ix_(y0, x0)]
        c10 = grid[np.ix_(y0, x1)]
        c01 = grid[np.ix_(y1, x0)]
        c11 = grid[np.ix_(y1, x1)]
        interp = (c00 * (1 - xf) + c10 * xf) * (1 - yf) + (c01 * (1 - xf) + c11 * xf) * yf

        weight = 0.5 ** idx
        acc += interp * weight
        weight_sum += weight
    return acc / weight_sum


def height_to_normal(height: np.ndarray, strength: float = 4.0) -> np.ndarray:
    """Convert periodic heightmap [0,1] into tangent-space RGB normal map."""
    dx = (np.roll(height, -1, axis=1) - np.roll(height, 1, axis=1)) * 0.5 * strength
    dy = (np.roll(height, -1, axis=0) - np.roll(height, 1, axis=0)) * 0.5 * strength
    nx = -dx
    ny = -dy
    nz = np.ones_like(height)
    length = np.sqrt(nx * nx + ny * ny + nz * nz)
    rgb = np.stack([(nx / length) * 0.5 + 0.5, (ny / length) * 0.5 + 0.5, (nz / length) * 0.5 + 0.5], axis=-1)
    return np.clip(rgb * 255.0, 0, 255).astype(np.uint8)


def save_rgb(arr: np.ndarray, path: Path) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8), mode="RGB").save(path, optimize=True)


def save_rgba(arr: np.ndarray, path: Path) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8), mode="RGBA").save(path, optimize=True)


def save_gray(arr: np.ndarray, path: Path) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    Image.fromarray(np.clip(arr * 255.0, 0, 255).astype(np.uint8), mode="L").save(path, optimize=True)


def gen_stone_wall(out_dir: Path, size: int = 1024) -> None:
    """Nashik volcanic basalt & warm ochre-grey ashlar stone wall PBR set."""
    n1 = tileable_noise(size, (4, 8, 16, 32, 64), seed=101)
    n2 = tileable_noise(size, (16, 32, 64, 128), seed=102)
    rows = 8
    cols = 4
    y = np.linspace(0, rows, size, endpoint=False)[:, None]
    x = np.linspace(0, cols, size, endpoint=False)[None, :]
    row_idx = np.floor(y).astype(int)
    x_shifted = (x + (row_idx % 2) * 0.5) % cols
    col_idx = np.floor(x_shifted).astype(int)

    fy = y - row_idx
    fx = x_shifted - col_idx
    # Perturb mortar joints organically
    fy_warp = fy + (n1 - 0.5) * 0.08
    fx_warp = fx + (n1 - 0.5) * 0.04
    mortar_y = np.minimum(fy_warp, 1.0 - fy_warp)
    mortar_x = np.minimum(fx_warp, 1.0 - fx_warp)
    joint = np.clip(np.minimum(mortar_y * 1.4, mortar_x) / 0.055, 0.0, 1.0)

    rng = np.random.default_rng(203)
    block_tone = rng.uniform(0.76, 1.12, size=(rows, cols))
    tone_map = block_tone[row_idx % rows, col_idx % cols]

    # Basalt charcoal-taupe + subtle warm laterite tint
    base_r = (0.37 * tone_map + (n2 - 0.5) * 0.14) * joint + 0.52 * (1.0 - joint)
    base_g = (0.34 * tone_map + (n2 - 0.5) * 0.12) * joint + 0.49 * (1.0 - joint)
    base_b = (0.31 * tone_map + (n2 - 0.5) * 0.10) * joint + 0.44 * (1.0 - joint)

    albedo = np.stack([base_r, base_g, base_b], axis=-1) * 255.0
    height = joint * (0.45 + 0.4 * n2 + 0.15 * n1)
    height = gaussian_filter(height, sigma=0.9, mode="wrap")
    rough = np.clip(0.86 - 0.14 * joint + 0.12 * n2, 0.45, 0.98)

    save_rgb(albedo, out_dir / "stone_wall_albedo.png")
    save_rgb(height_to_normal(height, 5.5), out_dir / "stone_wall_normal.png")
    save_gray(rough, out_dir / "stone_wall_roughness.png")


def gen_cobble(out_dir: Path, size: int = 1024) -> None:
    """European/Tuscan courtyard cobblestone paving PBR set."""
    n1 = tileable_noise(size, (8, 16, 32, 64), seed=211)
    n2 = tileable_noise(size, (16, 32, 64, 128), seed=212)
    rows, cols = 12, 8
    y = np.linspace(0, rows, size, endpoint=False)[:, None]
    x = np.linspace(0, cols, size, endpoint=False)[None, :]
    row_idx = np.floor(y).astype(int)
    x_shift = (x + (row_idx % 2) * 0.5) % cols
    col_idx = np.floor(x_shift).astype(int)
    dy = (y - row_idx) - 0.5
    dx = (x_shift - col_idx) - 0.5

    # Rounded cobble pillow profile
    dist = np.maximum(np.abs(dx) * 1.06, np.abs(dy) * 1.12) + (n1 - 0.5) * 0.08
    stone_mask = np.clip((0.46 - dist) / 0.08, 0.0, 1.0)
    crown = np.sqrt(np.clip(1.0 - (dist / 0.48) ** 2, 0.0, 1.0)) * stone_mask

    rng = np.random.default_rng(215)
    tones = rng.uniform(0.78, 1.18, size=(rows, cols))
    warmth = rng.uniform(-0.04, 0.06, size=(rows, cols))
    t_map = tones[row_idx % rows, col_idx % cols]
    w_map = warmth[row_idx % rows, col_idx % cols]

    r = (0.43 * t_map + w_map + 0.08 * (n2 - 0.5)) * stone_mask + 0.31 * (1.0 - stone_mask)
    g = (0.40 * t_map + 0.07 * (n2 - 0.5)) * stone_mask + 0.29 * (1.0 - stone_mask)
    b = (0.37 * t_map - w_map * 0.5 + 0.06 * (n2 - 0.5)) * stone_mask + 0.26 * (1.0 - stone_mask)

    albedo = np.stack([r, g, b], axis=-1) * 255.0
    height = gaussian_filter(crown * 0.75 + n2 * 0.25 * stone_mask, sigma=1.1, mode="wrap")
    rough = np.clip(0.78 - 0.18 * crown + 0.14 * n2, 0.38, 0.96)

    save_rgb(albedo, out_dir / "cobble_albedo.png")
    save_rgb(height_to_normal(height, 6.0), out_dir / "cobble_normal.png")
    save_gray(rough, out_dir / "cobble_roughness.png")


def gen_plaster(out_dir: Path, size: int = 1024) -> None:
    """Warm Tuscan-Nashik sandstone/ochre rough-cast architectural lime plaster."""
    n1 = tileable_noise(size, (4, 8, 16, 32), seed=301)
    n2 = tileable_noise(size, (32, 64, 128), seed=302)
    # Warm sun-baked travertine-ochre lime plaster
    r = 0.82 + 0.07 * (n1 - 0.5) + 0.04 * (n2 - 0.5)
    g = 0.73 + 0.06 * (n1 - 0.5) + 0.03 * (n2 - 0.5)
    b = 0.60 + 0.05 * (n1 - 0.5) + 0.02 * (n2 - 0.5)
    albedo = np.stack([r, g, b], axis=-1) * 255.0
    height = gaussian_filter(n1 * 0.4 + n2 * 0.6, sigma=0.8, mode="wrap")
    rough = np.clip(0.84 + 0.10 * (n2 - 0.5), 0.70, 0.96)

    save_rgb(albedo, out_dir / "plaster_albedo.png")
    save_rgb(height_to_normal(height, 2.2), out_dir / "plaster_normal.png")
    save_gray(rough, out_dir / "plaster_roughness.png")


def gen_terracotta(out_dir: Path, size: int = 1024) -> None:
    """Curved Spanish/Tuscan terracotta barrel roof tiles."""
    n1 = tileable_noise(size, (8, 16, 32, 64), seed=401)
    n2 = tileable_noise(size, (16, 32, 64, 128), seed=402)
    cols = 10
    rows = 6
    x = np.linspace(0, cols, size, endpoint=False)[None, :]
    y = np.linspace(0, rows, size, endpoint=False)[:, None]
    col_i = np.floor(x).astype(int)
    row_i = np.floor(y).astype(int)
    fx = x - col_i
    fy = y - row_i

    # Half-cylinder barrel wave + stepped row overlap lip
    barrel = np.sin(fx * math.pi)
    overlap_ao = np.clip((1.0 - fy) / 0.14, 0.35, 1.0)
    rng = np.random.default_rng(409)
    kiln_var = rng.uniform(0.85, 1.12, size=(rows, cols))
    k_map = kiln_var[row_i % rows, col_i % cols]

    r = (0.68 * k_map + 0.08 * (n1 - 0.5)) * (0.72 + 0.28 * barrel) * overlap_ao
    g = (0.33 * k_map + 0.05 * (n1 - 0.5)) * (0.72 + 0.28 * barrel) * overlap_ao
    b = (0.21 * k_map + 0.03 * (n2 - 0.5)) * (0.72 + 0.28 * barrel) * overlap_ao

    albedo = np.stack([r, g, b], axis=-1) * 255.0
    height = barrel * 0.72 + (1.0 - fy) * 0.20 + n2 * 0.08
    rough = np.clip(0.76 + 0.12 * (n2 - 0.5) - 0.08 * barrel, 0.55, 0.94)

    save_rgb(albedo, out_dir / "terracotta_albedo.png")
    save_rgb(height_to_normal(height, 5.0), out_dir / "terracotta_normal.png")
    save_gray(rough, out_dir / "terracotta_roughness.png")


def gen_teak_wood(out_dir: Path, size: int = 1024) -> None:
    """Seasoned architectural teak decking & pergola timber PBR set."""
    n1 = tileable_noise(size, (4, 8, 16, 32), seed=501)
    grain_noise = tileable_noise(size, (16, 64, 128), seed=502)
    planks = 8
    y = np.linspace(0, planks, size, endpoint=False)[:, None]
    x = np.linspace(0, 1, size, endpoint=False)[None, :]
    p_idx = np.floor(y).astype(int)
    fy = y - p_idx
    seam = np.clip(np.minimum(fy, 1.0 - fy) / 0.035, 0.0, 1.0)

    # Wood grain elongated along X
    grain = 0.5 + 0.5 * np.sin((y * 14.0 + n1 * 5.0 + grain_noise * 1.8) * math.pi)
    rng = np.random.default_rng(505)
    plank_tone = rng.uniform(0.84, 1.14, size=(planks,))
    pt = plank_tone[p_idx % planks]

    r = (0.49 * pt * (0.85 + 0.18 * grain)) * seam + 0.14 * (1.0 - seam)
    g = (0.34 * pt * (0.85 + 0.18 * grain)) * seam + 0.10 * (1.0 - seam)
    b = (0.21 * pt * (0.85 + 0.16 * grain)) * seam + 0.07 * (1.0 - seam)

    albedo = np.stack([r, g, b], axis=-1) * 255.0
    height = seam * (0.65 + 0.25 * grain + 0.10 * grain_noise)
    rough = np.clip(0.58 - 0.12 * grain + 0.12 * grain_noise, 0.35, 0.88)

    save_rgb(albedo, out_dir / "teak_wood_albedo.png")
    save_rgb(height_to_normal(height, 3.0), out_dir / "teak_wood_normal.png")
    save_gray(rough, out_dir / "teak_wood_roughness.png")


def gen_terrazzo(out_dir: Path, size: int = 1024) -> None:
    """Honed travertine terrazzo interior architectural floor slabs."""
    n1 = tileable_noise(size, (8, 16, 32), seed=601)
    n2 = tileable_noise(size, (32, 64, 128), seed=602)
    grid = 4
    y = np.linspace(0, grid, size, endpoint=False)[:, None]
    x = np.linspace(0, grid, size, endpoint=False)[None, :]
    fy = y - np.floor(y)
    fx = x - np.floor(x)
    grout = np.clip(np.minimum(np.minimum(fy, 1.0 - fy), np.minimum(fx, 1.0 - fx)) / 0.014, 0.0, 1.0)

    chips = (n2 > 0.74).astype(np.float32) * 0.12 - (n2 < 0.24).astype(np.float32) * 0.09
    r = (0.79 + 0.05 * (n1 - 0.5) + chips) * grout + 0.58 * (1.0 - grout)
    g = (0.75 + 0.05 * (n1 - 0.5) + chips) * grout + 0.55 * (1.0 - grout)
    b = (0.69 + 0.04 * (n1 - 0.5) + chips) * grout + 0.50 * (1.0 - grout)
    albedo = np.stack([r, g, b], axis=-1) * 255.0
    rough = np.clip(0.32 + 0.14 * (n2 - 0.5) + 0.35 * (1.0 - grout), 0.18, 0.85)

    save_rgb(albedo, out_dir / "terrazzo_albedo.png")
    save_gray(rough, out_dir / "terrazzo_roughness.png")


def gen_soil_and_grass(out_dir: Path, size: int = 1024) -> None:
    """Nashik volcanic laterite vineyard soil and manicured hillside lawn PBR sets."""
    n1 = tileable_noise(size, (4, 8, 16, 32, 64), seed=701)
    n2 = tileable_noise(size, (16, 32, 64, 128), seed=702)
    # Red-brown Nashik laterite loam
    sr = 0.37 + 0.11 * (n1 - 0.5) + 0.08 * (n2 - 0.5)
    sg = 0.24 + 0.08 * (n1 - 0.5) + 0.05 * (n2 - 0.5)
    sb = 0.17 + 0.05 * (n1 - 0.5) + 0.04 * (n2 - 0.5)
    save_rgb(np.stack([sr, sg, sb], axis=-1) * 255.0, out_dir / "soil_vineyard_albedo.png")
    save_rgb(height_to_normal(gaussian_filter(n1 * 0.4 + n2 * 0.6, 0.8, mode="wrap"), 4.0), out_dir / "soil_vineyard_normal.png")
    save_gray(np.clip(0.88 + 0.08 * (n2 - 0.5), 0.72, 0.98), out_dir / "soil_vineyard_roughness.png")

    # Vineyard hillside meadow grass
    g1 = tileable_noise(size, (4, 8, 16, 32, 64), seed=711)
    g2 = tileable_noise(size, (32, 64, 128), seed=712)
    gr = 0.22 + 0.09 * (g1 - 0.5) + 0.05 * (g2 - 0.5)
    gg = 0.35 + 0.11 * (g1 - 0.5) + 0.06 * (g2 - 0.5)
    gb = 0.15 + 0.05 * (g1 - 0.5) + 0.03 * (g2 - 0.5)
    save_rgb(np.stack([gr, gg, gb], axis=-1) * 255.0, out_dir / "grass_meadow_albedo.png")
    save_rgb(height_to_normal(gaussian_filter(g2, 0.7, mode="wrap"), 3.2), out_dir / "grass_meadow_normal.png")
    save_gray(np.clip(0.82 + 0.10 * (g2 - 0.5), 0.65, 0.96), out_dir / "grass_meadow_roughness.png")


def gen_asphalt_road(out_dir: Path, size: int = 512) -> None:
    """Fine aggregate asphalt estate drive surface."""
    n1 = tileable_noise(size, (8, 16, 32), seed=801)
    n2 = tileable_noise(size, (64, 128), seed=802)
    base = 0.21 + 0.04 * (n1 - 0.5) + 0.07 * (n2 - 0.5)
    albedo = np.stack([base, base * 0.98, base * 0.96], axis=-1) * 255.0
    save_rgb(albedo, out_dir / "asphalt_road_albedo.png")
    save_rgb(height_to_normal(n2, 3.0), out_dir / "asphalt_road_normal.png")
    save_gray(np.clip(0.78 + 0.12 * (n2 - 0.5), 0.55, 0.95), out_dir / "asphalt_road_roughness.png")


def gen_water_normal(out_dir: Path, size: int = 512) -> None:
    """Seamless multi-directional wind ripple normal map for reservoir water."""
    y = np.linspace(0, 2 * math.pi, size, endpoint=False)[:, None]
    x = np.linspace(0, 2 * math.pi, size, endpoint=False)[None, :]
    wave = (
        0.35 * np.sin(3 * x + 2 * y)
        + 0.25 * np.sin(-4 * x + 5 * y + 1.2)
        + 0.20 * np.sin(7 * x + 3 * y + 0.4)
        + 0.20 * tileable_noise(size, (8, 16, 32), seed=850)
    )
    wave = gaussian_filter(wave, sigma=1.1, mode="wrap")
    save_rgb(height_to_normal(wave, 2.4), out_dir / "water_normal.png")


def gen_solar_panel(out_dir: Path, size: int = 512) -> None:
    """Monocrystalline silicon PV cell grid with silver busbars."""
    cols, rows = 6, 10
    x = np.linspace(0, cols, size, endpoint=False)[None, :]
    y = np.linspace(0, rows, size, endpoint=False)[:, None]
    fx = x - np.floor(x)
    fy = y - np.floor(y)

    # Cell backing (silver/white grid) vs dark indigo silicon wafer
    in_cell = ((fx > 0.04) & (fx < 0.96) & (fy > 0.04) & (fy < 0.96)).astype(np.float32)
    # Chamfered cell corners
    corner = (np.abs(fx - 0.5) + np.abs(fy - 0.5)) < 0.88
    silicon = in_cell * corner.astype(np.float32)
    busbar = ((np.abs(fx - 0.28) < 0.015) | (np.abs(fx - 0.72) < 0.015)).astype(np.float32) * silicon

    r = 0.06 * silicon + 0.74 * (1.0 - silicon) + 0.62 * busbar
    g = 0.11 * silicon + 0.76 * (1.0 - silicon) + 0.64 * busbar
    b = 0.23 * silicon + 0.79 * (1.0 - silicon) + 0.66 * busbar

    albedo = np.stack([r, g, b], axis=-1) * 255.0
    rough = np.clip(0.14 * silicon + 0.38 * (1.0 - silicon), 0.10, 0.45)
    save_rgb(albedo, out_dir / "solar_panel_albedo.png")
    save_gray(rough, out_dir / "solar_panel_roughness.png")


def gen_foliage_cards(out_dir: Path, size: int = 512) -> None:
    """Organic alpha-cutout botanical leaf cluster textures for vines and canopy trees."""
    rng = np.random.default_rng(901)

    def make_cluster(num_leaves: int, base_rgb: Tuple[float, float, float], leaf_scale: float, seed_val: int) -> np.ndarray:
        local_rng = np.random.default_rng(seed_val)
        canvas = np.zeros((size, size, 4), dtype=np.float32)
        yy, xx = np.mgrid[0:size, 0:size].astype(np.float32) / size - 0.5

        for _ in range(num_leaves):
            ang = local_rng.uniform(0, 2 * math.pi)
            dist = local_rng.uniform(0.0, 0.28)
            cx = dist * math.cos(ang)
            cy = dist * math.sin(ang)
            rot = local_rng.uniform(0, 2 * math.pi)
            rx = local_rng.uniform(0.065, 0.11) * leaf_scale
            ry = local_rng.uniform(0.045, 0.085) * leaf_scale

            dx = xx - cx
            dy = yy - cy
            u = dx * math.cos(rot) + dy * math.sin(rot)
            v = -dx * math.sin(rot) + dy * math.cos(rot)
            # Pointed leaf silhouette equation
            shape = (u / rx) ** 2 + (v / (ry * (1.0 - 0.32 * (u / rx)))) ** 2
            mask = shape < 1.0
            if not np.any(mask):
                continue
            tone = local_rng.uniform(0.80, 1.24)
            vein = 1.0 - 0.12 * np.exp(-((v / (ry * 0.16)) ** 2))
            lr = np.clip(base_rgb[0] * tone * vein, 0.0, 1.0)
            lg = np.clip(base_rgb[1] * tone * vein, 0.0, 1.0)
            lb = np.clip(base_rgb[2] * tone * vein, 0.0, 1.0)
            canvas[mask, 0] = lr[mask]
            canvas[mask, 1] = lg[mask]
            canvas[mask, 2] = lb[mask]
            canvas[mask, 3] = 1.0

        return canvas * 255.0

    # Grapevine leaves (vibrant sunlit vineyard green)
    vine = make_cluster(44, (0.24, 0.42, 0.15), 1.05, 902)
    save_rgba(vine, out_dir / "foliage_vine_albedo.png")

    # Sahyadri canopy leaves (deeper olive-emerald botanical foliage)
    tree = make_cluster(56, (0.18, 0.34, 0.13), 0.95, 903)
    save_rgba(tree, out_dir / "foliage_tree_albedo.png")

    # Flowering bougainvillea accent cluster (warm crimson-magenta blossoms + leaves)
    boug = make_cluster(34, (0.21, 0.36, 0.14), 0.90, 904)
    blossom = make_cluster(24, (0.72, 0.14, 0.34), 0.72, 905)
    b_alpha = blossom[:, :, 3:4] > 128
    boug_mix = np.where(b_alpha, blossom, boug)
    save_rgba(boug_mix, out_dir / "foliage_bougainvillea_albedo.png")


def generate_all_textures(out_dir: Path) -> None:
    print(f"Generating PBR textures into {out_dir}...")
    gen_stone_wall(out_dir)
    gen_cobble(out_dir)
    gen_plaster(out_dir)
    gen_terracotta(out_dir)
    gen_teak_wood(out_dir)
    gen_terrazzo(out_dir)
    gen_soil_and_grass(out_dir)
    gen_asphalt_road(out_dir)
    gen_water_normal(out_dir)
    gen_solar_panel(out_dir)
    gen_foliage_cards(out_dir)
    print("Texture generation complete.")
