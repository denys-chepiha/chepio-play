# 0002 · Install the Chepio Play library

**Status** Implemented on 2026-12-07. Supersedes the per-game installation in decision 0001.

## Context

The Home Screen icon should open a collection of games. Hospital is the first title. Children need a way to see what the game is like before opening it, including on an iPad without a mouse. Returning players already have doctors saved on Hospital's origin.

## Decision

Serve a playable catalogue at the site root. Give each game its own Vite HTML entry and route. The card registry holds the game's description, destination and preview. Hover, touch-and-hold and an explicit demo control play the preview using the game's own art. Launching and returning to the catalogue use ordinary links or navigation on the same origin.

Both entry points reference the root manifest. It starts at the library, uses the Chepio Play controller icon and requests standalone display. One root service worker precaches the complete playable build. Once that pack is active, the client can retire the original Hospital-specific registration. Doctor profiles keep their original local storage keys.

The Hospital simulation validates both tool and body site before starting an action. Pointer capture keeps a touch drag attached to the selected tool beyond its inventory button. The model emits completion only once, including when a player pauses or closes a visit mid-animation.

## Consequences

Opening either route once over HTTPS installs the same offline collection. Adding games increases the initial offline download. New game entries need a registered card and a build entry. Direct links to Hospital continue to work.

## Updating an installed copy

The original worker served cached documents while a newer release waited for all tabs to close. That let a second tab launch an older game after the new artwork had already downloaded. The worker now activates after the entire new pack has installed. New navigations use that pack. Existing windows keep their previous asset packs through a mapping from browser client IDs to cache names. The mapping survives worker restarts. A later activation discards packs whose clients have closed.

The build stamps the playable HTML with the worker revision. The library and Hospital compare the loaded page and active worker on launch, reconnect and foreground return. The library can reload immediately. Hospital defers that reload through a shift or profile edit and applies it upon returning to the main menu. An interrupted download leaves the prior playable pack available.

The online recovery route at `/update/` and its release descriptor bypass game precaching. This lets a legacy installation reach the updater while another tab is open. It compares the activated worker to the published revision before navigating. The `#hospital` fragment selects Hospital. Other fragments open the library.
