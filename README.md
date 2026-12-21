# muppet-genetics

A speculative, tongue-in-cheek study of Muppet genetics: what if Jim Henson's puppets really did inherit their traits? An unofficial fan project for fun and learning. It is not affiliated with or endorsed by The Muppets Studio, Disney, Sesame Workshop or The Jim Henson Company. All character names belong to their owners.

Licensed under the [MIT License](LICENSE).

## What's here

Everything lives in `site/` and is live at https://muppet-genetics.netlify.app:

| Page | Path | What it is |
| --- | --- | --- |
| **Home** | `site/index.html` → `/` | Landing page linking the lab and the field guide. It also forwards old `/#g=…` share links to the lab. |
| **3D lab** | `site/lab/index.html` → `/lab/` | Muppet Genomics Lab, a 3D creature creator built with Three.js, with a genetic profile and a breeding pen. |
| **Field guide** | `site/field-guide/index.html` → `/field-guide/` | One-page guide: phylogeny tree, how heredity works, founders, performer germlines, 27 bloodline cards (Muppet Show, Sesame Street, Fraggle Rock, Dark Crystal, Labyrinth, Muppet Babies), couplings, a Kermit × Miss Piggy XY cross, a cross lab, evolution forecasts, a 2D creator with breeding, a 2026 census, and a quiz. |

The pages link to each other, and `site/img/` holds the home page thumbnails. They're static, with no build step. The lab uses ES modules, so preview the site from a local server:

```bash
python3 -m http.server --directory site 8000
```

## Muppet Genomics Lab

- **Build:** start from a founder (Kermit, Cookie, Gobo, Skeksis, Big Bird), then choose head, colour, covering, eyes, nose, mouth, topper, body plan and temperament.
- **Render:** Three.js 0.170 (loaded from jsDelivr). Felt uses a physical material with sheen. Fleece, shag and feathers use shell-texture fur. The mouth is a hinged jaw that talks.
- **Genetic profile:** generated in the browser from the 9-digit genome key, so the same creature always gets the same report. It covers ancestry across six gene pools, haplogroups, chromosome painting, genotypes, closest canon relatives, and care notes.
- **Breeding pen:** save two creatures as parents and breed them. Every gene has two alleles, and each parent passes one at random. Founder alleles dominate later ones, any temperament masks the recessive sincerity allele (`SINC-r`), and colour shows incomplete dominance (the pigments blend). Each passed allele has an 8% chance to mutate. Each litter shows a temperament Punnett square plus a per-gene table of which allele came from which parent, the odds, and why the child's trait showed up. Children keep their real genotypes and pedigree, so you can breed across generations.
- **Phones:** on small screens the 3D stage stays pinned at the top while you scroll through the traits, so every change is visible. Touch devices render at lower pixel density with fewer fur layers and smaller shadows, and the 3D view pauses when it's off screen or the tab is hidden.
- **Share:** the URL hash holds the creature (`#g=` phenotype, `&a=` the 18-digit genotype, `&p=` the parents).

### Files (in `site/lab/`)

- `profile.js`: gene pool data, the profile generator, and the inheritance engine (`breed`, `dom`, `express`).
- `app.js`: the Three.js scene, the creature builder, the UI, and the breeding pen.

### Deploying

The Netlify site is linked to this repo, so every push to `main` redeploys https://muppet-genetics.netlify.app, and pull requests get deploy previews. The root `netlify.toml` publishes `site/` as is (there's no build step) and sets the security headers.

## Why Three.js

Three.js is a lean renderer that suits procedural characters built from primitives. Babylon.js comes with a fur material and physics, but a single creature on a turntable doesn't need them. Shell texturing is the standard real-time fur technique ([fur-threejs](https://piellardj.github.io/fur-threejs/readme)). Metaball bodies (MarchingCubes) were considered, but they slow down past about 10 balls.
