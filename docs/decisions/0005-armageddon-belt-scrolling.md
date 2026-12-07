# 0005 · Share one shoreline across independent side-view cameras

**Status** Implemented locally on 2026-12-07.

The independent body and hand bearings described below were superseded on 2026-12-07. [Forward aiming](0006-armageddon-forward-aim.md)

## Decision

The island retains its two ground coordinates for movement, hits, cover and revives. Each viewport follows one fighter horizontally and projects depth onto a narrower band of the screen. The feet anchor each upright sprite. The renderer sorts scenery and figures by their ground depth. Pointer aim inverts the projection at chest height.

Solo and same-device sessions sample controls on every animation frame. A long frame is divided into steps of at most 1/30 second and consumes each button press once. Walking distance selects one of 32 baked stride frames. Aim, weapon, recoil and reload can change during any stride. Two to four local players share one simulation and one set of mission objectives.

The room continues to run at 30 ticks per second. Its clients predict their own fighter and interpolate remote fighters. Weapon changes use the existing sequenced input and acknowledgement path. The synchronized landing advances on the room clock, with a round-scoped skip command reserved for the host. A start packet from an earlier client can still start directly on the beach. [Room simulation](0004-armageddon-rooms.md)

## Consequences

Changing the camera layout leaves each fighter's position intact. Keyboard, touch and gamepad inputs address individual seats. Camera scale and layout are shared by drawing, pointer conversion and the split HUD. The landing sequence, scene layers and directional torso atlas ship in the offline pack. [Player controls](../armageddon.md#controls)

The directional animation update replaces the original baked side views. Distance travelled now advances a 64-frame stride. Ground displacement sets the body bearing while the hands follow the independent aim. Painted front, profile, three-quarter and rear views share the same projected joints.
