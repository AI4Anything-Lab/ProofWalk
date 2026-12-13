# Contributing to ProofWalk

English and Chinese contributions are welcome. For a correction, include the shared step link, the wording or arrow in question, and the relevant pinned Lean lines. For a new walk, start with a question a reader could answer after five minutes.

## Local development

The website in `docs/` is ready to serve. Tests use Node.js 22 or later and Python 3.9 or later. Browser checks use Playwright and axe-core as development dependencies.

```sh
npm ci
npm test
npx playwright install chromium
npm run test:browser
npm start
```

The browser suite starts its own loopback server. Set `PW_BROWSER` to the executable path to use an installed Chromium. On a minimal Linux machine Playwright may need `npx playwright install --with-deps chromium`. For a manual preview, `npm start` serves [the library](http://127.0.0.1:8000/).

## Check or regenerate the data

The easiest way to check the atlas downloads just the Lean files in the manifest from the pinned GitHub and Gist revisions. This uses the public API without a token. Rate limits may apply.

```sh
python3 scripts/fetch_sources.py
python3 scripts/catalog.py --source-root .proofwalk-sources --check
python3 scripts/tours.py --source-root .proofwalk-sources --check
```

Omit `--check` to regenerate a file. The cache never overwrites a mismatched file. Use a fresh directory with `--destination` and pass that path to both generators if the revision changes. With all the relevant files already in `sources/`, use `npm run build:data` and `npm run check:sources`.

For a full upstream checkout use, for example, `git submodule update --init --depth 1 sources/pfr`. All the repositories together can require many gigabytes. Follow each upstream project's own toolchain instructions to check the proof.

## Improve a walk

1. Edit [content/tours.json](content/tours.json). Keep the existing proof and node IDs stable so shared links continue to work. Preserve the two-element English and Chinese arrays.
2. Give every step a short label, a formula, a concrete explanation and a reason the step matters. Include the exact inclusive, one-based line range for the pinned file. State assumptions and say where an auxiliary result enters the proof.
3. Order the nodes for linear reading. Draw each edge from a prerequisite to its consequence. Explain whether the branches are separate cases or simultaneous obligations. Use the `x` and `y` positions for desktop, and `compact` for a short label, formula and position on narrow screens. The last node should be reachable from all others.
4. Regenerate `docs/tours.js` with the command above, omitting `--check`. Check the new wording in both languages. Open Lean on each edited step and compare the linked lines.
5. Add one or more frames per node to [docs/derivations.js](docs/derivations.js). Keep the node order and existing frame numbers stable for shared links. Each bilingual question needs a reason and a line range inside its parent node. Label any extra discovery argument and explain what the Lean file actually does.
6. Draw the inference in [docs/proof-art.js](docs/proof-art.js). Keep trial calculations in [docs/reasoning.js](docs/reasoning.js) and initial inputs in [docs/proof-player.js](docs/proof-player.js). Let a reader vary an assumption or try a wrong move and see exactly where the argument stops.
7. Test the arithmetic independently in [tests/reasoning.test.cjs](tests/reasoning.test.cjs). Include failure cases. Add a browser check for the new interaction in [tests/browser.cjs](tests/browser.cjs). The suite traverses frames at three widths and compares each displayed Lean excerpt against its parent. Run both test suites, attach a screenshot for visual changes and mention any mathematical review still needed.

To add a walk for a catalog entry, copy an existing walk object and set `proof` to the entry ID. Implement its example in [docs/scenes.js](docs/scenes.js), put reusable calculations in [docs/core.js](docs/core.js), and test the arithmetic independently. Return a function that serializes the example inputs from the scene, validate that token in `exampleInputs`, and test that opening a shared link reproduces the result. Avoid implying that a finite experiment proves a general statement.

## Add a source

Check the upstream authorship and redistribution terms first. Record the upstream URL and full commit in [sources.lock.json](sources.lock.json) and keep the submodule gitlink consistent. Add a row to [scripts/catalog.tsv](scripts/catalog.tsv) with repository key, file path, declaration name, English and Chinese field, title, and introduction. Use an existing row as the column template.

Confirm the exact file at the pinned commit. Compute its SHA-256 from the original bytes and include it with the commit in [content/source-hashes.json](content/source-hashes.json). Review the source and regenerated diff before accepting a new hash. Rebuild the data and check the source URL, particularly if introducing another host or Gist.

## Release assets

`node scripts/preview.cjs` uses Chromium and Python Pillow to capture the README walkthrough, Chinese screenshot and social card. Make sure the system has Chinese and mathematical glyphs. Inspect images after regeneration. To export the 18-second portrait videos, install FFmpeg with libx264 and AAC support, or point `FFMPEG` at the executable. The commands use the same browser as the tests. These tools and Pillow are only required for preparing media.

```sh
node scripts/reel.cjs ProofWalk-zh.mp4 zh
node scripts/reel.cjs ProofWalk-en.mp4 en
node scripts/proof-reel.cjs ProofWalk-proof-zh.mp4 zh
node scripts/proof-reel.cjs ProofWalk-proof-en.mp4 en
```

The first pair follows the opening mathematical scenes. The second pair captures the interactive Erdős proof, including factor cancellation, the backwards derivation of `c`, and both solution checks. `node scripts/preview.cjs` also refreshes the README walkthrough, screenshots and social preview card.

[The shared timeline](docs/film.js) controls the captions and mathematical inputs. [The score](scripts/score.cjs) synthesizes the stereo audio locally. Review the two language versions at the scene cuts and check that **Explore** in the live demo reproduces each example.

The website runs from `docs/` on GitHub Pages and requires no bundler. CI runs tests on pushes and pull requests. A manual run of **ProofWalk checks** also fetches and checks the pinned files.

Build a local archive with `python3 scripts/offline.py`. Extract the ZIP and open `ProofWalk/index.html`. It contains the static reader, archive pages, source pins and third-party notices. Review the [upstream terms](docs/notices/index.html) before public distribution.
