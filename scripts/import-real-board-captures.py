#!/usr/bin/env python3
"""Import labelled, licensed board screenshots into square-crop training data.

CSV columns: image,fen,x,y,size,flipped,split
Coordinates are pixels in the original image. flipped is true when Black is at
the bottom. Each board/game must stay in one split to avoid train/test leakage.
"""
from __future__ import annotations

import argparse
import csv
from pathlib import Path

import chess
from PIL import Image

CLASSES = ["empty", "wP", "wN", "wB", "wR", "wQ", "wK", "bP", "bN", "bB", "bR", "bQ", "bK"]


def class_name(piece: chess.Piece | None) -> str:
    if piece is None:
        return "empty"
    return ("w" if piece.color else "b") + piece.symbol().upper()


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--manifest", type=Path, required=True)
    parser.add_argument("--output", type=Path, default=Path("artifacts/real-screen-dataset"))
    args = parser.parse_args()
    with args.manifest.open(newline="", encoding="utf-8") as stream:
        rows = list(csv.DictReader(stream))
    if not rows:
        raise SystemExit("The capture manifest is empty.")
    required = {"image", "fen", "x", "y", "size", "flipped", "split"}
    if not required.issubset(rows[0]):
        raise SystemExit("Manifest must include: " + ", ".join(sorted(required)))
    written = 0
    for row_index, row in enumerate(rows):
        image_path = (args.manifest.parent / row["image"]).resolve()
        image = Image.open(image_path).convert("RGB")
        board = chess.Board(row["fen"])
        x, y, size = float(row["x"]), float(row["y"]), float(row["size"])
        flipped = row["flipped"].strip().lower() in {"1", "true", "yes", "black"}
        split = row["split"].strip().lower()
        if split not in {"train", "validation", "test"}:
            raise SystemExit(f"Invalid split {split!r} in manifest row {row_index + 2}.")
        if size <= 0 or x < 0 or y < 0 or x + size > image.width or y + size > image.height:
            raise SystemExit(f"Board rectangle is outside image bounds in manifest row {row_index + 2}.")
        for visual_row in range(8):
            for visual_col in range(8):
                file_index = 7 - visual_col if flipped else visual_col
                rank_index = visual_row if flipped else 7 - visual_row
                square = chess.square(file_index, rank_index)
                label = class_name(board.piece_at(square))
                left = x + visual_col * size / 8
                top = y + visual_row * size / 8
                right = x + (visual_col + 1) * size / 8
                bottom = y + (visual_row + 1) * size / 8
                crop = image.crop((round(left), round(top), round(right), round(bottom))).resize((64, 64), Image.Resampling.LANCZOS)
                destination = args.output / split / label / f"capture-{row_index:06d}-{chess.square_name(square)}.png"
                destination.parent.mkdir(parents=True, exist_ok=True)
                crop.save(destination, optimize=True)
                written += 1
    print(f"Imported {written} labelled square crops from {len(rows)} licensed screenshots.")
    print("Keep all frames from the same game/session in a single split.")


if __name__ == "__main__":
    main()
