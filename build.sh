#!/bin/sh
# Runs once at `docker build` time, with internet. Bakes the local embedding model
# into the image so the container can run fully offline at evaluation.
set -e
python - <<'PY'
from sentence_transformers import SentenceTransformer
SentenceTransformer("sentence-transformers/all-MiniLM-L6-v2", cache_folder="/opt/models")
PY
