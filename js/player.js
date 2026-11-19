// On-foot controller: walk, sprint (drains stamina), jump, collisions.
(function () {
  const MGC = (window.MGC = window.MGC || {});
  const U = MGC.util;

  MGC.makePlayer = function (scene, appearance) {
    const p = {
      x: 0, y: 0, z: 0, vy: 0, yaw: 0, speed: 0, grounded: true,
      stamina: 100, staminaMax: 100, sprintLock: false,
      radius: 0.45, model: null, sprintDrain: 1, jumpMul: 1,
      setAppearance(app) {
        const parent = (this.model && this.model.group.parent) || scene;
        if (this.model) parent.remove(this.model.group);
        this.model = MGC.makeCharacter(app);
        parent.add(this.model.group);
        this.sync();
        if (this.onModel) this.onModel();
      },
      sync() {
        if (!this.model) return;
        this.model.group.position.set(this.x, this.y, this.z);
        this.model.group.rotation.y = this.yaw;
      },
      // Use the active scene so shop staff, outdoor NPCs and visible peers all
      // participate, including characters nested under translated scene groups.
      resolveCharacters(world) {
        const own = this.model.group, activeScene = own.parent;
        if (!activeScene || !activeScene.isScene) return;
        const bodies = [], pos = new THREE.Vector3(), scale = new THREE.Vector3();
        // Walking the whole scene graph every frame was the single biggest cost on phones (thousands of groups):
        // find the characters twice a second, and each frame only check those few.
        const now = performance.now(), cc = this._chars;
        if (!cc || cc.scene !== activeScene || now - cc.t > 500) {
          const list = [];
          const walk = (node, up) => {
            if (node === own) return;
            if (node.userData.characterRadius) { list.push({ node, up }); return; }   // never inspect the character's own meshes
            const chain = node === activeScene ? up : up.concat(node);
            for (const child of node.children) if (!child.isMesh) walk(child, chain);
          };
          walk(activeScene, []); this._chars = { scene: activeScene, list, t: now };
        }
        for (const { node, up } of this._chars.list) {
          if (!node.visible || node.parent === null || up.some(n => !n.visible)) continue;   // hidden (or taken out of the scene) since the list was made
          node.getWorldPosition(pos);
          if (Math.abs(pos.y - this.y) >= 1.5 || Math.hypot(pos.x - this.x, pos.z - this.z) >= 3) continue;
          node.getWorldScale(scale);
          const radius = node.userData.characterRadius * Math.max(Math.abs(scale.x), Math.abs(scale.z));
          if (radius > 0.1) bodies.push({ x: pos.x, z: pos.z, r: radius });
        }
        for (let pass = 0; pass < 8; pass++) {
          let moved = false;
          for (const body of bodies) {
            const dx = this.x - body.x, dz = this.z - body.z;
            const distance = Math.hypot(dx, dz), gap = this.radius + body.r;
            if (distance >= gap - 1e-6) continue;
            // An exact shared spawn still needs a deterministic escape direction.
            this.x = body.x + (distance > 1e-6 ? dx / distance : 1) * gap;
            this.z = body.z + (distance > 1e-6 ? dz / distance : 0) * gap;
            moved = true;
          }
          if (!moved) break;
          const resolved = world.resolve(this.x, this.z, this.radius, { above: world.groundHeight ? this.y - world.groundHeight(this.x, this.z) : 0 });
          this.x = resolved.x; this.z = resolved.z;
        }
        // A wall can push us back into an NPC. Find the nearest free side
        // instead of oscillating between the wall and the character each frame.
        const clear = (x, z) => bodies.every(b => Math.hypot(x - b.x, z - b.z) >= this.radius + b.r - 1e-6);
        if (!clear(this.x, this.z)) {
          const ox = this.x, oz = this.z;
          search: for (let step = 1; step <= 12; step++) for (let i = 0; i < 24; i++) {
            const angle = i * Math.PI / 12, distance = step * 0.15;
            const candidate = world.resolve(ox + Math.cos(angle) * distance, oz + Math.sin(angle) * distance, this.radius);
            if (clear(candidate.x, candidate.z)) { this.x = candidate.x; this.z = candidate.z; break search; }
          }
        }
        this.sync();
      },
      // move: {x,z} in world space (unnormalised ok), sprint: bool, jump: bool
      update(dt, move, sprint, jump, world, exerciseCb) {
        const len = Math.hypot(move.x, move.z);
        const wantsSprint = sprint && len > 0.1 && !this.sprintLock;
        if (wantsSprint) {
          this.stamina = Math.max(0, this.stamina - 20 * this.sprintDrain * dt);
          if (this.stamina <= 0) this.sprintLock = true;
        } else {
          this.stamina = Math.min(this.staminaMax, this.stamina + (len > 0.1 ? 10 : 16) * dt * (this.regenMul || 1));   // regenMul: after a meal (3× / 2×)
          if (this.sprintLock && this.stamina > this.staminaMax * 0.3) this.sprintLock = false;
        }
        const target = len > 0.1 ? (wantsSprint ? 7.8 : 4.3) * (this.walkMul || 1) : 0;
        this.speed = U.lerp(this.speed, target, Math.min(1, dt * 10));
        if (len > 0.1) {
          const dx = move.x / len, dz = move.z / len;
          // Resolve along the path, not just at its endpoint: thin props must
          // remain solid while sprinting or after a long frame.
          const distance = this.speed * dt, steps = Math.max(1, Math.ceil(distance / (this.radius * 0.5)));
          const air = { above: this.y - world.groundHeight(this.x, this.z) };   // mid-jump you clear bins, bushes and cones
          for (let step = 0; step < steps; step++) {
            const next = world.resolve(this.x + dx * distance / steps, this.z + dz * distance / steps, this.radius, air);
            this.x = next.x; this.z = next.z;
          }
          this.yaw = U.angLerp(this.yaw, Math.atan2(dx, dz), Math.min(1, dt * 14));
          if (wantsSprint && exerciseCb) exerciseCb(dt);
        }
        const r = world.resolve(this.x, this.z, this.radius, { above: this.y - world.groundHeight(this.x, this.z) });
        this.x = r.x; this.z = r.z;
        const gy = world.groundHeight(this.x, this.z);
        if (jump && this.grounded) { this.vy = 6.2 * Math.sqrt(this.jumpMul); this.grounded = false; }
        this.vy -= 18 * dt;
        this.y += this.vy * dt;
        if (this.y <= gy) { this.y = gy; this.vy = 0; this.grounded = true; }
        else if (this.y - gy > 0.35) this.grounded = false;
        this.model.animate(dt, this.speed, !this.grounded);
        this.resolveCharacters(world);
        this.sync();
      },
    };
    p.setAppearance(appearance);
    return p;
  };
})();
