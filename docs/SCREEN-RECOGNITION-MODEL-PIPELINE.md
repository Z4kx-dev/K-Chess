# Screen recognition model pipeline

This directory contains a reproducible **synthetic bootstrap pipeline** for a 13-class square classifier (empty + 12 colored piece classes).

## Generate data

```bash
python3.11 -m venv .venv
. .venv/bin/activate
pip install -r scripts/vision-requirements.txt
python scripts/generate-recognition-dataset.py --positions 500
```

The generator creates independent train/validation board-position splits, square crops, randomized board palettes, last-move-like highlights, brightness and blur variation, and a CSV manifest with FEN ground truth.

## Import real, labelled screenshots

Create a CSV manifest with columns `image,fen,x,y,size,flipped,split`, where `image` is relative to the manifest and `split` is `train`, `validation`, or `test`. Use exact board pixel coordinates and the FEN visible in that capture. Keep every frame from one game/session in one split.

```bash
python scripts/import-real-board-captures.py --manifest data/captures.csv --output artifacts/real-screen-dataset
```

## Train and export

```bash
python scripts/train-square-classifier.py --epochs 12
```

The ONNX output is written to `public/models/square-classifier.onnx` with a JSON sidecar describing preprocessing, validation accuracy, optional held-out test accuracy, and per-class precision/recall.

## Critical limitation

The optional ONNX runtime is pinned to `onnxruntime-web@1.31.1`; the browser worker attempts WebGPU and falls back to WASM. The live panel only loads `public/models/square-classifier.production.onnx`, a deliberately separate production filename. The trainer's default output is not auto-enabled. Promote a model to the production filename only after real-capture evaluation and manual review.\n\nThe generated images use font-rendered chess glyphs. They do **not** reproduce Chess.com/Lichess piece sprites, antialiasing, shadows, board textures, coordinate labels, arrows, browser scaling, or capture compression. A high validation score on this dataset is only a pipeline smoke test, not real-world accuracy.

Before enabling this model in the live recognizer:
1. Add licensed and consented captures from every supported board/piece theme.
2. Keep all images from a given game/session in only one split to prevent leakage.
3. Retrain and report per-class precision/recall, exact-FEN accuracy, false-position updates, and p50/p95 latency.
4. Keep the production worker on the pinned ONNX Runtime Web build with WebGPU where available and WASM fallback.
5. Verify model hash, license, offline loading, and deterministic fallback to the existing calibrated template recognizer.

No screenshots are collected or uploaded by this pipeline.
