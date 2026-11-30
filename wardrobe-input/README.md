# Wardrobe fitting input — male candidate only

Approved by the user on 30 November 2026. Source: [Medieval Peasant Outfit Free](https://sketchfab.com/3d-models/medieval-peasant-outfit-free-e7aa183b848646558ceb3a3f449e344b), Red_Ilya, [CC Attribution 4.0](https://creativecommons.org/licenses/by/4.0/). Original listing identifies CC Attribution; exact 4.0 version also corroborated by third-party credits. Source geometry unchanged; prepared maps resized to 2K, base color converted to JPEG, roughness/metallic packed into ORM (R is constant, not measured AO).

Upload both prepared archives here, in a single commit: `red-ilya-male-a.zip` and `red-ilya-male-b.zip`. Do not upload female outfit until its license is confirmed.

The branch runs an isolated Blender input inspection on push of both archives. Outputs: mesh/bone/action inventory, original actor and clothing previews, editable Blender staging files. It does not automatically fit, rig or replace actors. No runtime changes, no deploy. The fitting pass must use the measured rest-pose geometry and verify animation clipping before merging any production assets. Preserve current camera, population, and Carvahall pin.
