#!/bin/bash
set -e

# Post-merge setup for MindBridge.
# Runs after a task agent's changes are merged into main.
# Must be idempotent and non-interactive.

echo "[post-merge] Installing npm dependencies..."
npm install --no-audit --no-fund --loglevel=error

echo "[post-merge] Done."
