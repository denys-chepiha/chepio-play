# Chepio Play

Chepio Play is a collection of browser games. Its first game, **Hospital · Маленький доктор**, is a Russian-language, touch-first hospital game for children aged four to five. [Open the game library](https://chepio-play.vercel.app/)

## Open the library

Open the site root to see the Chepio Play game library. Hover over Hospital to flip its card, tap the cover on a touchscreen, or activate **Об игре** with the keyboard. The back shows a description and four screenshots captured during a shift. Use the arrows, swipe across the picture, or pause the slideshow to look closer. **Играть** at the bottom of either face opens Hospital at `/games/hospital/`.

The second card opens **Армагеддон · Линия прибоя**, a side-view belt-scrolling shooter. Launch a mission from the squad menu to hear the commander's briefing over the sea. Jump from the helicopter, swim ashore and destroy the radio tower so the allied fleet can land. Play solo, share a split screen with up to three teammates, or invite friends to an online room with a six-character code. The gallery shows the beach and two independent local cameras. [Mission, controls and hosting](docs/armageddon.md)

Choose **Играть** in Hospital, name the doctor and choose a portrait. On later visits, choose an existing card, use its pencil to rename the doctor or create another. Profiles and scores persist in this browser on this origin.

Every patient arrives by ambulance at first-floor reception. Follow the stretcher or use the nursing station to find a ringing ward. Children stay in room 501 in pediatrics. Inside the ward, touch a patient to see their request on the left and the doctor's open bag on the right. Drag the matching picture to the highlighted body part. Give a drink at the mouth or place a plaster on a knee, elbow or hand. Touch the door at the right edge of the room to return to the corridor.

Each completed request earns ten points. Five minutes of play cover the shift from 08:00 to 18:00. The map in the upper-right corner shows the doctor's floor and the lift car. When a stretcher has the lift, the stairwell door leads to an adjacent floor.

To install on an 11-inch iPad, open the library in Safari and select **Share → Add to Home Screen**. Enable **Open as Web App** when offered. The Chepio Play icon launches the library in its own window. After its first online download completes, the library, preview and game work offline. Inside Hospital, the expand button requests fullscreen where the browser supports it. [Apple's iPad guide](https://support.apple.com/en-ca/guide/ipad/ipad8f1f7a29/ipados)

The app checks for updates on launch and when it returns to the foreground. An open shift or profile form keeps its current version until the player returns to the menu. If an earlier installation keeps showing the old inventory, open the update link while online. It checks the published revision and opens Hospital on the same origin with the saved doctors. [Update and open Hospital](https://chepio-play.vercel.app/update/#hospital)

## Run locally

Use Node.js 22.13 or later and pnpm 11.25.0. From the repository root, run the following commands.

```sh
pnpm install --frozen-lockfile
pnpm dev
```

The dev server prints its local and network addresses. Run the tests and preview the production build with the following commands.

```sh
pnpm test
pnpm build
pnpm preview
```

The preview serves only `dist/`, defaults to port 4173, and prints the address to open from the same Wi-Fi network. Set `PORT` to choose another port. `localhost` supports offline testing on the development computer. A plain HTTP LAN connection supports online play.

## Project layout

| Path | Purpose |
| --- | --- |
| `index.html`, `platform/` | Library, shared game card, installation and root offline worker |
| `Games/Hospital/` | Hospital entry, simulation, profiles, interactive care, UI and rules tests |
| `Games/Hospital/game.js`, `Games/Hospital/previews/` | Card description, cover, facts and screenshots of the running game |
| `Games/Armageddon/` | Island mission, fighter animations, library card, room server and tests |
| `public/icons/`, `public/manifest.webmanifest` | Home Screen icon family and shared app identity |
| `public/games/hospital/art/` | Department scenery, characters, animation sheets and transport art |
| `scripts/buildCollection.mjs` | Generate a versioned offline pack from the finished library and games |
| `scripts/serve.mjs` | Serve the built collection for desktop and tablet testing |
| `docs/hospital.md` | Hospital floor plan, care catalogue and game rules |
| `docs/decisions/` | Technical decisions and their consequences |

To announce a game, create `Games/<Name>/game.js` with its `name`, `subtitle`, `cover` and `description`. The card appears after the playable games and shows its cover on the back until screenshots are available. Add captures to the `screenshots` array following Hospital's example.

Add `index.html` to the same folder when the game is ready to play. The library enables **Играть** and the build publishes the entry under its lowercase folder name, so `Games/Hospital/` opens at `/games/hospital/`. Assets can live with the game's modules. Use `public/games/<id>/` for files that need stable public URLs, such as Hospital's runtime art and audio. Each game owns its storage keys and shares the collection's installation.

## Hosting

The Vercel project uses the repository root and serves `dist/` after `pnpm run build`. The output also works on a static HTTPS host mounted under a path prefix. The checked-in Vercel upload allowlist includes the build inputs. [Vercel build configuration](https://vercel.com/docs/builds/configure-a-build)

The local development and preview servers both host Armageddon rooms. A static Vercel build needs the address of a running room Worker for online co-op. The separate Cloudflare build serves Armageddon and its rooms on one origin. [Armageddon hosting](docs/armageddon.md#hosting)
