#!/bin/sh
# Runs the survey checks if the survey's Python environment has been set up.
cd "$(dirname "$0")"
if [ -x .venv/bin/python ]; then
  .venv/bin/python check_survey.py
else
  echo "Survey checks skipped: run 'sh survey/run.sh' once to set up the survey tools."
fi
