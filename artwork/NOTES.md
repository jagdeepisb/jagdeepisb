# The Forge of Possibility

A computational artwork for Jagdeep Singh's GitHub profile. The two plates are generated from the same visual language: warm paper or deep mineral ink, fine teal geometry, and a single warm metal accent. The opening plate uses real mathematical computations; the second is an editorial diagram of intellectual relationships.

## Five directions, considered before selection

![Five distinct composition studies, culminating in a branching probability lattice](../assets/studies.svg)

Each row is a distinct creative direction. Scores are editorial judgments on a 1 to 5 scale, not objective measurements. All ten criteria have equal weight. The thumbnail studies are original explorations of form; they are not final illustrations.

| Direction | Originality | Elegance | Depth | Subtlety | Symbolism | Math | Coherence | Emotion | GitHub fit | Memory | Total / 50 |
| :--- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Harmonic atlas | 4 | 5 | 4 | 5 | 3 | 5 | 3 | 5 | 5 | 4 | 43 |
| Frontier of choice | 4 | 5 | 5 | 5 | 3 | 4 | 4 | 3 | 5 | 4 | 42 |
| Digital archetype | 4 | 4 | 3 | 3 | 5 | 3 | 4 | 4 | 5 | 4 | 39 |
| Orbital confluence | 4 | 5 | 4 | 5 | 4 | 3 | 5 | 4 | 5 | 4 | 43 |
| **Forge of possibility** | **5** | **5** | **5** | **4** | **5** | **5** | **5** | **4** | **4** | **5** | **47** |

- **Harmonic atlas:** Lissajous curves at a 3:4 ratio create music-like symmetry. Evocative but insufficiently connected to decisions, constraints and uncertainty.
- **Frontier of choice:** A stylised family of trade-off curves and a highlighted frontier makes optimisation visually immediate. It risks becoming a familiar analytical chart.
- **Digital archetype:** A primitive pixel lattice fragments into finer marks. Strong mythic origin symbolism, but the pixel aesthetic could overwhelm the intellectual content.
- **Orbital confluence:** Six intellectual domains joined by chords. Beautiful and legible, but thematic connections alone are not a computational model. Retained as the secondary plate.
- **Forge of possibility:** A pixel origin gives rise to a recombining stochastic network, a genuine shortest-path calculation, and a harmonic projection of its terminal distribution. It integrates rather than juxtaposes the fields. Selected for the opening.

The scores reflect design intent, not proof of artistic excellence. The chosen synthesis still has trade-offs: the seed might be too subtle or too literal for different viewers, emotional impact is subjective, and GitHub's narrow mobile layout necessarily reduces the artwork.

## Plate 01: mathematics that determines the drawing

The picture contains eight layers (time indices 0 to 7), 36 nodes and 56 directed edges. From state `(i,j)`, the next state is either `(i+1,j)` or `(i+1,j+1)`. A stylised transition law, chosen for this artwork, assigns the latter probability

```text
p(i,j) = 0.5 + 0.12 sin((i+1) pi/4 + j pi/6)
```

with the other transition receiving `1-p(i,j)`. The initial mass is 1. Each node receives the sum of the masses transported along its incoming edges. Probability is conserved at every layer. Node radius and edge width grow with the square root of the corresponding mass or flow. The terminal labels are rounded percentages; they may not sum to exactly 100 after display rounding.

The gold line is a **least-cost feasible route**, not a forecast or a claim that a stochastic outcome can be controlled. For an edge ending at state `k` at time `i+1`, the invented, positive cost is

```text
target(i+1) = 0.5(i+1) + 0.7 sin((i+1) pi/3)
cost = 1 + 0.5(k - target(i+1))^2 - 0.15 log(edge_probability)
```

Dynamic programming finds the minimum accumulated cost from the origin to any terminal state. The generator independently enumerates all 128 possible paths and asserts agreement. These are illustrative units, not real venture probabilities, valuations, forecasts, or investment recommendations.

The harmonic trace at the bottom is derived from the terminal distribution, not added by eye. Group terminal masses by state index modulo three to obtain weights `a1, a2, a3`, which sum to one. Over a normalised interval `u` in [0,1], the three component waves and their sum are

```text
h_n(u) = a_n sin(2 pi * 3 * n * u), n = 1, 2, 3
H(u) = h_1(u) + h_2(u) + h_3(u)
```

The frequency ratios are 1:2:3, the first three harmonics. The plot is a mathematical waveform, not audio or a claim of musical composition. Its coefficients are calculated from the same uncertainty model as the lattice.

The root glyph is an original miniature hammer assembled from squares. It alludes to the profile icon described by the owner; it is not a copy of the avatar. The motif is deliberately confined to the origin, where it represents a tool and the seed of computation. The arcs around it suggest expanding possibility.

## Plate 02: confluence

The chord diagram uses six equally spaced nodes, with seven selected connections. The edges correspond exactly to the seven relationships in the profile's intersection list. They are conceptual, not measured correlations. The warm lines emphasise three links: mathematics and music; operations research and entrepreneurship; storytelling and valuation.

## Reproduction and upkeep

From the repository root, with Node.js installed:

```sh
node scripts/generate-art.cjs
node scripts/generate-art.cjs --check
```

The generator uses no network, dependencies, random numbers, fonts to download, credentials or private repository data. It produces both theme variants and the exploratory study sheet. Checks include conservation of probability, shortest-path agreement with exhaustive enumeration, and harmonic-weight normalisation. The second command also verifies byte-for-byte equality of each generated SVG with its committed file.

The README uses ordinary Markdown, GitHub's supported picture/source theme selection, relative SVG assets, fallback images, and meaningful alt text. The SVGs include intrinsic view boxes, title and description. Space Grotesk and DM Sans are requested through a fallback stack, not loaded externally; actual typography depends on the SVG renderer and fonts installed by the viewer. Native Markdown carries the substantive narrative and the seven relationships so the artwork is not the only source of meaning. No badges, external counters, tracking, scheduled jobs or GitHub Pages deployment are needed.

## Editorial provenance

The three featured projects were selected from public repositories whose README and root contents were reviewed. Their descriptions refer to the documented functionality, without claiming independently validated investment performance, successful fundraising or recorded songs. The public source links are in the profile. No private projects or content were included.
