# Eragon locomotion sources

Only the four ordinary on-foot movements are shared. This integration retains Eragon’s appearance, rig, equipment, existing idle, collision and movement logic. Animation data is loaded from a same-origin auxiliary file after actor construction, without blocking entry. The original GLB clips are the fallback.

- Walk: the exact built-in `walk` used by Carter in Ara 3D Gen 0.18.1. Based on the [CMU Graphics Lab Motion Capture Database](https://mocap.cs.cmu.edu/) via cgspeed BVH conversion; adapted by Ara. The database was created with NSF EIA-0196217 funding. The motion can be used in products but cannot be sold as standalone motion data.
- Sprint, jump and landing: `sprint_loop`, `ninjajump_start`, `jump_land` in the [CASABROOKLIN Carter movement pack](https://github.com/eitaluis/CASABROOKLIN/blob/e76379c0d3112abf4501d383b5ab70a1de55dc30/assets/animations/carter-movement.ara-pack.json), SHA-256 `43bbaae5baff23d1402c5dabe158e82df89e6b83baa359ae7ae873b85cdd2662`. Quaternius Universal Animation Library / Universal Animation Library 2 via [KinemIQ](https://kinemiq.app/animations/), [CC0-1.0](https://creativecommons.org/publicdomain/zero/1.0/).

Baked with Ara 3D 0.18.1 onto the existing Eragon rest skeleton (`22218e7c`). The compact game data contains only normalized body joint rotations and vertical hip offsets; gear and face tracks, models and horizontal root displacement are not transferred. Landing is driven by the actual floor-contact state and may blend early into walk or sprint if movement continues.
