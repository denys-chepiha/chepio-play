# 0001 · A self-contained browser game for iPad

**Status** Implemented, 2026-12-07.

## Context

Hospital needs a preschool-friendly touchscreen interface, twenty beds, several moving sprites, persistent names and a short timed shift. The collection needs an independent installation identity and cache for each game. A browser tab must survive an update long enough to finish the current shift.

## Decision

Use browser ES modules, generated WebP scenery and PNG installation icons. Vite 7.3.8 bundles the browser code. A Rust/WASM simulation would add a compiler toolchain and a JavaScript bridge for a small amount of timer arithmetic. Plain JavaScript keeps that work in one process. Its runtime validation and timing risks are covered by explicit action guards and deterministic state tests.

`Shift.js` owns deadlines, score, floor travel and the shared lift queue. It accepts a random function and elapsed seconds and has no browser I/O. `catalog.js` owns departments, calls and tools. `HospitalGame.js` maps model events to the room, modal, HUD and transport animation. `profiles.js` owns versioned local storage. The UI escapes all persisted names before rendering.

Generate one precache file list and revision from each finished build using Node's standard library. The service worker installs a complete new cache under the game's scope, waits for existing clients to close, and removes only older revisions of that scope. Failed downloads reject the installation. Profiles are separate from cache revisions. Secure-context browsers can relaunch and play offline after the first online installation.

## Consequences

The release is a static directory and includes all art and interface code. The browser does not download fonts, libraries or sound files from third parties. The single build-time dependency is Vite, distributed under MIT. The locked development tree reports MIT, ISC, BSD-2-Clause and BSD-3-Clause. There are no third-party runtime packages in the shipped game. The build toolchain stays on the developer or build machine. [Vite license](https://github.com/vitejs/vite/blob/v7.3.8/packages/vite/LICENSE.md)

We evaluated the Hub's preferred Vite PWA plugin. Its Workbox build pipeline added more than 300 development packages and included a browser-data package licensed under CC-BY-4.0, outside the owner's default list. The static game requires only same-origin precaching and navigation. The smaller build implements those two behaviors directly.

Profile and cache data are local to the browser and origin. A different host, browser profile or cleared website data starts a separate card file. Home Screen installation and tablet-specific Safari chrome still require a physical device acceptance check. The app allows either orientation and respects safe-area insets.

## Implementation updates

The collection now shares one installation and offline cache. Its scope and update lifecycle are documented in [decision 0002](0002-chepio-play-library.md).

Patient admissions and departures share the shift clock. `transport.js` defines their phases and the lift car's position. `HospitalTraffic` renders that route in the bay, corridor, ward and mini-map. A bed reservation persists through transport so another arrival cannot claim the same bed. `CareVisit` translates a tool and body target into one model action. The patient and bag share a dialog so a captured pointer can travel between the panels.
