# Screen recognition model pipeline

This directory contains a reproducible **synthetic bootstrap pipeline** for a 13-class square classifier (empty + 12 colored piece classes).

## Generate data

```bash
python -m venv .venv
. .venv/bin/activate
pip install -r scripts/vision-requirements.txt
python scripts/generate-recognition-dataset.py --positions 500
```

The generator creates independent train/validation board-position splits, square crops, randomized board palettes, last-move-like highlights, brightness and blur variation, and a CSV manifest with FEN ground truth.

## Train and export

```bash
python scripts/train-square-classifier.py --epochs 12
```

The ONNX output is written to `public/models/square-classifier.onnx` with a JSON sidecar describing preprocessing and classes.

## Critical limitation

The generated images use font-rendered chess glyphs. They do **not** reproduce Chess.com/Lichess piece sprites, antialiasing, shadows, board textures, coordinate labels, arrows, browser scaling, or capture compression. A high validation score on this dataset is only a pipeline smoke test, not real-world accuracy.

Before enabling this model in the live recognizer:
1. Add licensed and consented captures from every supported board/piece theme.
2. Keep all images from a given game/session in only one split to prevent leakage.
3. Retrain and report per-class precision/recall, exact-FEN accuracy, false-position updates, and p50/p95 latency.
4. Add ONNX Runtime Web inference in a worker with WebGPU where available and WASM fallback.
5. Verify model hash, license, offline loading, and deterministic fallback to the existing calibrated template recognizer.

No screenshots are collected or uploaded by this pipeline.
