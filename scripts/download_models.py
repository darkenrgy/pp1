#!/usr/bin/env python3
"""Download and cache ML models used by SmartTask AI."""

from __future__ import annotations

import argparse
import os
import time
from pathlib import Path
from typing import Optional

from tqdm import tqdm


def _color(text: str, code: str) -> str:
    return f"\033[{code}m{text}\033[0m"


def info(message: str) -> None:
    print(_color(f"ℹ️  {message}", "94"))


def ok(message: str) -> None:
    print(_color(f"✅ {message}", "92"))


def warn(message: str) -> None:
    print(_color(f"⚠️  {message}", "93"))


def fail(message: str) -> None:
    print(_color(f"❌ {message}", "91"))


def folder_size_bytes(path: Path) -> int:
    if not path.exists():
        return 0
    total = 0
    for current, _, files in os.walk(path):
        for filename in files:
            file_path = Path(current) / filename
            try:
                total += file_path.stat().st_size
            except OSError:
                pass
    return total


def to_mb(value: int) -> float:
    return value / (1024 * 1024)


def ensure_spacy_model(model_name: str) -> bool:
    try:
        import spacy
        import spacy.cli
        import spacy.util
    except Exception as exc:
        fail(f"SpaCy import failed: {exc}")
        return False

    if spacy.util.is_package(model_name):
        ok(f"SpaCy model already installed: {model_name}")
        return True

    info(f"Downloading SpaCy model: {model_name}")
    try:
        with tqdm(total=1, desc="SpaCy", unit="model") as progress:
            spacy.cli.download(model_name)
            progress.update(1)
        ok(f"SpaCy model ready: {model_name}")
        return True
    except Exception as exc:
        fail(f"Failed to download SpaCy model '{model_name}': {exc}")
        return False


def ensure_transformers_model(model_name: str) -> bool:
    try:
        from transformers import pipeline
    except Exception as exc:
        fail(f"Transformers import failed: {exc}")
        return False

    info(f"Caching transformers model: {model_name}")
    try:
        with tqdm(total=1, desc="Transformers", unit="model") as progress:
            _ = pipeline("zero-shot-classification", model=model_name)
            progress.update(1)
        ok(f"Transformers model cached: {model_name}")
        return True
    except Exception as exc:
        fail(f"Failed to cache transformers model '{model_name}': {exc}")
        return False


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="Download and cache ML models for SmartTask AI")
    parser.add_argument("--spacy", action="store_true", help="Download/check only SpaCy model")
    parser.add_argument(
        "--transformers",
        action="store_true",
        help="Download/check only Hugging Face transformers model",
    )
    parser.add_argument("--all", action="store_true", help="Download/check all models")
    parser.add_argument("--spacy-model", default="en_core_web_sm", help="SpaCy model name")
    parser.add_argument(
        "--transformers-model",
        default="facebook/bart-large-mnli",
        help="Transformers model name",
    )
    return parser.parse_args()


def main() -> int:
    args = parse_args()

    run_spacy = args.all or args.spacy
    run_transformers = args.all or args.transformers

    if not run_spacy and not run_transformers:
        run_spacy = True
        run_transformers = True

    home = Path.home()
    hf_cache = home / ".cache" / "huggingface"

    before_hf = folder_size_bytes(hf_cache)
    start_time = time.perf_counter()

    success = True

    info("Starting model download/cache checks...")
    if run_spacy:
        success = ensure_spacy_model(args.spacy_model) and success

    if run_transformers:
        success = ensure_transformers_model(args.transformers_model) and success

    elapsed = time.perf_counter() - start_time
    after_hf = folder_size_bytes(hf_cache)

    # Approximate download footprint from Hugging Face cache delta.
    # SpaCy package install footprint may live in site-packages and not be captured here.
    cache_delta = max(after_hf - before_hf, 0)

    print()
    info("Download summary")
    print(f"- Elapsed time: {elapsed:.2f}s")
    print(f"- Hugging Face cache increase: {to_mb(cache_delta):.2f} MB")

    if cache_delta == 0:
        warn("No cache size increase detected (models may already be cached).")

    if success:
        ok("Model setup completed successfully.")
        return 0

    fail("Model setup completed with errors.")
    return 1


if __name__ == "__main__":
    raise SystemExit(main())
