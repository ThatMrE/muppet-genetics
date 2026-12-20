# muppet-genetics

A speculative, tongue-in-cheek study of Muppet genetics: what if Jim Henson's puppets really did inherit their traits? An unofficial fan project for fun and learning. It is not affiliated with or endorsed by The Muppets Studio, Disney, Sesame Workshop or The Jim Henson Company. All character names belong to their owners.

## What's here

| Folder | What it is |
| --- | --- |
| [`genetics-overview/`](genetics-overview/) | One-page field guide: phylogeny tree, how heredity works, founders, performer germlines, 27 bloodline cards (Muppet Show, Sesame Street, Fraggle Rock, Dark Crystal, Labyrinth, Muppet Babies), couplings, a Kermit × Miss Piggy XY cross, a cross lab, evolution forecasts, a 2D creature creator with breeding, a 2026 census, and a quiz. |
| [`felt-genome-lab/`](felt-genome-lab/) | **Felt Genome Lab**, a 3D creature creator built with Three.js. Live at https://felt-genome-lab.netlify.app |

Both are static pages with no build step. Open `genetics-overview/index.html` directly. Felt Genome Lab uses ES modules, so serve it from a local server:

```bash
python3 -m http.server --directory felt-genome-lab 8000
```

## Felt Genome Lab

- **Build:** start from a founder (Kermit, Cookie, Gobo, Skeksis, Big Bird), then choose head, colour, covering, eyes, nose, mouth, topper, body plan and temperament.
- **Render:** Three.js 0.170 (loaded from jsDelivr). Felt uses a physical material with sheen. Fleece, shag and feathers use shell-texture fur. The mouth is a hinged jaw that talks.
- **Genetic profile:** generated in the browser from the 9-digit genome key, so the same creature always gets the same report. It covers ancestry across six gene pools, haplogroups, chromosome painting, genotypes, closest canon relatives, and care notes.
- **Breeding pen:** save two creatures as parents and breed them. Every gene has two alleles, and each parent passes one at random. Founder alleles dominate later ones, any temperament masks the recessive sincerity allele (`SINC-r`), and colour shows incomplete dominance (the pigments blend). Each passed allele has an 8% chance to mutate. Each litter shows a temperament Punnett square plus a per-gene table of which allele came from which parent, the odds, and why the child's trait showed up. Children keep their real genotypes and pedigree, so you can breed across generations.
- **Share:** the URL hash holds the creature (`#g=` phenotype, `&a=` the 18-digit genotype, `&p=` the parents).

### Files

- `profile.js`: gene pool data, the profile generator, and the inheritance engine (`breed`, `dom`, `express`).
- `app.js`: the Three.js scene, the creature builder, the UI, and the breeding pen.
- `netlify.toml`: static publish settings and security headers.

### Deploying

GitHub Actions deploys the site (`.github/workflows/deploy-felt-genome-lab.yml`). Every push to `main` that changes `felt-genome-lab/` publishes the folder as is to Netlify production with the Netlify CLI, and you can also start a deploy by hand from the Actions tab. There's no build step.

The workflow needs one repository secret, `NETLIFY_AUTH_TOKEN`: a Netlify personal access token (Netlify: User settings → Applications → Personal access tokens). The site ID is set in the workflow and isn't secret.

## Why Three.js

Three.js is a lean renderer that suits procedural characters built from primitives. Babylon.js comes with a fur material and physics, but a single creature on a turntable doesn't need them. Shell texturing is the standard real-time fur technique ([fur-threejs](https://piellardj.github.io/fur-threejs/readme)). Metaball bodies (MarchingCubes) were considered, but they slow down past about 10 balls.
