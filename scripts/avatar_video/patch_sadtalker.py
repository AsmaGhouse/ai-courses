"""Apply small compatibility patches so SadTalker runs on current Colab images.

SadTalker was written against older NumPy, librosa and torchvision releases. Each patch
only applies when the old pattern is present, so running this script twice is safe.
"""

from __future__ import annotations

import importlib.util
import re
import sys
from pathlib import Path

PATCHES: list[tuple[str, str, str]] = [
    (
        "torchvision functional_tensor import (removed in torchvision 0.17)",
        r"from torchvision\.transforms\.functional_tensor import rgb_to_grayscale",
        "from torchvision.transforms.functional import rgb_to_grayscale",
    ),
    ("np.float alias (removed in NumPy 1.24)", r"\bnp\.float\b", "np.float64"),
    ("np.int alias (removed in NumPy 1.24)", r"\bnp\.int\b", "np.int64"),
    ("np.bool alias (removed in NumPy 1.24)", r"\bnp\.bool\b", "np.bool_"),
    (
        "np.VisibleDeprecationWarning (removed in NumPy 2.0)",
        r"\bnp\.VisibleDeprecationWarning\b",
        "DeprecationWarning",
    ),
    (
        "optional gfpgan import when running without --enhancer",
        r"^from gfpgan import GFPGANer$",
        "try:\n    from gfpgan import GFPGANer\nexcept Exception:\n    GFPGANer = None",
    ),
    (
        "librosa.filters.mel positional args (keyword-only since librosa 0.10)",
        r"librosa\.filters\.mel\(\s*hp\.sample_rate\s*,\s*hp\.n_fft\s*,",
        "librosa.filters.mel(sr=hp.sample_rate, n_fft=hp.n_fft,",
    ),
    (
        "NumPy 2.0 scalar conversion in resize_n_crop_img",
        r"def resize_n_crop_img\(img, lm, t, s, target_size=224\., mask=None\):",
        "def resize_n_crop_img(img, lm, t, s, target_size=224., mask=None):\n    t = np.asarray(t).reshape(-1)\n    s = np.float64(np.asarray(s).reshape(-1)[0])",
    ),
    (
        "NumPy 2.0 float() on 1-element arrays in preprocess.py",
        r"float\(\(([^)]+)\)\)",
        r"float(np.asarray(\1).reshape(-1)[0])",
    ),
    (
        "NumPy 2.0 .astype(np.int32) on Python float in preprocess.py",
        r"\((w/2 - target_size/2 \+ [^)]+)\)\.astype\(np\.int32\)",
        r"int(\1)",
    ),
    (
        "NumPy 2.0 .astype(np.int32) on up in preprocess.py",
        r"\((h/2 - target_size/2 \+ [^)]+)\)\.astype\(np\.int32\)",
        r"int(\1)",
    ),
    (
        "ragged array in face alignment params (NumPy >= 1.24)",
        r"trans_params = np\.array\(\[w0, h0, s, t\[0\], t\[1\]\]\)",
        "trans_params = np.array([w0, h0, s, float(np.ravel(t[0])[0]), float(np.ravel(t[1])[0])])",
    ),
    (
        "NumPy 2.0 float(item) in hsplit(trans_params, 5)",
        r"float\(item\) for item in np\.hsplit\(trans_params, 5\)",
        "float(np.asarray(item).reshape(-1)[0]) for item in np.hsplit(trans_params, 5)",
    ),
]


def candidate_files(sadtalker_dir: Path) -> list[Path]:
    files = list(sadtalker_dir.rglob("*.py"))
    spec = importlib.util.find_spec("basicsr")
    if spec and spec.submodule_search_locations:
        for location in spec.submodule_search_locations:
            files += list(Path(location).rglob("*.py"))
    return files


def main() -> None:
    if len(sys.argv) != 2:
        sys.exit("usage: python patch_sadtalker.py <SadTalker dir>")
    sadtalker_dir = Path(sys.argv[1])
    if not sadtalker_dir.exists():
        sys.exit(f"SadTalker directory not found: {sadtalker_dir}")

    total = 0
    for path in candidate_files(sadtalker_dir):
        try:
            original = path.read_text(encoding="utf-8")
        except (UnicodeDecodeError, OSError):
            continue
        updated = original
        for label, pattern, replacement in PATCHES:
            updated, count = re.subn(pattern, replacement, updated, flags=re.MULTILINE)
            if count:
                print(f"  patched {path.name}: {label} ({count}x)")
                total += count
        if updated != original:
            path.write_text(updated, encoding="utf-8")
    print(f"Applied {total} patch(es).")


if __name__ == "__main__":
    main()
