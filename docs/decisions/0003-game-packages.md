# 0003 · Discover playable games and their preview cards

**Status** Implemented on 2026-12-07.

## Context

The start menu needs to show each game before launch. Hospital's original demo recreated gameplay with scenery and animated sprites. Updating the hospital could leave that reconstruction out of date. The library also imported Hospital's drawing code and required a separate build entry for every game.

## Decision

Each game owns its HTML entry, implementation, card definition and preview screenshots in a folder under `Games/`. The library reads the card definitions and Vite discovers the same packages for the build. The lowercase folder name is the published route under `/games/`. Development and production serve that route on the same origin.

Opening a card reveals the description and a carousel of screenshots captured while playing. Hover, touch and keyboard controls can reveal the back. The launch link stays at the bottom throughout. A new game uses the shared card without importing another game's interface or simulation.

## Consequences

The library loads preview images without starting a shift or opening a player profile. The existing offline build includes the bundled screenshots. A change to gameplay art may require a new capture. The single installation, update behavior and existing player data continue to follow [decision 0002](0002-chepio-play-library.md).
