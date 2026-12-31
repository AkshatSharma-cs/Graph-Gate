# Local prerequisite

Use an agent with permitted local command execution and Python 3.11 or later. The skill contains no executable. It requires the separate GraphGate CLI. Check `graphgate --version` and `graphgate --help` in the same environment the agent will use.

If missing, explain the requirement and request installation approval. Obtain the trusted 1.0.0rc1 wheel and matching checksum from the maintainer. With approval, in an activated fresh virtual environment from the folder containing the verified wheel run

```sh
python -m pip install ./graphgate_ci-1.0.0rc1-py3-none-any.whl
graphgate --version
graphgate --help
```

Expect GraphGate 1.0.0rc1. pip may need network access for Python dependencies. No Node.js or paid marketplace tool is needed. If local execution is unavailable, say so and provide commands for the user to run locally.
