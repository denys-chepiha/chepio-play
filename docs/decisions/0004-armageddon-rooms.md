# 0004 · Run one island simulation per room

**Status** Implemented on 2026-12-07.

The local timing and camera presentation were subsequently updated in [decision 0005](0005-armageddon-belt-scrolling.md).

The mission needs to work for one offline player and for up to four remote players who share a code. Players need to see the same drones, cover, revives, impacts and completion result even if the player who created the room leaves.

## Decision

The JavaScript mission runs at a fixed 30 steps per second. It accepts movement, aim, trigger state and one-shot actions. Solo runs it in the browser. In co-op a server owns the simulation and applies each connection's input only to that member's fighter. Clients interpolate authoritative snapshots sent every second tick. Movement, ammunition, ability timers, jump progress and impact events drive the same artwork and animations in both modes.

The Worker maps a randomly assigned six-character code to a Cloudflare Durable Object. One object owns membership, fighter reservations, the host and one volatile match. The local Vite and Node preview adapters use the same room class. New members enter in the lobby. Input that stops arriving becomes neutral after 400 ms. The oldest remaining member inherits the host controls.

## Consequences

The single-origin Worker serves static files and upgrades the room route to WebSockets. The Vercel collection can point at the same room service. A peer-hosted match would need signalling and host migration to preserve a running mission. This design keeps the browser host out of the simulation's lifetime. [Cloudflare WebSockets](https://developers.cloudflare.com/durable-objects/examples/websocket-server/) · [Static asset routing](https://developers.cloudflare.com/workers/static-assets/routing/worker-script/)

The simulation timer runs during a mission. Standard WebSocket connections keep the object active while a room is occupied, including in the lobby. A room releases its timers on the last disconnect and expires after twenty minutes. A runtime restart ends the volatile match. The prototype stores no player accounts or match history. Hosting usage depends on occupied room time and traffic. [Durable Object lifecycle](https://developers.cloudflare.com/durable-objects/concepts/durable-object-lifecycle/)

### Guest presentation

A guest joining by code uses the same fighter movement, collision and equipment rules to draw its own input each frame. It sends changed controls at up to 30 Hz and repeats held controls every 200 ms. Input sequences belong to one mission. Each snapshot carries the last input sequence applied for each participating guest and the room tick that first consumed it. The guest replays outstanding controls over its confirmed fighter and eases small position corrections. Health, impacts, squad abilities affecting others and the mission result come from the room.

The guest plays remote fighters and drones from a short snapshot buffer. Playback time advances continuously and the buffer grows with arrival jitter. Prediction starts when the room advertises input acknowledgements. Older clients can send their existing unnumbered controls.
