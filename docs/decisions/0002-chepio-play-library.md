# 0002 · Install the Chepio Play library

**Status** Implemented on 2026-12-07. Supersedes the per-game installation in decision 0001.

## Context

The Home Screen icon should open a collection of games. Hospital is the first title. Children need a way to see what the game is like before opening it, including on an iPad without a mouse. Returning players already have doctors saved on Hospital's origin.

## Decision

Serve a playable catalogue at the site root. Give each game its own Vite HTML entry and route. The card registry holds the game's description, destination and preview. Hover, touch-and-hold and an explicit demo control play the preview using the game's own art. Launching and returning to the catalogue use ordinary links or navigation on the same origin.

Both entry points reference the root manifest. It starts at the library, uses the Chepio Play controller icon and requests standalone display. One root service worker precaches the complete static build. A retiring worker at the old Hospital worker URL unregisters the earlier scope and clears its own old asset caches after the last client closes. Doctor profiles keep their original local storage keys.

The Hospital simulation validates both tool and body site before starting an action. Pointer capture keeps a touch drag attached to the selected tool beyond its inventory button. The model emits completion only once, including when a player pauses or closes a visit mid-animation.

## Consequences

Opening either route once over HTTPS installs the same offline collection. Updates wait for existing tabs to close and retain profiles. Adding games increases the initial offline download. New game entries need a registered card and a build entry. Direct links to Hospital continue to work.
