from base64 import b64encode
from io import BytesIO
from math import cos, hypot, pi, sin
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter


WORK = Path(__file__).resolve().parent
OUTPUT = WORK.parent
SIZE = (720, 450)
SCALE = 0.385
ORIGIN = (132, 22)
FRAME_MS = 50
COUNT = 60
MIDDLE = 13
TOP = 25
COLS = 10

sheet = Image.open(WORK / "row-assets.png").convert("RGBA")


def sprite(bounds, start, end, shade=1):
    left, top, _, _ = bounds
    cut = sheet.crop(bounds)
    if shade != 1:
        lut = [round(component * shade) for component in range(256)]
        cut = cut.point(lut * 3 + list(range(256)))
    return cut, (start[0] - left, start[1] - top), (end[0] - left, end[1] - top)


BODY = sheet.crop((267, 0, 900, 1024))
ARM_BOUNDS = (
    ((1124, 49, 1312, 367), (1224, 121), (1205, 309)),
    ((1133, 402, 1295, 693), (1210, 457), (1223, 645)),
    ((1055, 731, 1410, 976), (1223, 791), (1223, 923)),
)
NEAR = tuple(sprite(*parts) for parts in ARM_BOUNDS)
FAR = tuple(sprite(*parts, shade=0.80) for parts in ARM_BOUNDS)


def point(world):
    return (ORIGIN[0] + world[0] * SCALE, ORIGIN[1] + world[1] * SCALE)


def unit(vector):
    x, y = vector
    length = hypot(x, y)
    return x / length, y / length


def place(target, piece, a, b, thickness):
    image, start, end = piece
    dx, dy = end[0] - start[0], end[1] - start[1]
    sy_x, sy_y = unit((dx, dy))
    ty_x, ty_y = unit((b[0] - a[0], b[1] - a[1]))
    length_scale = hypot(b[0] - a[0], b[1] - a[1]) / hypot(dx, dy)
    cross_scale = thickness * SCALE
    xx = sy_y * ty_y / cross_scale + sy_x * ty_x / length_scale
    xy = -sy_y * ty_x / cross_scale + sy_x * ty_y / length_scale
    yx = -sy_x * ty_y / cross_scale + sy_y * ty_x / length_scale
    yy = sy_x * ty_x / cross_scale + sy_y * ty_y / length_scale
    transformed = image.transform(
        SIZE, Image.Transform.AFFINE,
        (xx, xy, start[0] - xx * a[0] - xy * a[1],
         yx, yy, start[1] - yx * a[0] - yy * a[1]),
        resample=Image.Resampling.BICUBIC,
    )
    target.alpha_composite(transformed)


def offset(coord, angle, length):
    return (coord[0] + sin(angle) * length, coord[1] + cos(angle) * length)


def draw_arm(target, progress, far):
    # The upper arm rotates about the shoulder. The elbow bends while the
    # weight stays under it, and the hand and dumbbell share the wrist anchor.
    if far:
        shoulder = (674, 329)
        upper, lower = 164, 152
        angle = 0.14 - 1.53 * progress
        forearm = 0.10 + 0.32 * progress
        pieces = FAR
        thickness = 0.72
    else:
        shoulder = (552, 328)
        upper, lower = 182, 166
        angle = -0.025 - 1.57 * progress
        forearm = 0.10 + 0.21 * progress
        pieces = NEAR
        thickness = 0.87

    elbow = offset(shoulder, angle, upper)
    wrist = offset(elbow, forearm, lower)
    grip_bottom = offset(wrist, forearm * 0.45, 70)
    place(target, pieces[2], point(wrist), point(grip_bottom), thickness * 0.61)
    # The sleeve layers overlap at the elbow and the cuff covers the wrist.
    forearm_start = offset(elbow, forearm, -11)
    place(target, pieces[1], point(forearm_start), point(wrist), thickness * 0.92)
    place(target, pieces[0], point(shoulder), point(elbow), thickness)


def backdrop():
    x, y = np.meshgrid(np.arange(SIZE[0]), np.arange(SIZE[1]))
    distance = ((x - 360) / 470) ** 2 + ((y - 155) / 500) ** 2
    vignette = np.clip(distance, 0, 1)
    floor = np.clip((y - 354) / 96, 0, 1)
    light = np.array([249, 237, 218])
    colors = light - vignette[..., None] * [17, 22, 27] - floor[..., None] * [8, 9, 11]
    background = Image.fromarray(np.uint8(colors), "RGB").convert("RGBA")
    shadows = Image.new("RGBA", SIZE)
    draw = ImageDraw.Draw(shadows)
    draw.ellipse((222, 383, 434, 420), fill=(96, 61, 44, 59))
    draw.ellipse((251, 397, 329, 412), fill=(84, 51, 33, 80))
    draw.ellipse((322, 386, 411, 404), fill=(84, 51, 33, 62))
    background.alpha_composite(shadows.filter(ImageFilter.GaussianBlur(7)))
    return background


BACKGROUND = backdrop()
BODY = BODY.resize(tuple(round(dimension * SCALE) for dimension in BODY.size), Image.Resampling.LANCZOS)


def render(amount):
    frame = BACKGROUND.copy()
    draw_arm(frame, amount, far=True)
    frame.alpha_composite(BODY, tuple(round(component) for component in point((267, 0))))
    draw_arm(frame, amount, far=False)
    return frame.convert("RGB")


def motion(frame):
    if frame <= TOP:
        phase = frame / TOP
    elif frame <= 28:
        phase = 1
    elif frame < 57:
        phase = (57 - frame) / 29
    else:
        phase = 0
    return (1 - cos(pi * phase)) / 2


def make_outputs():
    frames = [render(motion(index)) for index in range(COUNT)]
    # Quantize against one palette to keep colors stable between frames.
    swatches = Image.new("RGB", (288, 180))
    for index in range(4):
        swatches.paste(frames[index * 8].resize((144, 90)), (index % 2 * 144, index // 2 * 90))
    palette = swatches.quantize(colors=248)
    gif_frames = [frame.quantize(palette=palette, dither=Image.Dither.NONE) for frame in frames]
    gif_frames[0].save(
        OUTPUT / "level-up-dumbbell-row.gif",
        save_all=True, append_images=gif_frames[1:], duration=FRAME_MS, loop=0, optimize=True,
    )

    width, height = (540, 338)
    atlas = Image.new("RGB", (COLS * width, ((COUNT + COLS - 1) // COLS) * height))
    for index, frame in enumerate(frames):
        atlas.paste(frame.resize((width, height), Image.Resampling.LANCZOS),
                    (index % COLS * width, index // COLS * height))
    packed = BytesIO()
    atlas.save(packed, format="WEBP", quality=83, method=6)
    template = (WORK / "row-preview.html").read_text(encoding="utf-8")
    for token, value in {
        "MIDDLE": MIDDLE, "TOP": TOP, "COLS": COLS, "FRAME_MS": FRAME_MS, "COUNT": COUNT,
        "ATLAS": b64encode(packed.getvalue()).decode("ascii"),
        "GIF": b64encode((OUTPUT / "level-up-dumbbell-row.gif").read_bytes()).decode("ascii"),
    }.items():
        template = template.replace(f"__{token}__", str(value))
    (OUTPUT / "level-up-dumbbell-row-preview.html").write_text(template, encoding="utf-8")


if __name__ == "__main__":
    make_outputs()
