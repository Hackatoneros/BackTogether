"""Draw the illustrative relief of the Leukerbad valley for the showcase site (site/).

The terrain is synthetic: a valley under a cliff wall, shaped to read like a Swiss 1:25 000
sheet. It is not survey data. Writes two files per page theme (day, and night with a
-night suffix) that the page layers inside one SVG:

    site/img/map/relief.webp    hillshade, forest tint and water, baked into one raster
    site/img/map/contours.svg   contour lines (index contour every 200 m)

    python scripts/make_site_map.py    # needs numpy, matplotlib and Pillow (not project deps)
"""

from __future__ import annotations

from pathlib import Path

import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt  # noqa: E402
import numpy as np  # noqa: E402
from PIL import Image  # noqa: E402

OUT = Path(__file__).resolve().parent.parent / "site" / "img" / "map"
VIEW_W, VIEW_H = 1600, 1000  # the page's SVG viewBox
GRID_STEP = 2  # px of viewBox per height sample
RASTER_SCALE = 1.2  # raster pixels per viewBox unit
SEED = 1267
PAD = 160  # viewBox units of terrain computed outside the sheet

CONTOUR_STEP_M = 40
INDEX_EVERY_M = 200
LAKE_DEPTH_M = 70  # water fills the basin this far above its lowest point


def rgb(*channels: int) -> np.ndarray:
    return np.array(channels) / 255


# One palette per page theme. The day sheet keeps the paper bright because text sits on it; the
# night sheet is the brand's night blue, with lavender contours and the light lifting the ridges.
THEMES = {
    "day": {
        "suffix": "",
        "paper": rgb(248, 248, 244),
        "forest": rgb(207, 221, 182),
        "rock": rgb(228, 226, 220),
        "water": rgb(186, 212, 230),
        "light": (0.80, 0.25),
        "contour": "#b8865a",
        "contour_opacity": (0.75, 1.0),
    },
    "night": {
        "suffix": "-night",
        "paper": rgb(18, 21, 43),
        "forest": rgb(20, 30, 46),
        "rock": rgb(36, 41, 78),
        "water": rgb(30, 50, 88),
        "light": (0.72, 0.62),
        "contour": "#9aa3d8",
        "contour_opacity": (0.32, 0.6),
    },
}


def blur(field: np.ndarray, sigma: float) -> np.ndarray:
    """Gaussian blur through the FFT, so no scipy is needed."""
    ky = np.fft.fftfreq(field.shape[0])[:, None]
    kx = np.fft.fftfreq(field.shape[1])[None, :]
    kernel = np.exp(-2 * (np.pi * sigma) ** 2 * (kx**2 + ky**2))
    return np.real(np.fft.ifft2(np.fft.fft2(field) * kernel))


def fractal_noise(shape: tuple[int, int], rng: np.random.Generator) -> np.ndarray:
    """Sum of blurred white noise at falling scales, normalised to -1..1."""
    total = np.zeros(shape)
    for sigma, weight in ((40, 1.0), (18, 0.45), (8, 0.12), (3, 0.03)):
        layer = blur(rng.standard_normal(shape), sigma)
        total += weight * layer / np.abs(layer).max()
    return total / np.abs(total).max()


def heights() -> tuple[np.ndarray, np.ndarray, np.ndarray]:
    """Elevation in metres on a grid covering the viewBox."""
    # Work on a padded grid: the FFT blur wraps around, and the wrap must fall outside the sheet.
    xs = np.arange(-PAD, VIEW_W + PAD + GRID_STEP, GRID_STEP, dtype=float)
    ys = np.arange(-PAD, VIEW_H + PAD + GRID_STEP, GRID_STEP, dtype=float)
    x, y = np.meshgrid(xs, ys)
    rng = np.random.default_rng(SEED)

    axis = 740 + 0.18 * (y - 700)  # the valley floor runs roughly north to south
    d = x - axis
    valley = 1380 + 950 * (1 - np.exp(-((d / 360) ** 2)))
    wall = 760 / (1 + np.exp((y - 330) / 34))  # the cliff band closing the valley to the north
    south = -120 * (y - 700) / 300
    h = valley + wall + south + 140 * fractal_noise(x.shape, rng)

    # Two summits that give the sides their shape.
    for cx, cy, peak, spread in ((1380, 560, 380, 210), (260, 420, 320, 190)):
        h += peak * np.exp(-(((x - cx) ** 2 + (y - cy) ** 2) / spread**2))

    # A basin on the plateau above the wall for the lake.
    h -= 230 * np.exp(-(((x - 800) / 120) ** 2 + ((y - 120) / 55) ** 2))
    h = blur(h, 1.2)
    keep = (slice(PAD // GRID_STEP, -(PAD // GRID_STEP)),) * 2
    return x[keep], y[keep], h[keep]


def hillshade(h: np.ndarray) -> np.ndarray:
    """Light from the north-west at 45 degrees, the Swiss convention."""
    dy, dx = np.gradient(h, GRID_STEP * 1.6)
    slope = np.arctan(np.hypot(dx, dy))
    aspect = np.arctan2(-dx, dy)
    azimuth, altitude = np.radians(315), np.radians(45)
    shade = np.sin(altitude) * np.cos(slope) + np.cos(altitude) * np.sin(slope) * np.cos(
        azimuth - aspect
    )
    return np.clip(shade, 0, 1)


def write_relief(x: np.ndarray, y: np.ndarray, h: np.ndarray, theme: dict) -> None:
    shade = hillshade(h)
    dy, dx = np.gradient(h, GRID_STEP)
    steepness = np.hypot(dx, dy)

    forest = ((h > 1450) & (h < 1950) & (steepness < 2.2)).astype(float)
    forest = blur(forest * (fractal_noise(h.shape, np.random.default_rng(SEED + 1)) > -0.15), 1.5)
    rock = blur(((h > 2600) | (steepness > 6.0)).astype(float), 1.5)
    basin = np.hypot(x - 800, (y - 120) * 2) < 260
    water = basin & (h < h[basin].min() + LAKE_DEPTH_M)

    base = theme["paper"] * (1 - rock[..., None] * 0.6) + theme["rock"] * (rock[..., None] * 0.6)
    base = base * (1 - forest[..., None] * 0.85) + theme["forest"] * (forest[..., None] * 0.85)
    ambient, direct = theme["light"]
    colour = np.clip(base * (ambient + direct * shade[..., None]), 0, 1)
    shore = blur(water.astype(float), 0.7)[..., None]  # soften the stair-stepped shoreline
    colour = colour * (1 - shore) + theme["water"] * shore

    image = Image.fromarray((colour * 255).astype(np.uint8))
    size = (int(VIEW_W * RASTER_SCALE), int(VIEW_H * RASTER_SCALE))
    name = f"relief{theme['suffix']}.webp"
    image.resize(size, Image.Resampling.LANCZOS).save(OUT / name, quality=82, method=6)


def path_data(vertices: np.ndarray) -> str:
    points = vertices[::3] if len(vertices) > 30 else vertices
    coords = " ".join(f"{px:.0f},{py:.0f}" for px, py in points)
    return f"M{coords}"


def write_contours(x: np.ndarray, y: np.ndarray, h: np.ndarray, theme: dict) -> None:
    levels = np.arange(1200, h.max(), CONTOUR_STEP_M)
    figure = plt.figure()
    contour_set = plt.contour(x, y, h, levels=levels)
    plt.close(figure)

    normal, index = [], []
    for level, segments in zip(contour_set.levels, contour_set.allsegs, strict=True):
        target = index if level % INDEX_EVERY_M == 0 else normal
        target.extend(path_data(seg) for seg in segments if len(seg) > 6)

    normal_opacity, index_opacity = theme["contour_opacity"]
    svg = (
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {VIEW_W} {VIEW_H}" fill="none" '
        f'stroke="{theme["contour"]}" stroke-linejoin="round">\n'
        f'<path stroke-width="0.7" stroke-opacity="{normal_opacity}" d="{" ".join(normal)}"/>\n'
        f'<path stroke-width="1.5" stroke-opacity="{index_opacity}" d="{" ".join(index)}"/>\n'
        "</svg>\n"
    )
    (OUT / f"contours{theme['suffix']}.svg").write_text(svg, encoding="utf-8")


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    x, y, h = heights()
    for theme in THEMES.values():
        write_relief(x, y, h, theme)
        write_contours(x, y, h, theme)
    print(f"elevation {h.min():.0f}-{h.max():.0f} m; wrote {OUT}")


if __name__ == "__main__":
    main()
