# Qualifying GraphGate 1.0.0rc1

Run from the repository root. Use Python 3.11+ and Node.js 22.13+ on 22.x or Node.js 24 LTS. Activate a separate development virtual environment. The build uses the version in `backend/app/version.py` and checks the matching npm prerelease spelling in both manifests.

## Install and exercise source

```sh
python -m pip install -e '.[dev]'
python -m pip check
npm --prefix frontend ci
npm --prefix frontend audit
npm --prefix frontend audit --omit=dev
python -m pytest backend/tests -ra
npm --prefix frontend run typecheck
npm --prefix frontend run lint
npm --prefix frontend run test
npm --prefix frontend run build
npm --prefix frontend exec -- playwright install chromium firefox webkit
npm --prefix frontend run test:e2e
git diff --check
git diff --cached --check
```

Use the [testing guide](TESTING.md) for interpreter selection. Inspect the welcome screen, editing, graph, changes and export on desktop and mobile with synthetic documents. Record failures and intentional skips separately in the [checklist](../GRAPHGATE_RELEASE_CHECKLIST.md).

## Build and verify the artifacts

```sh
python scripts/build_wheel.py --skip-frontend
python scripts/build_skill.py
python scripts/checksums.py
python scripts/checksums.py --check
python -m zipfile -l dist/graphgate_ci-1.0.0rc1-py3-none-any.whl
python -m tarfile -l dist/graphgate_ci-1.0.0rc1.tar.gz
python -m zipfile -l dist/graphgate-skill-1.0.0rc1.zip
python scripts/smoke_wheel.py dist/graphgate_ci-1.0.0rc1-py3-none-any.whl --skill dist/graphgate-skill-1.0.0rc1.zip
```

Use `--skip-frontend` only immediately after building the production UI. The default builder performs the locked install and build. It stages the Python source, fixtures, precompiled UI, font license and frontend notices, then builds the wheel from the sdist. Review the file lists for unexpected content. The ZIP should contain exactly one root SKILL.md, six references and four examples. Its builder validates an independent extraction. The combined smoke check runs outside the repository in a disposable installation with no Node.js on PATH.

Generate SHA256SUMS only when producing a new artifact set. To verify received artifacts use the trusted manifest and only the `--check` command. The Python archives may vary between builds. Keep distributions and checksums outside Git.

## Install and start

In a fresh activated virtual environment from the directory containing `dist` run

```sh
python -m pip install ./dist/graphgate_ci-1.0.0rc1-py3-none-any.whl
graphgate --help
graphgate --version
graphgate serve --port 8080 --open
```

Expect 1.0.0rc1. Use port 0 for automatic selection. Stop with Ctrl+C. [CLI operations](CLI.md) · [Editor guide](USER_GUIDE.md)

## Future distribution decisions

1. Verify the draft PR targets main and its latest commit has green hosted checks. Resolve licensing and review third-party notices. Obtain maintainer approval before merging or distributing.
2. If approved later, select the reviewed commit, rebuild and verify the artifacts there, choose a public distribution location and prepare a GitHub **pre-release** with the matching wheel, sdist, checksums, changelog and limitations. Keep RC status explicit.
3. Confirm users can obtain the CLI. Review the [listing draft](AGENSI_LISTING.md) and synthetic images. Check [Agent Skills metadata](https://agentskills.io/specification), [Agensi ZIP limits](https://www.agensi.io/docs/packaging) and [listing rules](https://www.agensi.io/terms). Keep buyer-facing copy free of external links.
4. Only after separate submission approval, use Creator Studio to upload the skill ZIP alone, disclose the CLI prerequisite and file access, select Free, review the preview and submit for marketplace review. Record the actual decision separately from local validation.
