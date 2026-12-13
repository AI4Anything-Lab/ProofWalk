# What an arrow means

## Three kinds of evidence

| View                          | Input                                                        | Interpretation                                                                                                                               |
| ----------------------------- | ------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------- |
| Guided walk                   | [Bilingual steps](content/tours.json) and pinned line ranges | An authored reading order and argument. Each step opens the corresponding excerpt.                                                           |
| Source map                    | [Textual indexer](scripts/catalog.py)                        | A solid arrow goes from an earlier same-file name to a declaration mentioning it. A dashed arrow means the containing file imports a module. |
| Critical-line module explorer | [Local import tree](docs/critical-map.js)                    | One shortest import path per local module from `New.Reduction.OneSidedBound`. Arrows point from imported module to importer.                 |

The indexer masks strings and nested comments, scans a subset of top-level declaration forms and follows earlier names transitively. Its declaration boundaries are heuristic. It can miss notation, generated declarations and implicit arguments, or match shadowed names. Imports are attached to the selected root for navigation. They do not imply that every imported theorem is used. Excerpts are limited to 64 lines in source maps. The guided walks display their specified ranges. All line numbers refer to the pinned file.

Dense source maps group the incoming and outgoing edges of the selected node on separate pages, with at most four links per page. Switching to the complete map shows all indexed connections. SVG export uses the displayed page or full map.

The module explorer contains 801 local modules. Its tree omits alternative paths, external packages and tactic states. It is an existing snapshot, separate from the two excerpt generators. The shortest-path data needs a separate review if the upstream revision changes.

## How to read a visual proof

A graph node can contain several [authored frames](docs/derivations.js). Each frame asks one question and links to an inclusive line range within the pinned node. The [player](docs/proof-player.js) slices that excerpt locally. The diagrams explain mathematical implications and sometimes supply intermediate algebra that the Lean file omits. They do not show the tactic state of a running Lean session.

- **Erdős #397.** Put `d = (2a+1)²`. Subtracting the denominator of the simplified ratio from its numerator gives `(4d−1)(c+1) − d(4c+2) = 2d−1−c`. Solving backwards explains how one could find the construction. The source defines `c` on line 41 and checks the substitution on lines 69–71. The two bar lengths show the last two units of the scale, with their baseline printed below. Trying `a = 1` and increasing `c` by one expose different failures of the conjunction on lines 78–80.
- **Critical line.** The draggable points illustrate the map `s ↦ 1−s` at a fixed imaginary height and its negative. The later number lines show constraints on real parts. Trial positions run from 0 to 1 in hundredths. The proof uses both full half-lines. Removing `h` suppresses both deductions that use it. Passing a test does not certify the existence of a zero at that location.
- **PFR.** The finite examples use `H = span(A)` in F₂⁴. A selected vector stays fixed while changing the subgroup changes its coset. The two tests on `q` control different quantities. The upper bound limits the size of a piece and the strict lower bound limits the number of shifts. The translation example tracks `v = 0001` through `t + (r + v) = (t + r) + v`. The symbolic argument starts with the cover supplied by `PFR_conjecture_aux` and splits at line 294. The examples do not construct that auxiliary theorem's output.

The [finite calculations](docs/reasoning.js) and their [independent checks](tests/reasoning.test.cjs) help test the pictures. A finite example by itself cannot establish a universal claim. **Share step** includes the chapter and one-based frame number, omitting the first frame's default value. It also serializes only that frame's relevant, validated trial values. The separate **Share this example** control sends inputs for the numerical or combinatorial experiment below the proof map.

## What moves in the opening scenes

The live introduction and the exported videos sample [one timeline](docs/film.js). The [canvas renderer](docs/plots.js) uses the same [numerical routines](docs/geometry.js) in the interactive scenes. The stars, pulses, gradients and moving lights are decorative. The videos have an original synthesized score.

- **Zeta landscape.** The surface covers −1.5 ≤ σ ≤ 2.5 and 10 ≤ t ≤ 35. Each of 81 rows samples 251 evenly spaced ordinates plus five approximate known zero ordinates. Euler–Maclaurin summation with N = 32 and corrections through B₁₂ estimates r = |ζ(σ + it)|. The plotted height is `268 log(1 + 2/(0.47 + r)) / log(1 + 2/0.47)`. The gold curve fixes σ at ½. The marker evaluates the selected t directly. Numbers on screen are rounded independently. The [spot checks](tests/geometry.test.cjs) supply no uniform error bound or certified root enclosure. This picture cannot establish the Riemann hypothesis.
- **Prime factors.** For 2 ≤ a ≤ 8, Legendre’s formula gives the multiplicity of each prime in each of the six central binomial coefficients. A thread matches one copy on each side. The pairing order is arbitrary. Increasing the last index on both sides exposes unmatched copies in red. The tests reconstruct all six integers from the endpoints and compare with a separate BigInt calculation.
- **Four-dimensional cube.** A vertex is a four-bit vector. Hexadecimal buttons encode the same vectors in one character. The 32 edges connect vectors differing in one bit. We rotate the cube in four dimensions and project onto the screen. Overlapping labels may be suppressed. The buttons always expose the full set. Pairwise XOR gives A + A exactly and K = |A + A| / |A|. The initial example includes zero, so A is contained in A + A. This inclusion need not hold after editing A.

## Where each guided walk stops

- [Critical line, lines 47–65](https://github.com/lsernau/grh-lean/blob/72fead102f663d5c7a407964a13dc0cf9d977207/grh/src/New/Main.lean#L47-L65) uses the [hypothesis introduced on lines 21–23](https://github.com/lsernau/grh-lean/blob/72fead102f663d5c7a407964a13dc0cf9d977207/grh/src/New/Main.lean#L21-L23). The reflection experiment inside the reader moves a hypothetical point. It neither evaluates the zeta function nor establishes the hypothesis.
- [Erdős #397, lines 41–102](https://gist.github.com/40d68cfa9de9f43eece07ff4fdc3b0ef/0ce5a3ce059ace0d496cb3f9a749647430028fc4#file-397-lean-L41-L102) formalizes a supplied construction. The file credits Aristotle for the formalization. Two products are computed independently with BigInt. The proof combines distinct indices, equal products and recovery of the parameter. The optional perturbation is a teaching example.
- [Polynomial Freiman–Ruzsa, lines 261–337](https://github.com/teorth/pfr/blob/33488bffbe72da5f8939701e89d1ccc0d6954ce6/PFR/Main.lean#L261-L337) uses the community project's auxiliary covering theorem. The small-subspace branch finishes at line 302. The remaining calculation treats the refined cover in the large-subspace branch. The finite XOR grid starts with the span of the selected vectors, then takes a subspace of the largest power-of-two size at most |A|. The rows show a partition into cosets. This example illustrates the cost of resizing. The argument in Lean needs its own starting cover and quantitative estimates.

## Provenance and verification

See [upstream credits, license texts and notices](docs/notices/index.html). The original RH snapshot does not have a root license, and no separate license was identified for the Erdős solution Gist. Confirm permission for those excerpts before redistribution.

[The lockfile](sources.lock.json) records each upstream URL and commit. [The hash manifest](content/source-hashes.json) covers the complete bytes of each indexed file. The generators reject mismatches, extract line ranges, and can compare their output to committed data. A passing check confirms consistency with those files. It leaves the correctness of explanations, the formal theorem's scope, upstream builds, axioms and any open-problem claims for separate review.

The collection draws on submissions, community formalizations and research repositories. Follow each entry's revision link for its original authors, context, license and build instructions. Excerpts, submodules and papers remain subject to their respective terms. This repository does not grant new rights over those materials.

## Local state

The reader uses local storage for language, bookmarks, visited steps and the last selection, when available. There is no account or analytics service. A shared URL contains the entry, view, step, tab and language. A visual-proof link can also encode that frame's validated trial inputs, such as a parameter, a hypothetical real part, a coset width or a representative. A link from **Share this example** encodes the separate experiment inputs. The home page link button records the scene and its inputs, using t for the numerical zeta view. It omits camera motion and playback position. The page recalculates the results when it opens. History and bookmarks stay on the device. When running from a local file, Share uses the canonical GitHub Pages origin. The early Chinese interfaces are preserved in [the archive](docs/archive/index.html).
