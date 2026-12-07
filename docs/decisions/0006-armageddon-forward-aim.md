# 0006 · Use the fighter's facing for aim and fire

**Status** Implemented locally on 2026-12-07.

The mission owns the fighter's facing. A moving fighter can aim to either side as long as the shot has a forward component along the path. A target directly to the side or behind keeps the fighter facing along the path and blocks the attack. At rest, a rearward aim turns the whole fighter before a held trigger can fire. The room and the predicting guest apply the same rule.

The renderer uses that facing for the torso, arms and equipment. Distance travelled advances the stride, and the direction of travel determines foot placement during a diagonal step. [Shoreline camera and projection](0005-armageddon-belt-scrolling.md)
