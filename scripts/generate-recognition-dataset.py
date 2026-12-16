#!/usr/bin/env python3
"""Generate a reproducible synthetic square-crop dataset for the Korczak Chess recognizer.

These images are vector-rendered training fixtures, not real Chess.com/Lichess captures.
Never use their metrics as evidence of real-theme recognition accuracy.
"""
from __future__ import annotations

import argparse
import csv
import random
from pathlib import Path

import chess
from PIL import Image, ImageDraw, ImageEnhance, ImageFilter, ImageFont

GLYPHS = {
    chess.PAWN: ("♙", "♟"), chess.KNIGHT: ("♘", "♞"),
    chess.BISHOP: ("♗", "♝"), chess.ROOK: ("♖", "♜"),
    chess.QUEEN: ("♕", "♛"), chess.KING: ("♔", "♚"),
}
CLASS_NAMES = ["empty", "wP", "wN", "wB", "wR", "wQ", "wK", "bP", "bN", "bB", "bR", "bQ", "bK"]
CLASS_IDS = {name: index for index, name in enumerate(CLASS_NAMES)}
THEMES = [
    ((238, 218, 181), (125, 148, 93)),
    ((232, 235, 239), (112, 133, 153)),
    ((240, 217, 181), (181, 136, 99)),
    ((210, 218, 225), (82, 104, 125)),
    ((226, 228, 210), (116, 139, 107)),
]
FONT_CANDIDATES = [
    "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
    "/usr/share/fonts/truetype/noto/NotoSansSymbols2-Regular.ttf",
    "/usr/share/fonts/truetype/freefont/FreeSerif.ttf",
]


def load_font(size: int) -> ImageFont.FreeTypeFont:
    for candidate in FONT_CANDIDATES:
        if Path(candidate).exists():
            try:
                return ImageFont.truetype(candidate, size)
            except OSError:
                pass
    raise RuntimeError("Install DejaVu Sans, Noto Sans Symbols 2, or FreeSerif to render chess glyphs.")


def render_square(piece: chess.Piece | None, light: bool, theme: tuple, rng: random.Random) -> Image.Image:
    light_color, dark_color = theme
    background = light_color if light else dark_color
    image = Image.new("RGB", (80, 80), background)
    draw = ImageDraw.Draw(image)
    if rng.random() < 0.10:
        overlay = (235, 195, 75) if rng.random() < 0.5 else (90, 160, 210)
        draw.rectangle((0, 0, 79, 79), fill=tuple(int(a * .48 + b * .52) for a, b in zip(background, overlay)))
    if piece:
        glyph = GLYPHS[piece.piece_type][0 if piece.color else 1]
        font = load_font(64)
        fill = (250, 250, 247) if piece.color else (20, 24, 30)
        stroke = (35, 40, 45) if piece.color else (225, 228, 232)
        box = draw.textbbox((0, 0), glyph, font=font, stroke_width=1)
        x = (80 - (box[2] - box[0])) / 2 - box[0]
        y = (80 - (box[3] - box[1])) / 2 - box[1] - 2
        draw.text((x, y), glyph, font=font, fill=fill, stroke_width=1, stroke_fill=stroke)
    if rng.random() < .35:
        image = ImageEnhance.Brightness(image).enhance(rng.uniform(.82, 1.18))
    if rng.random() < .15:
        image = image.filter(ImageFilter.GaussianBlur(rng.uniform(.15, .7)))
    return image.resize((64, 64), Image.Resampling.LANCZOS)


def sample_positions(count: int, seed: int) -> list[chess.Board]:
    rng = random.Random(seed)
    positions = []
    for _ in range(count):
        board = chess.Board()
        for _ in range(rng.randint(8, 100)):
            if board.is_game_over():
                break
            board.push(rng.choice(list(board.legal_moves)))
        positions.append(board)
    return positions


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--output", type=Path, default=Path("artifacts/screen-recognition-dataset"))
    parser.add_argument("--positions", type=int, default=500)
    parser.add_argument("--seed", type=int, default=20261216)
    args = parser.parse_args()
    if args.positions < 10:
        raise SystemExit("--positions must be at least 10 so train/validation splits remain useful.")
    rng = random.Random(args.seed)
    boards = sample_positions(args.positions, args.seed)
    rows = []
    for board_index, board in enumerate(boards):
        split = "validation" if board_index % 10 == 0 else "train"
        theme = THEMES[rng.randrange(len(THEMES))]
        for square in chess.SQUARES:
            piece = board.piece_at(square)
            label = "empty" if piece is None else ("w" if piece.color else "b") + piece.symbol().upper()
            row, col = 7 - chess.square_rank(square), chess.square_file(square)
            crop = render_square(piece, (row + col) % 2 == 0, theme, rng)
            destination = args.output / split / label / f"board-{board_index:06d}-square-{chess.square_name(square)}.png"
            destination.parent.mkdir(parents=True, exist_ok=True)
            crop.save(destination, optimize=True)
            rows.append((destination.relative_to(args.output).as_posix(), CLASS_IDS[label], label, board_index, chess.square_name(square), board.fen()))
    args.output.mkdir(parents=True, exist_ok=True)
    with (args.output / "manifest.csv").open("w", newline="", encoding="utf-8") as stream:
        writer = csv.writer(stream)
        writer.writerow(["path", "class_id", "class_name", "board_id", "square", "fen"])
        writer.writerows(rows)
    print(f"Generated {len(rows)} square crops from {len(boards)} positions at {args.output}")
    print("SYNTHETIC DATA ONLY: validate and fine-tune with licensed real screen captures before production use.")


if __name__ == "__main__":
    main()
