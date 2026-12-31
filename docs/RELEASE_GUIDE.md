# Qualifying GraphGate 1.0.0rc1

For the packaged application, follow the [Windows, macOS and Linux installation instructions](../skills/graphgate/references/installation.md). The [RC1 release page](https://github.com/AkshatSharma-cs/Graph-Gate/releases/tag/v1.0.0-rc.1) provides the installer, source distribution, skill ZIP and checksum manifest.

## Maintainer environment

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

Use `--skip-frontend` only immediately after building the production UI. The default builder performs the locked install and build. It stages the Python source, fixtures, precompiled UI, project license, font license and frontend notices, then builds the wheel from the sdist. Review the file lists for unexpected content. The ZIP should contain one root SKILL.md, LICENSE, six references and four examples. Its builder validates an independent extraction. The combined smoke check runs outside the repository in a disposable installation with no Node.js on PATH.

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

## Distribution

1. Verify PR checks at the exact release head, merge into main subject to repository rules, and wait for the main push workflow. Use a clean checkout of that verified merge commit to repeat the build and installation checks above.
2. Confirm the tag and release are unused. Create a draft GitHub pre-release titled **GraphGate 1.0 RC1**, targeting that SHA with tag `v1.0.0-rc.1`. Attach the wheel, Python sdist, skill ZIP and SHA256SUMS from the same build. Verify the licenses, release target and uploaded digests before publication. Keep the pre-release designation.
3. Verify the tag, unauthenticated downloads and checksums. Repeat the installed-wheel smoke check using the downloaded wheel and ZIP. Never move a published tag or silently replace its assets.
4. For the separate marketplace process, review the [listing](AGENSI_LISTING.md), [Agent Skills format](https://agentskills.io/specification), [ZIP rules](https://www.agensi.io/docs/packaging) and [listing terms](https://www.agensi.io/terms). Keep external links out of buyer-facing copy. Submit only with separate authorization.
