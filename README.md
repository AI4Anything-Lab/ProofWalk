# ProofWalk

An English and Chinese proof atlas for people who read code. Open a result, inspect its mathematical scope, and follow a declaration back to the exact Lean source revision.

[Browse ProofWalk](https://ai4anything-lab.github.io/ProofWalk/)

## Collection

Fourteen reading entries use twelve pinned upstream repositories. PFR and sphere eversion are community formalizations. The catalog includes both AI-assisted submissions and human-led work. Statements describe upstream claims and their assumptions. The website does not perform kernel verification.

The source map extracts earlier same-file declaration names mentioned in the selected source and the module imports of that file. This textual view is not an elaborated term dependency graph. The critical-line walkthrough links its six steps to the closing symmetry argument. The archive preserves the earlier Chinese interfaces.

## Use locally

Open `docs/index.html` directly or run `python3 -m http.server --directory docs`. The prebuilt site needs no submodules. To download an upstream checkout, run for example:

    git submodule update --init --depth 1 sources/pfr

All sources together can require many gigabytes. With all submodules initialized, run `python3 scripts/catalog.py` to regenerate the Lean excerpts. Exact revisions are listed in `sources.lock.json`. Upstream source files and papers retain their original attribution and licenses.
