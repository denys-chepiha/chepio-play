# Armageddon · Surf Line

Starting from the squad menu or room lobby plays the commander's briefing on every flight. The fighters sit facing the camera in the open doorway, secured by shoulder and lap belts, with their boots swinging below the sill over the sea. Clouds, distant mountains and the forested headland pass as rotor spray trails the aircraft. The commander's messages appear at the lower left and the selected fighters at the lower right. The first fighter leaves their seat forty seconds after launch.

Retrying a lost mission goes straight to the ten-second drop and swim. A local restart from the pause menu also begins at the drop. After an online defeat the host can choose **Повторить высадку** for an immediate team retry or **Собрать отряд снова** to return to the lobby. Starting from the lobby plays the full briefing again.

A pair of masked fighters jumps in solo play. Multiplayer shows the selected squad. Each fighter leaves the moving doorway in turn, carries forward and splashes down separately. Swells lift their masks and packs as they swim with their arms underwater. Choose **К высадке** to go straight to the drop or **Пропустить** during the drop to land immediately. In an online room the host controls both skips. Guards and combat timers start when the landing ends.

Move left and right along the coast, or change depth to pass cover and line up a shot. The sentries hold their posts around the watchtowers and radio station. Clear both sectors, then stand inside the antenna ring for two seconds. The radio mast collapses and the allied landing begins. Larger squads encounter more sentries.

## Squad

| Fighter | Role | Ability |
| --- | --- | --- |
| Янтарь | Assault | Форсаж increases movement and firing speed for four seconds. |
| Риф | Defender | Купол shields nearby teammates for four seconds. |
| Искра | Technician | Разряд stuns nearby guards for three seconds. |
| Пульс | Medic | Импульс restores nearby teammates' health and can revive them. |

The four-way selector in the lower left of each view equips a rifle (up), suppressed pistol (down), knife (right) or pulse grenade (left). The rifle holds 18 rounds and the pistol holds nine. A switch preserves each magazine and interrupts the current reload. Rifle and pistol rounds leave contrasting moving tracers and a delayed impact spark at the first obstruction. The room resolves the hit at trigger time.

Crawling lowers the silhouette and slows movement. A station, tower base or barricade can hide the entire fighter, including the marker. Solid cover also interrupts a sentry's view. With the knife selected, use attack next to a sentry from behind for a paired grab animation. A close frontal attack uses a short swing. The pulse grenade travels in an arc and briefly stuns guards near its landing point. Its five-second cooldown appears in the equipment display. Standing next to a downed teammate for two seconds revives them.

The original synthesized soundscape follows the mission. Rotor beats and engine whine move with the aircraft, splashes mark water entry, and the surf continues under quieter footsteps ashore. The rifle and suppressed pistol have separate sounds. The mission menu includes a sound switch.

Each fighter has a 64-frame running cycle and eight painted facing directions. Moving down shows the mask and chest, moving up shows the pack, and a turn passes through side and three-quarter views. The legs follow the direction of travel while the hands follow the aim. Crawling, vaulting, taking cover, reloading and falling use the same directional artwork. Feet, cover, shadows and the aiming cursor share one depth projection. A fighter appears larger toward the front of the beach and passes behind objects closer to the camera. [Camera and timing](decisions/0005-armageddon-belt-scrolling.md)

## Controls

| Action | Keyboard and mouse | Xbox | PlayStation |
| --- | --- | --- | --- |
| Move along or across the beach | WASD | Left stick | Left stick |
| Aim | Mouse or IJKL in solo and online play | Right stick | Right stick |
| Attack or throw | Left mouse or F | RT | R2 |
| Select rifle / pistol / knife / grenade | ↑ / ↓ / → / ← or 1 / 2 / 3 / 4 | D-pad ↑ / ↓ / → / ← | D-pad ↑ / ↓ / → / ← |
| Crawl or stand | C | Press left stick | L3 |
| Quick-switch rifle / suppressed pistol | Y | Y | Triangle |
| Attach to or release nearby cover | E | A | Cross |
| Jump or vault nearby low cover | Space | B | Circle |
| Reload | R | X | Square |
| Use ability | Q | LB | L1 |
| Open menu | Esc | Menu | Options |

On a touchscreen, the left pad moves and the right pad aims and fires. Tap the four-way selector to equip an item. The adjacent buttons operate cover, jump, crawl and ability. Press a button on a connected controller to expose it to the browser. The menu supports directional navigation and the bottom face button confirms a selection. Use HTTPS or localhost for the browser Gamepad API. [Gamepad standard layout](https://w3c.github.io/gamepad/#remapping)

## Play together

**On one device.** Choose **Локально**, set the squad size to two, three or four, and choose a fighter for each player. Every player has a camera, health and equipment display. Two views sit side by side in landscape and stack in portrait. Three or four players use two rows. A player can cross the level while a teammate holds the beach.

On a shared keyboard, player one uses WASD and the mouse, with 1–4 for equipment. Player two moves with the arrow keys, aims with IJKL, attacks with Enter and quick-switches guns with U. The top-row keys 7, 8, 9 and 0 or numpad 8, 2, 6 and 4 select the four slots. Left Shift or numpad 5 toggles crawling. The slash key takes cover, right Shift jumps, O reloads and P uses the ability. Additional players can use standard gamepads. With two players and one gamepad, the pad controls player two. On touchscreens each view has independent touch controls.

**Online.** Each player opens the game in a separate browser session. Choose **По сети → Создать комнату**, then share the displayed code. Friends enter it under **Войти по коду** and select an available fighter. Each device follows its own fighter. The host starts the mission. When the host leaves, the next connected player takes over. The host can return the squad to the lobby for another mission.

The local fighter moves, turns, swaps weapons and shows recoil on input. The room confirms hits, health and mission progress. Rooms accept new players before a mission. A player who loses their connection can join again from the next lobby. Empty rooms close immediately. The prototype expires each room twenty minutes after creation. Solo and local split-screen play work offline after the shared download completes. Online play requires a live connection to the room server.

## Hosting

The root `pnpm dev` and `pnpm preview` commands both serve WebSocket rooms at `/api/armageddon/rooms/`. For a LAN test, open the same server address on each device. A room code identifies a room on that server.

The dedicated Cloudflare build contains the island game, installation assets and room Worker. It links back to the main Chepio Play library. From the repository root, build and test the single-origin package locally.

```sh
pnpm run build:armageddon
pnpm dlx wrangler@4.171.1 dev --config wrangler.armageddon.jsonc --local
```

For a persistent public deployment, authenticate Wrangler to the intended Cloudflare account and deploy the same build. If the login belongs to several accounts, set `CLOUDFLARE_ACCOUNT_ID` in the deployment shell to select the owner.

```sh
pnpm dlx wrangler@4.171.1 deploy --config wrangler.armageddon.jsonc
```

The launch route on the resulting HTTPS origin is `/games/armageddon/`. The root also opens the mission. For a short-lived playtest, Cloudflare supports temporary accounts and returns a preview URL and a private claim link. [Cloudflare preview lifetime and claiming](https://developers.cloudflare.com/workers/platform/claim-deployments/)

To serve the collection through Vercel, set the build variable `VITE_ARMAGEDDON_SERVER` to the HTTPS origin of the room Worker and rebuild the normal `dist/` collection. Include the exact frontend origin in the Worker's comma-separated `ALLOWED_ORIGINS`. The shipped config includes the existing production Vercel origin. A single-origin Cloudflare deployment needs no frontend server variable. [Room architecture](decisions/0004-armageddon-rooms.md)

The Node development and preview adapters use `ws` 8.23.1 under MIT. Its distributed copies must retain the package copyright and permission notice. The library has no required runtime dependencies. The browser and Cloudflare Worker use their native WebSocket implementations. [Package license](https://github.com/websockets/ws/blob/8.23.1/LICENSE)
