# Chepio Play

Chepio Play is a collection of browser games. Its first game, **Hospital · Маленький доктор**, is a Russian-language, touch-first hospital game for children aged four to five. [Open the game library](https://chepio-play.vercel.app/)

## Open the library

Open the site root to see the Chepio Play game library. Hover over the Hospital card, hold a finger on its picture, or press **Демо** to preview a walk through the hospital, a patient visit and the ambulance. **Об игре** opens a description. **Играть** opens Hospital at `/games/hospital/`.

Choose **Играть** in Hospital, name the doctor and choose a portrait. On later visits, choose an existing card, use its pencil to rename the doctor or create another. Profiles and scores persist in this browser on this origin.

Touch a ringing ward door and then a patient. Look at the picture above their head, open the doctor's bag and drag the item to the indicated body part. A drink goes to the mouth. A plaster can go on a knee, elbow or hand. Each completed request earns ten stars. Five minutes of play cover the shift from 08:00 to 18:00. The nurse's desk shows calls on all five floors. A stairwell door leads to an adjacent floor while the lift is busy.

To install on an 11-inch iPad, open the library in Safari and select **Share → Add to Home Screen**. Enable **Open as Web App** when offered. The Chepio Play icon launches the library in its own window. After its first online download completes, the library, preview and game work offline. Inside Hospital, the expand button requests fullscreen where the browser supports it. [Apple's iPad guide](https://support.apple.com/en-ca/guide/ipad/ipad8f1f7a29/ipados)

## Run locally

Use Node.js 22.13 or later and pnpm 11.25.0. From the repository root, run the following commands.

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
| `index.html`, `platform/` | Library, game registry, previews, installation and root offline worker |
| `games/hospital/` | Hospital entry, simulation, profiles, interactive care, UI and rules tests |
| `public/icons/`, `public/manifest.webmanifest` | Home Screen icon family and shared app identity |
| `public/games/hospital/art/` | Department scenery, characters, animation sheets and transport art |
| `scripts/buildCollection.mjs` | Generate a versioned offline pack from the finished library and games |
| `scripts/serve.mjs` | Serve the built collection for desktop and tablet testing |
| `docs/hospital.md` | Hospital floor plan, care catalogue and game rules |
| `docs/decisions/` | Technical decisions and their consequences |

Each game has its own route, assets and storage keys. To add a game, register its card and preview in `platform/games.js`, add its HTML entry to the Vite inputs, and place the game's static art under `public/games/<id>/`. The library provides one installation identity. Hospital uses standard DOM, CSS, Web Audio and Web Storage APIs.

## Hosting

The Vercel project uses the repository root and serves `dist/` after `pnpm run build`. The output also works on a static HTTPS host mounted under a path prefix. The checked-in Vercel upload allowlist includes the build inputs. [Vercel build configuration](https://vercel.com/docs/builds/configure-a-build)
