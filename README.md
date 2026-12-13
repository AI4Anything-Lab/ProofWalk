# ProofWalk

**One equality. Infinitely many solutions. Why?** Cancel factors, derive a construction and try breaking one condition at a time. Three walks unpack proofs in 36 visual steps, each with an English and Chinese explanation and a related Lean excerpt.

[Open ProofWalk](https://ai4anything-lab.github.io/ProofWalk/) · [中文介绍](README.zh-CN.md) · [Add a walk](CONTRIBUTING.md) · [How the maps work](METHODOLOGY.md)

[![ProofWalk moves from a zeta landscape to a cube and prime factor pairs, then cancels factors and tests a proof against Lean source.](docs/assets/walk.gif)](https://ai4anything-lab.github.io/ProofWalk/#erdos-397-infinite_solutions?node=identity&lang=en&frame=4)

## Where did 49 come from?

Write $B(n)=\binom{2n}{n}$. How can two products agree when all six indices differ?

$$B(2)\,B(6)\,B(49) = B(3)\,B(4)\,B(50)$$

1. [Cancel across fractions](https://ai4anything-lab.github.io/ProofWalk/#erdos-397-infinite_solutions?node=identity&lang=en&frame=4). Try `2a+1`. Why does it appear twice without cancelling?
2. [Treat the last index as unknown](https://ai4anything-lab.github.io/ProofWalk/#erdos-397-infinite_solutions?node=identity&lang=en&frame=5). Subtract the denominator from the numerator. The two $4dc$ terms cancel, leaving $2d-1-c$. When $a=2$, we get $d=(2a+1)^2=25$, so $c=49$. This backwards calculation explains the choice. The Lean file checks it by substitution.
3. [Separate the two requirements](https://ai4anything-lab.github.io/ProofWalk/#erdos-397-infinite_solutions?node=valid&lang=en). With `a = 1` the products agree but two indices collide. Try `c ↦ c+1`. Which requirement fails now? Continue two more frames to see how recovering the parameter yields infinitely many different solutions.

## Try two more arguments

| Walk                                                   | What to look for                                                                                                                                                                                                                                                                                                                                                                                                                    |
| ------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Conditional critical-line lemma · 9 frames             | [Drag either point](https://ai4anything-lab.github.io/ProofWalk/#riemann-short-New.zeta_zeros_on_line?node=reflect&lang=en&frame=2) and watch the midpoint. At the [intersection of the half-lines](https://ai4anything-lab.github.io/ProofWalk/#riemann-short-New.zeta_zeros_on_line?node=finish&lang=en), remove `h`. Which constraints vanish? The lemma assumes nonvanishing to the right of ½ and leaves that hypothesis open. |
| Polynomial Freiman–Ruzsa covering argument · 13 frames | [Pick a vector and change the coset size](https://ai4anything-lab.github.io/ProofWalk/#pfr-PFR_conjecture?node=shrink&lang=en). For $m=5$, why is 2 too small and 8 too large? Continue to see why regrouping preserves the cover. This walk takes the auxiliary covering theorem as an input.                                                                                                                                      |

The [collection](https://ai4anything-lab.github.io/ProofWalk/#collection?lang=en) has **14 entries from 12 pinned upstream repositories**. All have source maps. Three have visual proofs, including all 14 frames of the [Erdős #397 construction](https://ai4anything-lab.github.io/ProofWalk/#erdos-397-infinite_solutions?node=parameter&lang=en).

In a visual proof, use `←` and `→` to move by frame and `L` for the related Lean lines. **Share this step** saves the reading position, language and relevant trial inputs. Friends open the same frame with your experiment restored. **Share this example** in the separate experiment below the map saves that scene's inputs. Select a map node to see its dependencies or download the graph as SVG.

## Take over the 18-second demo

Select **18s demo** on the homepage. Pause at any point and choose **Explore** to keep the exact inputs and camera. Or jump straight into one of these moments.

| Time    | Try it                                                                                                                                                                 |
| ------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------- | ------- |
| 0–6 s   | [Chase a peak](https://ai4anything-lab.github.io/ProofWalk/#library?lang=en&scene=critical&example=t20). Move along the gold line and watch the numerical value of $   | ζ(½+it) | $ drop. |
| 6–12 s  | [Find the broken pairs](https://ai4anything-lab.github.io/ProofWalk/#library?lang=en&scene=erdos&example=a4-1). Select **Restore**. Why do all the red tips disappear? |
| 12–18 s | [Shrink the sumset](https://ai4anything-lab.github.io/ProofWalk/#library?lang=en&scene=pfr&example=set-012348). Deselect 8, then 4, and watch 13 sums become 4.        |

The link icon copies a replayable experiment. The download icon saves a **1920 × 1080 PNG** with your result. Use presentation mode for a talk, or choose **Walk the proof** to see the argument and its assumptions.

## Run locally

Open [docs/index.html](docs/index.html) directly, or serve the static files.

```sh
git clone https://github.com/AI4Anything-Lab/ProofWalk.git
cd ProofWalk
python3 -m http.server 8000 --bind 127.0.0.1 --directory docs
```

Visit [localhost:8000](http://127.0.0.1:8000/). The prebuilt reader works offline, with no install, submodules, Lean toolchain or external assets. Following an upstream link needs a connection. When opened from disk, Share copies a GitHub Pages link so your local file path stays private.

## What the maps establish

The guided walks are authored explanations with pinned source spans. The generated source maps trace earlier same-file names and file imports using text matching. They can miss dependencies and include unrelated names. ProofWalk has not independently rebuilt the upstream projects or audited their axioms. In particular, the critical-line walk **assumes** nonvanishing to the right of ½, away from poles. It only covers the final implication.

Read [methods, provenance and limitations](METHODOLOGY.md) for the distinction between a walk, a source reference and a Lean verification result. The collection includes community-led work and AI-assisted submissions. See [upstream credits and notices](docs/notices/index.html) for source-specific terms and permissions that need confirmation.

## Contribute

A good first contribution is a clearer explanation of one arrow. [Report a correction or propose a walk](https://github.com/AI4Anything-Lab/ProofWalk/issues/new/choose) in English or Chinese. Include a link to the step and the line of Lean you are reading.

The [contributor guide](CONTRIBUTING.md) covers tests, selective source downloads and adding a new walk. Future work includes recording elaborated Lean dependencies alongside textual references, adding build and axiom reports tied to each pin, and expanding the guided collection.
