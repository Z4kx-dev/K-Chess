#!/usr/bin/env python3
"""Train and export the local 13-class square classifier to ONNX."""
from __future__ import annotations

import argparse
import json
from pathlib import Path

import numpy as np
import torch
from PIL import Image
from torch import nn
from torch.utils.data import DataLoader, Dataset

CLASSES = ["empty", "wP", "wN", "wB", "wR", "wQ", "wK", "bP", "bN", "bB", "bR", "bQ", "bK"]


class SquareDataset(Dataset):
    def __init__(self, root: Path, split: str):
        self.samples = []
        for class_id, name in enumerate(CLASSES):
            self.samples.extend((path, class_id) for path in sorted((root / split / name).glob("*.png")))
        if not self.samples:
            raise RuntimeError(f"No samples found in {root / split}; run generate-recognition-dataset.py first.")

    def __len__(self):
        return len(self.samples)

    def __getitem__(self, index):
        path, label = self.samples[index]
        image = Image.open(path).convert("L").resize((64, 64), Image.Resampling.BILINEAR)
        tensor = torch.from_numpy(np.asarray(image, dtype=np.float32).copy() / 255.0).unsqueeze(0)
        return tensor, label


class SquareClassifier(nn.Module):
    def __init__(self):
        super().__init__()
        self.features = nn.Sequential(
            nn.Conv2d(1, 24, 3, padding=1), nn.BatchNorm2d(24), nn.ReLU(), nn.MaxPool2d(2),
            nn.Conv2d(24, 48, 3, padding=1), nn.BatchNorm2d(48), nn.ReLU(), nn.MaxPool2d(2),
            nn.Conv2d(48, 96, 3, padding=1), nn.BatchNorm2d(96), nn.ReLU(), nn.MaxPool2d(2),
            nn.Conv2d(96, 128, 3, padding=1), nn.ReLU(), nn.AdaptiveAvgPool2d((1, 1)),
        )
        self.head = nn.Sequential(nn.Flatten(), nn.Dropout(.15), nn.Linear(128, len(CLASSES)))

    def forward(self, value):
        return self.head(self.features(value))


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--dataset", type=Path, default=Path("artifacts/screen-recognition-dataset"))
    parser.add_argument("--output", type=Path, default=Path("public/models/square-classifier.onnx"))
    parser.add_argument("--epochs", type=int, default=12)
    parser.add_argument("--batch-size", type=int, default=128)
    parser.add_argument("--seed", type=int, default=20261216)
    args = parser.parse_args()
    torch.manual_seed(args.seed)
    np.random.seed(args.seed)
    train = DataLoader(SquareDataset(args.dataset, "train"), batch_size=args.batch_size, shuffle=True, num_workers=0)
    validation = DataLoader(SquareDataset(args.dataset, "validation"), batch_size=args.batch_size, shuffle=False, num_workers=0)
    model = SquareClassifier()
    optimizer = torch.optim.AdamW(model.parameters(), lr=0.001, weight_decay=0.0005)
    criterion = nn.CrossEntropyLoss()
    best_accuracy = 0.0
    best_state = None
    for epoch in range(args.epochs):
        model.train()
        for images, labels in train:
            optimizer.zero_grad()
            loss = criterion(model(images), labels)
            loss.backward()
            optimizer.step()
        model.eval()
        correct = total = 0
        with torch.no_grad():
            for images, labels in validation:
                correct += (model(images).argmax(1) == labels).sum().item()
                total += labels.numel()
        accuracy = correct / max(1, total)
        print(f"epoch={epoch + 1} validation_accuracy={accuracy:.4f}")
        if accuracy > best_accuracy:
            best_accuracy, best_state = accuracy, {key: value.detach().cpu().clone() for key, value in model.state_dict().items()}
    if best_state is None:
        raise RuntimeError("Training produced no checkpoint.")
    model.load_state_dict(best_state)
    model.eval()
    args.output.parent.mkdir(parents=True, exist_ok=True)
    torch.onnx.export(model, torch.zeros(1, 1, 64, 64), args.output, input_names=["square"], output_names=["logits"], dynamic_axes={"square": {0: "batch"}, "logits": {0: "batch"}}, opset_version=17)
    metadata = {"classes": CLASSES, "input": "grayscale 64x64 float32 normalized to [0,1]", "synthetic_validation_accuracy": best_accuracy, "dataset_kind": "synthetic-glyphs-not-real-site-captures"}
    args.output.with_suffix(".json").write_text(json.dumps(metadata, indent=2) + "\n", encoding="utf-8")
    print(f"Exported {args.output}; synthetic validation accuracy={best_accuracy:.4f}")
    print("This model is a pipeline smoke-test only. Do not ship it as a real-theme recognizer.")


if __name__ == "__main__":
    main()
