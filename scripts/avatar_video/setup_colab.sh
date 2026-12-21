#!/usr/bin/env bash
# One-time environment setup for avatar video generation on Google Colab (GPU runtime).
set -euo pipefail

HERE="$(cd "$(dirname "$0")" && pwd)"
SADTALKER_DIR="${SADTALKER_DIR:-$HERE/SadTalker}"

echo "==> Checking FFmpeg"
command -v ffmpeg >/dev/null 2>&1 || (apt-get -qq update && apt-get -qq install -y ffmpeg)

echo "==> Installing voice cloning + captions (coqui-tts, faster-whisper)"
pip install -q coqui-tts faster-whisper

echo "==> Installing SadTalker dependencies"
pip install -q "face_alignment==1.3.5" "imageio==2.19.3" imageio-ffmpeg librosa kornia yacs \
  pydub scipy tqdm safetensors resampy av

echo "==> Installing optional GFPGAN face enhancer (skips gracefully if unsupported on Python 3.12)"
pip install -q --no-build-isolation basicsr facexlib gfpgan || echo "Skipping optional GFPGAN enhancer (SadTalker will run without --enhancer)"

if [ ! -d "$SADTALKER_DIR" ]; then
  echo "==> Cloning SadTalker"
  git clone --depth 1 https://github.com/OpenTalker/SadTalker.git "$SADTALKER_DIR"
fi

echo "==> Downloading SadTalker + GFPGAN model weights"
(cd "$SADTALKER_DIR" && bash scripts/download_models.sh)

echo "==> Applying compatibility patches for current Python / NumPy / torchvision"
python "$HERE/patch_sadtalker.py" "$SADTALKER_DIR"

echo "==> Setup complete"
