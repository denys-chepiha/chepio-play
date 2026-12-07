# Chepio Play

Chepio Play is a collection of browser games. Its first game, **Hospital · Маленький доктор**, is a Russian-language, touch-first hospital game for children aged four to five.

## Play Hospital

Open the site root or `/games/hospital/`. Choose **Играть**, enter the doctor's name, and choose a portrait. On later visits, select a saved doctor, use the pencil to rename one, or create another. Cards and scores belong to this browser and origin.

Touch a ringing ward door, then a patient. Match the pictured tool to the request. The nurse's desk shows calls on all five floors. The lift connects all floors, and a stairwell door takes the doctor one floor at a time. Ten stars go to the doctor for each completed request. A five-minute shift covers 08:00–18:00.

For an 11-inch iPad, use the expand button in the header or launch the website as a Home Screen app. In Safari, use **Share → Add to Home Screen**, then enable **Open as Web App** when offered. Once the first online installation finishes, a shift works offline. HTTPS enables the service worker on the tablet. [Apple's iPad guide](https://support.apple.com/en-ca/guide/ipad/ipad8f1f7a29/ipados)

## Run locally

Use Node.js 22.12 or later and pnpm 11.25.0. From the repository root, run the following commands.

```sh
pnpm install --frozen-lockfile
pnpm dev
```

The dev server prints its local and network addresses. For the production build and the offline worker, run:

```sh
pnpm test
pnpm build
pnpm preview
```

The preview serves only `dist/`, defaults to port 4173, and prints the address to open from the same Wi-Fi network. Set `PORT` to choose another port. `localhost` supports offline testing on the development computer. A plain HTTP LAN connection supports online play.

## Project layout

| Path | Purpose |
| --- | --- |
| `index.html` | Collection entrance pointing to the first game |
| `games/hospital/` | Hospital's entry, simulation, UI, artwork, offline worker and rules tests |
| `scripts/buildCollection.mjs` | Generate a content-versioned offline pack and copy the collection entrance |
| `scripts/serve.mjs` | Serve the built collection for desktop and tablet testing |
| `docs/hospital.md` | Hospital floor plan, care catalogue and game rules |
| `docs/decisions/` | Technical decisions and their consequences |

Each future game can own its own route, assets, manifest and storage keys under `games/`. Hospital uses Vite for development and bundling. Its browser code uses standard DOM, CSS, Web Audio, Web Storage, Cache Storage and service worker APIs. The application has no server-side account system.

## Hosting

The Vercel project uses the repository root and serves `dist/` after `pnpm run build`. The output also works on a static HTTPS host mounted under a path prefix. The checked-in Vercel upload allowlist includes the build inputs. [Vercel build configuration](https://vercel.com/docs/builds/configure-a-build)
