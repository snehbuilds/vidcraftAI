#!/usr/bin/env bash
set -e

DIR="$( cd "$( dirname "${BASH_SOURCE[0]}" )" && pwd )"
cd "$DIR"

# Preferred Python env
ENV_PYTHON="/Users/snehashis/Projects/promotion/indicf5_env/bin/python"

if [ -f "$ENV_PYTHON" ]; then
    PYTHON_EXEC="$ENV_PYTHON"
elif [ -f "$DIR/venv/bin/python" ]; then
    PYTHON_EXEC="$DIR/venv/bin/python"
else
    PYTHON_EXEC="$(which python3)"
fi

echo "🚀 Starting VideoAI Python AI Sidecar with $PYTHON_EXEC"
exec "$PYTHON_EXEC" main.py
