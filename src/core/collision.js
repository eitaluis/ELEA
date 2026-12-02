// Shared X/Z AABB collision resolver for locality-provided static blockers.
export class CollisionWorld {
  constructor() {
    this.colliders = [];
  }

  setColliders(colliders = []) {
    this.colliders = Array.isArray(colliders) ? colliders : [];
  }

  resolve(position, radius = 0.34, actorHeight = null) {
    if (!position || !Number.isFinite(position.x) || !Number.isFinite(position.z)) return;

    // Multiple passes resolve corners made by two intersecting wall segments.
    for (let pass = 0; pass < 3; pass += 1) {
      let changed = false;
      for (const collider of this.colliders) {
        if (!collider || collider.active === false) continue;
        if(Number.isFinite(actorHeight)&&Number.isFinite(position.y)&&((Number.isFinite(collider.minY)&&position.y+actorHeight<=collider.minY)||(Number.isFinite(collider.maxY)&&position.y>=collider.maxY)))continue;
        const minX = collider.minX - radius;
        const maxX = collider.maxX + radius;
        const minZ = collider.minZ - radius;
        const maxZ = collider.maxZ + radius;

        if (position.x <= minX || position.x >= maxX || position.z <= minZ || position.z >= maxZ) continue;

        const escapes = [
          { distance: position.x - minX, axis: "x", value: minX - 0.002 },
          { distance: maxX - position.x, axis: "x", value: maxX + 0.002 },
          { distance: position.z - minZ, axis: "z", value: minZ - 0.002 },
          { distance: maxZ - position.z, axis: "z", value: maxZ + 0.002 }
        ].sort((a, b) => a.distance - b.distance);

        position[escapes[0].axis] = escapes[0].value;
        changed = true;
      }
      if (!changed) break;
    }
  }

  clear() {
    this.colliders = [];
  }
}
