/*
 * FabChain facility walk — "look inside" cutaway scenes for the main tools.
 * Each builder returns a small animated three.js scene with labelled parts.
 *
 * FabInside.has(id)            → true when a cutaway exists for that kiosk/tool id
 * FabInside.build(THREE, id)   → { scene, update(dt, time), labels: [{ key, pos }], target, radius }
 */
(function (root) {
  'use strict';

  function kit(THREE) {
    const M = (color, extra) => new THREE.MeshStandardMaterial(Object.assign({ color, roughness: 0.5, metalness: 0.1 }, extra || {}));
    const glow = (color, op) => M(color, { emissive: color, emissiveIntensity: 1.2, transparent: op != null, opacity: op == null ? 1 : op });
    const glass = (color, op) => M(color || 0xbfe3ff, { transparent: true, opacity: op || 0.18, roughness: 0.05, side: THREE.DoubleSide, depthWrite: false });
    const box = (w, h, d, mat, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x || 0, y || 0, z || 0); return m; };
    const cyl = (r, h, mat, x, y, z, seg) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, seg || 32), mat); m.position.set(x || 0, y || 0, z || 0); return m; };
    const ball = (r, mat, x, y, z) => { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 10), mat); m.position.set(x || 0, y || 0, z || 0); return m; };
    const V = (x, y, z) => new THREE.Vector3(x, y, z);
    // a thin rod between two points (light paths, beams, needles)
    const rod = (a, b, r, mat) => {
      const d = new THREE.Vector3().subVectors(b, a);
      const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, d.length(), 10), mat);
      m.position.copy(a).addScaledVector(d, 0.5);
      m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize());
      return m;
    };
    const metal = M(0xc7ced8, { metalness: 0.85, roughness: 0.2 });
    const dark = M(0x334155);
    const wafer = M(0x6d5fb3, { metalness: 0.7, roughness: 0.25, emissive: 0x1a1240 });
    return { M, glow, glass, box, cyl, ball, V, rod, metal, dark, wafer };
  }

  const BUILDERS = {
    /* EUV scanner: tin droplets hit by a laser make 13.5 nm light, mirrors carry it to the reticle and wafer */
    euv(THREE, K, s) {
      const { M, glow, glass, box, cyl, ball, V, rod, metal, wafer } = K;
      const vessel = ball(1.1, glass(0x9fb4c8, 0.16), -1.8, 1.4, 0);
      vessel.scale.set(1, 1, 1);
      s.add(vessel);
      const cup = new THREE.Mesh(new THREE.SphereGeometry(0.85, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2.6), M(0xe4e4e7, { metalness: 0.95, roughness: 0.1, side: THREE.DoubleSide }));
      cup.rotation.z = Math.PI / 2;
      cup.position.set(-1.8, 1.4, 0);
      s.add(cup);
      s.add(cyl(0.07, 0.35, metal, -1.8, 2.62, 0));
      const tin = M(0xd1d5db, { metalness: 1, roughness: 0.2 });
      const drops = [];
      for (let i = 0; i < 6; i++) { const d = ball(0.045, tin); s.add(d); drops.push(d); }
      const plasma = ball(0.16, glow(0xc084fc, 0.9), -1.8, 1.4, 0);
      s.add(plasma);
      const laser = rod(V(-3.7, 1.4, 0), V(-1.85, 1.4, 0), 0.025, glow(0xef4444, 0.9));
      s.add(laser);
      s.add(box(0.5, 0.4, 0.4, M(0x7f1d1d), -3.9, 1.4, 0));
      const pts = [V(-1.8, 1.4, 0), V(-0.3, 1.4, 0), V(0.4, 2.45, 0), V(1.6, 2.95, 0), V(2.3, 1.8, 0), V(1.4, 0.38, 0)];
      const beamMat = glow(0xa855f7, 0.45);
      for (let i = 0; i < pts.length - 1; i++) s.add(rod(pts[i], pts[i + 1], 0.04, beamMat));
      [[0.4, 2.45, 0.6], [2.3, 1.8, -0.7]].forEach((m) => { const c = cyl(0.28, 0.05, metal, m[0], m[1], 0); c.rotation.z = m[2]; s.add(c); });
      const ret = box(0.9, 0.05, 0.7, M(0x1e293b, { metalness: 0.6 }), 1.6, 3.02, 0);
      ret.add(box(0.6, 0.06, 0.45, M(0x22d3ee, { emissive: 0x0e7490, emissiveIntensity: 0.5 }), 0, 0, 0));
      s.add(ret);
      const stage = box(1.6, 0.2, 1.2, M(0x475569), 1.4, 0.18, 0);
      stage.add(cyl(0.45, 0.02, wafer, 0, 0.11, 0));
      s.add(stage);
      return {
        update(dt, time) {
          let near = 0;
          drops.forEach((d, i) => {
            const k = (time * 0.9 + i / drops.length) % 1;
            d.position.set(-1.8, 2.45 - k * 2.1, 0);
            near = Math.max(near, 1 - Math.min(1, Math.abs(d.position.y - 1.4) / 0.12));
          });
          plasma.scale.setScalar(0.4 + near * 1.4);
          plasma.material.opacity = 0.25 + near * 0.75;
          laser.visible = near > 0.2;
          beamMat.opacity = 0.2 + near * 0.6;
          ret.position.x = 1.6 + Math.sin(time * 1.2) * 0.25;
          stage.position.x = 1.4 - Math.sin(time * 1.2) * 0.25 / 4;
        },
        labels: [
          { key: 'source', pos: V(-1.8, 2.8, 0) }, { key: 'collector', pos: V(-2.65, 1.0, 0) }, { key: 'mirrors', pos: V(0.4, 2.7, 0) },
          { key: 'reticle', pos: V(1.6, 3.2, 0) }, { key: 'wafer', pos: V(1.4, 0.45, 0.5) }
        ],
        target: V(0, 1.6, 0), radius: 6.2
      };
    },

    /* DUV immersion: 193 nm laser through the reticle and a lens column, water between lens and wafer */
    duv(THREE, K, s) {
      const { M, glow, glass, box, cyl, V, rod, metal, wafer } = K;
      s.add(box(1.4, 0.5, 0.8, M(0x1e3a8a), -1.8, 3.2, 0));
      const beamMat = glow(0x60a5fa, 0.5);
      s.add(rod(V(-1.1, 3.2, 0), V(0, 3.2, 0), 0.05, beamMat));
      s.add(rod(V(0, 3.2, 0), V(0, 0.32, 0), 0.06, beamMat));
      const ret = box(1.0, 0.05, 0.8, M(0x1e293b, { metalness: 0.6 }), 0, 2.75, 0);
      ret.add(box(0.7, 0.06, 0.5, M(0x22d3ee, { emissive: 0x0e7490, emissiveIntensity: 0.5 }), 0, 0, 0));
      s.add(ret);
      for (let i = 0; i < 7; i++) s.add(cyl(0.55 - i * 0.04, 0.16, i % 2 ? glass(0xdbeafe, 0.5) : metal, 0, 2.35 - i * 0.24, 0));
      const water = cyl(0.3, 0.04, M(0x38bdf8, { transparent: true, opacity: 0.6, emissive: 0x0c4a6e }), 0, 0.35, 0);
      s.add(water);
      const stage = box(1.8, 0.2, 1.4, M(0x475569), 0, 0.15, 0);
      const w = cyl(0.55, 0.02, wafer, 0, 0.11, 0);
      stage.add(w);
      s.add(stage);
      return {
        update(dt, time) {
          beamMat.opacity = 0.35 + Math.abs(Math.sin(time * 9)) * 0.4;
          const step = Math.floor(time * 1.2) % 9;
          stage.position.x = ((step % 3) - 1) * 0.3;
          stage.position.z = (Math.floor(step / 3) - 1) * 0.3;
          ret.position.x = Math.sin(time * 2.4) * 0.12;
        },
        labels: [{ key: 'laser', pos: V(-1.8, 3.55, 0) }, { key: 'reticle', pos: V(0.6, 2.85, 0) }, { key: 'lens', pos: V(0.6, 1.7, 0) },
          { key: 'water', pos: V(0.35, 0.42, 0) }, { key: 'wafer', pos: V(-0.7, 0.3, 0.5) }],
        target: V(0, 1.6, 0), radius: 5.6
      };
    },

    /* Plasma etch chamber: RF coil, glowing plasma, ions raining onto the wafer */
    etch(THREE, K, s) {
      const { M, glow, glass, cyl, ball, V, metal, wafer } = K;
      s.add(cyl(1.25, 1.8, glass(0xbfe3ff, 0.14), 0, 1.2, 0));
      s.add(cyl(1.3, 0.12, metal, 0, 2.16, 0));
      const coil = new THREE.Mesh(new THREE.TorusGeometry(0.8, 0.05, 10, 40), glow(0xf97316, 0.95));
      coil.rotation.x = Math.PI / 2;
      coil.position.y = 2.3;
      s.add(coil);
      s.add(cyl(0.9, 0.3, M(0x64748b), 0, 0.45, 0));
      s.add(cyl(0.6, 0.02, wafer, 0, 0.61, 0));
      const plasma = cyl(1.0, 0.9, glow(0xa855f7, 0.35), 0, 1.35, 0);
      s.add(plasma);
      const ions = [];
      const ionMat = glow(0xe9d5ff);
      for (let i = 0; i < 40; i++) { const p = ball(0.025, ionMat); p.userData = { x: (Math.random() - 0.5) * 1.1, z: (Math.random() - 0.5) * 1.1, o: Math.random() }; s.add(p); ions.push(p); }
      s.add(cyl(0.25, 0.5, M(0x475569), 0.9, 0.05, 0));
      return {
        update(dt, time) {
          const pulse = 0.5 + 0.5 * Math.sin(time * 7);
          plasma.material.opacity = 0.2 + pulse * 0.25;
          coil.material.emissiveIntensity = 0.6 + pulse;
          ions.forEach((p) => {
            const k = (time * 1.4 + p.userData.o) % 1;
            p.position.set(p.userData.x, 1.85 - k * 1.22, p.userData.z);
          });
        },
        labels: [{ key: 'coil', pos: V(0.8, 2.4, 0) }, { key: 'plasma', pos: V(-0.9, 1.5, 0) }, { key: 'ions', pos: V(0.4, 1.0, 0.5) }, { key: 'wafer', pos: V(0, 0.65, 0.7) }],
        target: V(0, 1.2, 0), radius: 5
      };
    },

    /* CMP: rotating pad, carrier head pressing the wafer, slurry drops and the pad conditioner */
    cmp(THREE, K, s) {
      const { M, box, cyl, ball, V, metal } = K;
      const platen = cyl(1.6, 0.18, M(0x334155, { roughness: 0.95 }), 0, 0.6, 0);
      for (let i = 0; i < 6; i++) { const g = box(3.1, 0.005, 0.03, M(0x1e293b), 0, 0.095, 0); g.rotation.y = i * Math.PI / 6; platen.add(g); }
      s.add(platen);
      s.add(cyl(1.7, 0.5, M(0x94a3b8), 0, 0.25, 0));
      const head = new THREE.Group();
      head.add(cyl(0.45, 0.25, metal, 0, 0, 0));
      head.add(cyl(0.38, 0.02, M(0x6d5fb3, { metalness: 0.7, emissive: 0x1a1240 }), 0, -0.13, 0));
      head.add(cyl(0.06, 1.0, metal, 0, 0.6, 0));
      head.position.set(0.7, 0.83, 0);
      s.add(head);
      const arm = box(1.4, 0.08, 0.08, metal, -0.9, 1.25, -0.6);
      s.add(arm);
      const drops = [];
      const slurry = M(0xf8fafc, { emissive: 0x64748b, emissiveIntensity: 0.3 });
      for (let i = 0; i < 6; i++) { const d = ball(0.04, slurry); s.add(d); drops.push(d); }
      const cond = new THREE.Group();
      cond.add(cyl(0.2, 0.08, M(0xfacc15), 0, 0, 0));
      cond.add(box(1.0, 0.06, 0.06, metal, -0.5, 0.06, 0));
      cond.position.set(-0.7, 0.73, 0.7);
      s.add(cond);
      return {
        update(dt, time) {
          platen.rotation.y += dt * 2.5;
          head.rotation.y -= dt * 4;
          head.position.x = 0.7 + Math.sin(time * 1.1) * 0.3;
          drops.forEach((d, i) => { const k = (time * 1.3 + i / drops.length) % 1; d.position.set(-0.25, 1.2 - k * 0.5, -0.6); d.visible = k < 0.95; });
          cond.position.z = 0.5 + Math.sin(time * 0.8) * 0.4;
        },
        labels: [{ key: 'pad', pos: V(-1.2, 0.75, -0.9) }, { key: 'head', pos: V(0.7, 1.15, 0) }, { key: 'slurry', pos: V(-0.25, 1.35, -0.6) }, { key: 'conditioner', pos: V(-0.7, 0.9, 0.9) }],
        target: V(0, 0.8, 0), radius: 4.6
      };
    },

    /* Vertical furnace: heater coils around a quartz tube, a boat of wafers rising in, process gas */
    furnace(THREE, K, s) {
      const { M, glow, glass, cyl, ball, V, metal, wafer } = K;
      s.add(cyl(0.65, 3.0, glass(0xfef3c7, 0.22), 0, 2.0, 0));
      const coils = [];
      for (let i = 0; i < 9; i++) {
        const c = new THREE.Mesh(new THREE.TorusGeometry(0.78, 0.04, 8, 36), glow(0xff6a00, 0.9));
        c.rotation.x = Math.PI / 2;
        c.position.y = 0.8 + i * 0.32;
        s.add(c);
        coils.push(c);
      }
      const boat = new THREE.Group();
      for (let i = 0; i < 18; i++) boat.add(cyl(0.45, 0.012, wafer, 0, i * 0.11, 0));
      [[0.47, 0], [-0.47, 0], [0, 0.47]].forEach((p) => boat.add(cyl(0.025, 2.0, metal, p[0], 0.95, p[1], 8)));
      boat.add(cyl(0.55, 0.12, M(0x94a3b8), 0, -0.1, 0));
      s.add(boat);
      const gas = [];
      const gasMat = glow(0x93c5fd, 0.7);
      for (let i = 0; i < 18; i++) { const g = ball(0.03, gasMat); g.userData = { a: Math.random() * 6.28, o: Math.random() }; s.add(g); gas.push(g); }
      s.add(cyl(0.05, 3.2, metal, 0.85, 1.9, 0, 8));
      return {
        update(dt, time) {
          const cyc = (time * 0.12) % 1;
          const k = cyc < 0.35 ? cyc / 0.35 : cyc < 0.7 ? 1 : 1 - (cyc - 0.7) / 0.3;
          boat.position.y = 0.0 + k * 1.15;
          coils.forEach((c, i) => { c.material.emissiveIntensity = 0.8 + Math.sin(time * 2 + i) * 0.4; });
          gas.forEach((g) => { const t2 = (time * 0.4 + g.userData.o) % 1; g.position.set(Math.cos(g.userData.a + t2 * 3) * 0.45, 0.7 + t2 * 2.6, Math.sin(g.userData.a + t2 * 3) * 0.45); });
        },
        labels: [{ key: 'heater', pos: V(0.9, 2.6, 0) }, { key: 'tube', pos: V(-0.7, 3.3, 0) }, { key: 'boat', pos: V(-0.6, 1.4, 0) }, { key: 'gas', pos: V(0.9, 3.6, 0) }],
        target: V(0, 1.9, 0), radius: 5.6
      };
    },

    /* Ion implanter: source, analyser magnet bending the beam, ions hitting a spinning wafer wheel */
    implant(THREE, K, s) {
      const { M, glow, box, cyl, ball, V, rod, metal, wafer } = K;
      s.add(box(0.8, 0.8, 0.8, M(0x7c2d12), -2.6, 1.2, -1.2));
      const beamMat = glow(0x22d3ee, 0.5);
      // source → 90° arc through the analyser magnet → wafer wheel
      const R = 1.0;
      const pts = [V(-2.2, 1.2, -1.2), V(-1.6, 1.2, -1.2)];
      for (let i = 1; i <= 12; i++) { const a = (i / 12) * (Math.PI / 2); pts.push(V(-1.6 + Math.sin(a) * R, 1.2, -1.2 + (1 - Math.cos(a)) * R)); }
      pts.push(V(-0.6, 1.2, 1.4));
      for (let i = 0; i < pts.length - 1; i++) s.add(rod(pts[i], pts[i + 1], 0.04, beamMat));
      const magMat = M(0x1d4ed8, { metalness: 0.5, transparent: true, opacity: 0.55, depthWrite: false });
      s.add(box(1.3, 0.25, 1.3, magMat, -1.05, 1.55, -0.75));
      s.add(box(1.3, 0.25, 1.3, magMat, -1.05, 0.85, -0.75));
      const wheel = cyl(0.9, 0.06, metal, -0.6, 1.85, 1.5);
      wheel.rotation.x = Math.PI / 2;
      for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; wheel.add(cyl(0.16, 0.02, wafer, Math.cos(a) * 0.65, 0.04, Math.sin(a) * 0.65)); }
      s.add(wheel);
      const ions = [];
      const ionMat = glow(0xa5f3fc);
      for (let i = 0; i < 14; i++) { const p = ball(0.05, ionMat); p.userData = { o: i / 14 }; s.add(p); ions.push(p); }
      const lens = [];
      for (let i = 0; i < pts.length - 1; i++) lens.push(pts[i].distanceTo(pts[i + 1]));
      const total = lens.reduce((a, b) => a + b, 0);
      const at = (u) => {
        let d = u * total;
        for (let i = 0; i < lens.length; i++) { if (d <= lens[i]) return pts[i].clone().lerp(pts[i + 1], d / lens[i]); d -= lens[i]; }
        return pts[pts.length - 1].clone();
      };
      return {
        update(dt, time) {
          wheel.rotation.y += dt * 3;
          beamMat.opacity = 0.35 + Math.abs(Math.sin(time * 6)) * 0.35;
          ions.forEach((p) => p.position.copy(at((time * 0.5 + p.userData.o) % 1)));
        },
        labels: [{ key: 'source', pos: V(-2.6, 1.75, -1.2) }, { key: 'magnet', pos: V(-1.05, 1.8, -0.75) }, { key: 'beam', pos: V(-0.6, 1.45, 0.6) }, { key: 'wheel', pos: V(-0.6, 2.85, 1.5) }],
        target: V(-1.0, 1.2, 0), radius: 5.4
      };
    },

    /* Wet bench: chemical bath, rinse and dryer; a robot dips the wafer cassette, bubbles rise */
    wet(THREE, K, s) {
      const { M, box, ball, V, metal, wafer } = K;
      const tanks = [[0x38bdf8, -1.4], [0xa5f3fc, 0], [0xe2e8f0, 1.4]];
      const bubbles = [];
      tanks.forEach((tk, i) => {
        s.add(box(1.1, 0.9, 0.9, M(tk[0], { transparent: true, opacity: i === 2 ? 0.15 : 0.45, emissive: i === 0 ? 0x0b3a55 : 0x000000 }), tk[1], 0.45, 0));
        [[-0.56, 0], [0.56, 0]].forEach((o) => s.add(box(0.04, 0.06, 0.96, metal, tk[1] + o[0], 0.93, 0)));
        if (i < 2) for (let k = 0; k < 10; k++) { const b = ball(0.03, M(0xffffff, { transparent: true, opacity: 0.7 })); b.userData = { x: tk[1] + (Math.random() - 0.5) * 0.8, z: (Math.random() - 0.5) * 0.7, o: Math.random() }; s.add(b); bubbles.push(b); }
      });
      const cas = new THREE.Group();
      for (let i = 0; i < 8; i++) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.01, 24), wafer); w.rotation.x = Math.PI / 2; w.position.z = -0.28 + i * 0.08; cas.add(w); }
      cas.add(box(0.08, 0.9, 0.08, metal, 0, 0.6, 0));
      s.add(cas);
      s.add(box(4.2, 0.08, 0.1, metal, 0, 2.0, -0.2));
      return {
        update(dt, time) {
          const c = (time * 0.15) % 1;
          const slot = Math.min(2, Math.floor(c * 3));
          const w = (c * 3) % 1;
          cas.position.x = tanks[slot][1] + (w > 0.8 && slot < 2 ? (w - 0.8) / 0.2 * 1.4 : 0);
          cas.position.y = w < 0.2 ? 1.5 - w / 0.2 * 0.95 : w < 0.6 ? 0.55 + Math.sin(time * 4) * 0.04 : w < 0.8 ? 0.55 + (w - 0.6) / 0.2 * 0.95 : 1.5;
          bubbles.forEach((b) => { const k = (time * 0.6 + b.userData.o) % 1; b.position.set(b.userData.x, 0.05 + k * 0.8, b.userData.z); });
        },
        labels: [{ key: 'chem', pos: V(-1.4, 1.1, 0.5) }, { key: 'rinse', pos: V(0, 1.1, 0.5) }, { key: 'dry', pos: V(1.4, 1.1, 0.5) }, { key: 'cassette', pos: V(0, 2.2, 0) }],
        target: V(0, 0.9, 0), radius: 4.8
      };
    },

    /* Dicing saw: spinning diamond blade cutting streets under a water jet */
    dicing(THREE, K, s) {
      const { M, box, cyl, ball, V, metal, wafer } = K;
      s.add(cyl(1.4, 0.1, M(0x334155), 0, 0.3, 0));
      const w = cyl(1.2, 0.03, wafer, 0, 0.37, 0);
      s.add(w);
      const kerfs = [];
      for (let i = 0; i < 9; i++) { const k = box(2.3, 0.006, 0.025, M(0x0f172a), 0, 0.39, -1.0 + i * 0.25); k.scale.x = 0.001; s.add(k); kerfs.push(k); }
      const spindle = new THREE.Group();
      const blade = cyl(0.38, 0.015, M(0xe5e7eb, { metalness: 0.95, roughness: 0.15 }), 0, 0, 0, 48);
      blade.rotation.x = Math.PI / 2;
      spindle.add(blade);
      spindle.add(box(0.3, 0.3, 0.35, metal, 0, 0.1, 0.25));
      s.add(spindle);
      const spray = [];
      for (let i = 0; i < 16; i++) { const d = ball(0.025, M(0x93c5fd, { transparent: true, opacity: 0.7 })); d.userData = { o: Math.random(), a: Math.random() * 6.28 }; s.add(d); spray.push(d); }
      return {
        update(dt, time) {
          blade.rotation.y += dt * 40;
          const cut = (time * 0.25) % 9;
          const line = Math.floor(cut);
          const prog = cut - line;
          kerfs.forEach((k, i) => { k.scale.x = i < line ? 1 : i === line ? Math.max(0.001, prog) : 0.001; k.position.x = i === line ? -1.15 + prog * 1.15 : 0; });
          const z = -1.0 + line * 0.25;
          const x = -1.15 + prog * 2.3;
          spindle.position.set(x, 0.72, z);
          spray.forEach((d) => { const k = (time * 2 + d.userData.o) % 1; d.position.set(x + Math.cos(d.userData.a) * k * 0.4, 0.42 + Math.sin(k * Math.PI) * 0.25, z + Math.sin(d.userData.a) * k * 0.4); });
          if (line === 0 && prog < 0.02) kerfs.forEach((k) => { k.scale.x = 0.001; });
        },
        labels: [{ key: 'blade', pos: V(0, 1.3, -0.3) }, { key: 'streets', pos: V(-1.1, 0.45, 0.8) }, { key: 'spray', pos: V(0.8, 0.9, 0.6) }, { key: 'dies', pos: V(0.6, 0.42, -0.6) }],
        target: V(0, 0.5, 0), radius: 4
      };
    },

    /* Chip-on-wafer bonding: bond head places HBM stacks next to the GPU die on the interposer */
    bonding(THREE, K, s) {
      const { M, glow, box, ball, V, metal } = K;
      s.add(box(3.2, 0.12, 2.2, M(0x94a3b8, { metalness: 0.6, roughness: 0.3 }), 0, 0.3, 0));
      const gpu = box(1.0, 0.12, 1.2, M(0x1e293b, { metalness: 0.4 }), 0, 0.42, 0);
      s.add(gpu);
      const bumpMat = M(0xd1d5db, { metalness: 1, roughness: 0.2 });
      for (let i = 0; i < 8; i++) for (let j = 0; j < 4; j++) s.add(ball(0.025, bumpMat, -1.25 + i * 0.07 + (j % 2) * 0.035, 0.375, 0.25 + j * 0.08));
      const slots = [[-0.95, -0.35], [-0.95, 0.35], [0.95, -0.35], [0.95, 0.35]];
      const hbmMat = M(0x2647a6);
      const stackOf = () => { const g = new THREE.Group(); for (let k = 0; k < 8; k++) g.add(box(0.5, 0.035, 0.55, k % 2 ? hbmMat : M(0x3b5fd0), 0, k * 0.038, 0)); return g; };
      const placed = slots.map((p) => { const g = stackOf(); g.position.set(p[0], 0.38, p[1]); g.visible = false; s.add(g); return g; });
      const head = new THREE.Group();
      head.add(box(0.6, 0.35, 0.6, M(0xf97316), 0, 0.5, 0));
      head.add(box(0.1, 1.2, 0.1, metal, 0, 1.2, 0));
      const carried = stackOf();
      head.add(carried);
      const heat = box(0.55, 0.02, 0.6, glow(0xff7a1a, 0.8), 0, -0.02, 0);
      head.add(heat);
      s.add(head);
      return {
        update(dt, time) {
          const t2 = time * 0.3;
          const idx = Math.floor(t2) % 5;
          const c = t2 % 1;
          if (idx === 4) { placed.forEach((g) => { g.visible = false; }); head.position.set(0, 1.6, -1.6); carried.visible = true; heat.visible = false; return; }
          placed.forEach((g, i) => { g.visible = i < idx || (i === idx && c > 0.65); });
          const p = slots[idx];
          const fromX = 0;
          const fromZ = -1.6;
          let x; let z; let y;
          if (c < 0.4) { const k = c / 0.4; x = fromX + (p[0] - fromX) * k; z = fromZ + (p[1] - fromZ) * k; y = 1.6; }
          else if (c < 0.65) { x = p[0]; z = p[1]; y = 1.6 - (c - 0.4) / 0.25 * (1.6 - 0.38); }
          else { x = p[0]; z = p[1]; y = 0.38 + (c - 0.65) / 0.35 * 1.2; }
          head.position.set(x, y, z);
          carried.visible = c < 0.65;
          heat.visible = c > 0.55 && c < 0.7;
        },
        labels: [{ key: 'head', pos: V(0, 2.4, -1.0) }, { key: 'hbm', pos: V(-0.95, 0.85, -0.35) }, { key: 'gpu', pos: V(0, 0.6, 0) }, { key: 'bumps', pos: V(-1.1, 0.4, 0.9) }, { key: 'interposer', pos: V(1.4, 0.38, 1.0) }],
        target: V(0, 0.7, 0), radius: 4.4
      };
    },

    /* Reflow: solder bumps melt as the heat zone passes, then the joint forms */
    reflow(THREE, K, s) {
      const { M, glow, box, ball, V } = K;
      s.add(box(3.4, 0.08, 1.6, M(0x166534), 0, 0.3, 0));
      const balls = [];
      for (let i = 0; i < 10; i++) for (let j = 0; j < 5; j++) { const b = ball(0.07, M(0xcbd5e1, { metalness: 0.9, roughness: 0.2 }), -1.35 + i * 0.3, 0.4, -0.6 + j * 0.3); s.add(b); balls.push(b); }
      const die = box(3.1, 0.15, 1.5, M(0x1e293b, { metalness: 0.4 }), 0, 0.56, 0);
      s.add(die);
      const zone = box(0.6, 1.2, 1.9, glow(0xff7a1a, 0.18), 0, 0.6, 0);
      s.add(zone);
      return {
        update(dt, time) {
          const c = (time * 0.18) % 1;
          const zx = -2.0 + c * 4.0;
          zone.position.x = zx;
          balls.forEach((b) => {
            const hot = Math.max(0, 1 - Math.abs(b.position.x - zx) / 0.6);
            const melted = b.position.x < zx;
            const sq = melted ? 0.55 : 1;
            b.scale.set(melted ? 1.2 : 1, sq, melted ? 1.2 : 1);
            b.material.emissive.setRGB(hot * 0.8, hot * 0.35, 0);
            b.position.y = melted ? 0.38 : 0.4;
          });
          die.position.y = 0.56 - Math.min(1, c * 1.2) * 0.03;
        },
        labels: [{ key: 'bumps', pos: V(-1.35, 0.5, 0.9) }, { key: 'zone', pos: V(0, 1.4, 0) }, { key: 'die', pos: V(1.2, 0.7, 0.8) }, { key: 'substrate', pos: V(1.6, 0.3, -0.9) }],
        target: V(0, 0.5, 0), radius: 4.2
      };
    },

    /* Wafer probe: probe-card needles touch each die; the map fills in green and red */
    probe(THREE, K, s) {
      const { M, glow, box, cyl, V, rod, metal } = K;
      const chuck = new THREE.Group();
      chuck.add(cyl(1.3, 0.15, M(0x64748b), 0, 0, 0));
      const dies = [];
      for (let i = -4; i <= 4; i++) for (let j = -4; j <= 4; j++) {
        if (Math.hypot(i, j) > 4.3) continue;
        const d = box(0.24, 0.02, 0.24, M(0x6d5fb3, { metalness: 0.6, emissive: 0x1a1240 }), i * 0.27, 0.09, j * 0.27);
        d.userData.bad = Math.random() < 0.12;
        chuck.add(d);
        dies.push(d);
      }
      chuck.position.y = 0.4;
      s.add(chuck);
      const card = new THREE.Group();
      card.add(cyl(0.9, 0.06, M(0x16a34a, { transparent: true, opacity: 0.4, depthWrite: false }), 0, 0, 0));
      card.add(cyl(0.35, 0.07, M(0x0f172a), 0, 0, 0));
      for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; card.add(rod(V(Math.cos(a) * 0.32, 0, Math.sin(a) * 0.32), V(Math.cos(a) * 0.09, -0.26, Math.sin(a) * 0.09), 0.008, metal)); }
      card.position.y = 0.82;
      s.add(card);
      s.add(box(1.5, 0.4, 1.5, M(0xf97316, { transparent: true, opacity: 0.45, depthWrite: false }), 0, 1.75, 0));
      s.add(box(0.2, 0.7, 0.2, metal, 0, 1.2, 0));
      const spark = glow(0xfde68a, 0.9);
      const contact = cyl(0.12, 0.01, spark, 0, 0.56, 0);
      s.add(contact);
      let step = -1;
      let acc = 0;
      return {
        update(dt) {
          acc += dt;
          if (acc > 0.32) {
            acc = 0;
            step = (step + 1) % (dies.length + 4);
            if (step === 0) dies.forEach((d) => { d.material.color.setHex(0x6d5fb3); d.material.emissive.setHex(0x1a1240); });
            const d = dies[Math.min(step, dies.length - 1)];
            if (step < dies.length) {
              chuck.position.x = -d.position.x;
              chuck.position.z = -d.position.z;
              d.material.color.setHex(d.userData.bad ? 0xef4444 : 0x22c55e);
              d.material.emissive.setHex(d.userData.bad ? 0x450a0a : 0x052e16);
            }
          }
          chuck.position.y = acc < 0.1 ? 0.43 : 0.4;
          contact.visible = acc < 0.1;
        },
        labels: [{ key: 'card', pos: V(0.9, 0.95, 0) }, { key: 'needles', pos: V(0, 0.7, 0.4) }, { key: 'map', pos: V(-1.1, 0.5, 0.9) }, { key: 'tester', pos: V(0.75, 1.95, 0.75) }],
        target: V(0, 0.8, 0), radius: 4.2
      };
    },

    /* Final test: the handler plunges a chip into a socket of pogo pins; signals run on the load board */
    ft(THREE, K, s) {
      const { M, glow, box, cyl, V, metal } = K;
      s.add(box(3.0, 0.1, 2.0, M(0x14532d), 0, 0.3, 0));
      const traces = [];
      for (let i = 0; i < 8; i++) { const tr = box(1.2, 0.012, 0.03, glow(0x22d3ee, 0.3), -0.9 + (i % 2) * 1.8, 0.36, -0.7 + i * 0.2); s.add(tr); traces.push(tr); }
      s.add(box(0.9, 0.25, 0.9, M(0x0f172a), 0, 0.47, 0));
      for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) s.add(cyl(0.02, 0.12, metal, -0.25 + i * 0.1, 0.62, -0.25 + j * 0.1, 8));
      const plunger = new THREE.Group();
      plunger.add(box(0.6, 0.5, 0.6, M(0xf97316), 0, 0.4, 0));
      plunger.add(box(0.1, 1.0, 0.1, metal, 0, 1.1, 0));
      const chip = box(0.55, 0.06, 0.55, M(0x1e293b, { metalness: 0.4 }), 0, 0.12, 0);
      plunger.add(chip);
      s.add(plunger);
      const result = box(0.4, 0.4, 0.05, glow(0x22c55e), 1.2, 1.2, -0.8);
      s.add(result);
      return {
        update(dt, time) {
          const c = (time * 0.35) % 1;
          const y = c < 0.25 ? 1.6 - c / 0.25 * 0.95 : c < 0.75 ? 0.65 : 0.65 + (c - 0.75) / 0.25 * 0.95;
          plunger.position.y = y;
          const testing = c >= 0.25 && c < 0.75;
          traces.forEach((tr, i) => { tr.material.opacity = testing ? 0.3 + Math.abs(Math.sin(time * 12 + i)) * 0.7 : 0.15; });
          const pass = Math.floor(time * 0.35) % 4 !== 2;
          result.material.color.setHex(pass ? 0x22c55e : 0xef4444);
          result.material.emissive.setHex(pass ? 0x22c55e : 0xef4444);
          result.visible = c > 0.7;
        },
        labels: [{ key: 'plunger', pos: V(0, 2.2, 0) }, { key: 'socket', pos: V(-0.6, 0.7, 0.6) }, { key: 'board', pos: V(1.2, 0.4, 0.9) }, { key: 'result', pos: V(1.2, 1.55, -0.8) }],
        target: V(0, 0.8, 0), radius: 4.2
      };
    }
  };

  /* ---------- mask shop and HBM fab ---------- */
  Object.assign(BUILDERS, {
    /* Co-packaged optics: light pulses leave the GPU through optical engines and fibres instead of copper */
    cpo(THREE, K, s) {
      const { M, glow, box, cyl, ball, V, rod } = K;
      s.add(box(3.4, 0.12, 3.4, M(0x166534), 0, 0.2, 0));
      s.add(box(2.2, 0.06, 2.2, M(0x94a3b8, { metalness: 0.6, roughness: 0.3 }), 0, 0.3, 0));
      s.add(box(1.0, 0.16, 1.0, M(0x1e293b, { metalness: 0.4 }), 0, 0.41, 0));
      [[-0.66, -0.3], [-0.66, 0.3], [0.66, -0.3], [0.66, 0.3]].forEach((p) => {
        for (let k = 0; k < 4; k++) s.add(box(0.26, 0.05, 0.36, k % 2 ? M(0x3b5fd0) : M(0x1d4ed8), p[0], 0.36 + k * 0.05, p[1]));
      });
      const engines = [];
      const pulses = [];
      const pulseMat = glow(0xfde047);
      const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
      dirs.forEach((d, i) => {
        const ex = d[0] * 1.35;
        const ez = d[1] * 1.35;
        const eng = box(0.42, 0.18, 0.42, M(0x312e81, { emissive: 0x7c3aed, emissiveIntensity: 0.5 }), ex, 0.42, ez);
        s.add(eng);
        engines.push(eng);
        // copper-free hop from the GPU edge to the optical engine
        s.add(rod(V(d[0] * 0.5, 0.42, d[1] * 0.5), V(ex - d[0] * 0.21, 0.42, ez - d[1] * 0.21), 0.03, M(0xd97706, { metalness: 0.8 })));
        // fibre ribbon out of the package
        const a = V(ex + d[0] * 0.21, 0.45, ez + d[1] * 0.21);
        const b = V(ex + d[0] * 1.6, 0.6, ez + d[1] * 1.6);
        s.add(rod(a, b, 0.035, M(0xfacc15, { transparent: true, opacity: 0.55 })));
        for (let k = 0; k < 3; k++) {
          const p = ball(0.06, pulseMat, a.x, a.y, a.z);
          p.userData = { a, b, off: k / 3 + i * 0.07 };
          s.add(p);
          pulses.push(p);
        }
      });
      // external laser source feeding the engines
      s.add(box(0.5, 0.35, 0.35, M(0x475569), -1.9, 0.38, 1.9));
      s.add(cyl(0.05, 0.06, glow(0xef4444), -1.64, 0.42, 1.9, 12));
      return {
        update(dt, time) {
          pulses.forEach((p) => {
            const u = (time * 0.5 + p.userData.off) % 1;
            p.position.lerpVectors(p.userData.a, p.userData.b, u);
            p.scale.setScalar(0.6 + 0.6 * Math.sin(u * Math.PI));
          });
          engines.forEach((e, i) => { e.material.emissiveIntensity = 0.4 + 0.8 * Math.max(0, Math.sin(time * 5 + i)); });
        },
        labels: [{ key: 'gpu', pos: V(0, 0.65, 0) }, { key: 'hbm', pos: V(-0.66, 0.7, -0.3) }, { key: 'engine', pos: V(1.35, 0.7, 0) },
          { key: 'fibre', pos: V(0, 0.8, 2.6) }, { key: 'laser', pos: V(-1.9, 0.75, 1.9) }, { key: 'substrate', pos: V(1.6, 0.3, -1.6) }],
        target: V(0, 0.45, 0), radius: 5.8
      };
    },

    /* E-beam writer: the electron column draws the pattern line by line into resist on the mask blank */
    ebeam(THREE, K, s) {
      const { M, glow, glass, box, cyl, V, rod, metal } = K;
      s.add(cyl(0.45, 0.25, M(0x475569), 0, 3.3, 0));
      for (let i = 0; i < 4; i++) s.add(cyl(0.34 - i * 0.04, 0.35, i % 2 ? metal : M(0x64748b), 0, 2.95 - i * 0.38, 0));
      s.add(cyl(0.9, 1.9, glass(0xbfe3ff, 0.1), 0, 1.6, 0));
      const plate = new THREE.Group();
      plate.add(box(1.6, 0.08, 1.6, M(0xd9f1ff, { transparent: true, opacity: 0.6 }), 0, 0, 0));
      plate.add(box(1.5, 0.01, 1.5, M(0x1f2937, { metalness: 0.8, roughness: 0.25 }), 0, 0.045, 0));
      const resist = box(1.5, 0.01, 1.5, M(0xf472b6, { transparent: true, opacity: 0.35 }), 0, 0.055, 0);
      plate.add(resist);
      const written = [];
      for (let r = 0; r < 6; r++) for (let c = 0; c < 6; c++) {
        const w = box(0.16, 0.012, 0.07, glow(0x22d3ee, 0.9), -0.6 + c * 0.24, 0.065, -0.6 + r * 0.24);
        w.visible = false;
        plate.add(w);
        written.push(w);
      }
      plate.position.y = 0.7;
      s.add(plate);
      s.add(box(2.0, 0.3, 2.0, M(0x334155), 0, 0.5, 0));
      const beam = rod(V(0, 1.85, 0), V(0, 0.78, 0), 0.012, glow(0x60a5fa, 0.9));
      s.add(beam);
      const spot = cyl(0.05, 0.01, glow(0x93c5fd), 0, 0.77, 0);
      s.add(spot);
      return {
        update(dt, time) {
          const k = (time * 0.18) % 1;
          const idx = Math.floor(k * written.length);
          written.forEach((w, i) => { w.visible = i < idx; });
          const cur = written[Math.min(idx, written.length - 1)];
          plate.position.x = -cur.position.x + Math.sin(time * 18) * 0.05;
          plate.position.z = -cur.position.z;
          beam.material.opacity = 0.5 + Math.abs(Math.sin(time * 30)) * 0.4;
        },
        labels: [{ key: 'column', pos: V(0.4, 3.0, 0) }, { key: 'beam', pos: V(0.15, 1.3, 0) }, { key: 'mask', pos: V(-0.9, 0.78, 0.6) }, { key: 'stage', pos: V(1.0, 0.5, 0.8) }],
        target: V(0, 1.5, 0), radius: 5.4
      };
    },

    /* Mask inspection: light scans two identical dies and flags where they differ */
    inspect(THREE, K, s) {
      const { M, glow, box, cyl, V, metal } = K;
      s.add(box(3.0, 0.08, 1.7, M(0xd9f1ff, { transparent: true, opacity: 0.55 }), 0, 0.5, 0));
      const pat = M(0x1f2937, { metalness: 0.8, roughness: 0.25 });
      const defects = [];
      [-0.75, 0.75].forEach((cx, die) => {
        for (let r = 0; r < 5; r++) for (let c = 0; c < 5; c++) {
          if ((r * 3 + c * 5) % 4 === 0) continue;
          s.add(box(0.18, 0.012, 0.1, pat, cx - 0.5 + c * 0.25, 0.55, -0.5 + r * 0.25));
        }
        if (die === 1) {
          const d = box(0.09, 0.02, 0.09, glow(0xef4444, 0.95), cx - 0.25, 0.56, 0.25);
          d.visible = false;
          s.add(d);
          defects.push(d);
        }
      });
      const gantry = new THREE.Group();
      gantry.add(box(0.08, 1.0, 0.08, metal, -1.6, 0.5, 0));
      gantry.add(box(0.08, 1.0, 0.08, metal, 1.6, 0.5, 0));
      gantry.add(box(3.3, 0.14, 0.2, M(0x64748b), 0, 1.05, 0));
      const lensL = cyl(0.12, 0.45, M(0x0f172a), -0.75, 0.75, 0);
      const lensR = cyl(0.12, 0.45, M(0x0f172a), 0.75, 0.75, 0);
      gantry.add(lensL);
      gantry.add(lensR);
      const light = box(3.0, 0.01, 0.08, glow(0x22d3ee, 0.6), 0, 0.03, 0);
      gantry.add(light);
      gantry.position.y = 0.52;
      s.add(gantry);
      const alarm = box(0.4, 0.25, 0.05, glow(0xef4444), 1.6, 1.9, -0.6);
      s.add(alarm);
      return {
        update(dt, time) {
          const z = Math.sin(time * 0.6) * 0.62;
          gantry.position.z = z;
          const hit = Math.abs(z - 0.25) < 0.1;
          defects.forEach((d) => { if (hit) d.visible = true; });
          if (Math.sin(time * 0.6) < -0.95) defects.forEach((d) => { d.visible = false; });
          alarm.visible = defects.some((d) => d.visible) && Math.sin(time * 8) > 0;
        },
        labels: [{ key: 'optics', pos: V(-0.75, 1.9, 0) }, { key: 'ref', pos: V(-1.25, 0.6, 0.8) }, { key: 'test', pos: V(1.25, 0.6, 0.8) }, { key: 'defect', pos: V(0.5, 0.75, 0.35) }],
        target: V(0, 0.8, 0), radius: 4.4
      };
    },

    /* HBM stacking: DRAM dies with TSVs are bonded one by one on the base die */
    stack(THREE, K, s) {
      const { M, glow, box, cyl, V, metal } = K;
      s.add(box(1.8, 0.12, 1.8, M(0x475569), 0, 0.3, 0));
      const base = box(1.2, 0.1, 1.3, M(0x166534), 0, 0.42, 0);
      s.add(base);
      const dieMat = [M(0x2647a6), M(0x3b5fd0)];
      const dies = [];
      const tsvMat = glow(0xfbbf24, 0.9);
      for (let k = 0; k < 8; k++) {
        const g = new THREE.Group();
        g.add(box(1.1, 0.08, 1.2, dieMat[k % 2], 0, 0, 0));
        for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) g.add(cyl(0.025, 0.1, tsvMat, -0.36 + i * 0.24, 0, -0.3 + j * 0.3, 8));
        g.position.y = 0.52 + k * 0.1;
        g.visible = false;
        s.add(g);
        dies.push(g);
      }
      const head = new THREE.Group();
      head.add(box(1.3, 0.35, 1.4, M(0xf97316), 0, 0.2, 0));
      head.add(box(0.15, 1.2, 0.15, metal, 0, 0.95, 0));
      const carried = box(1.1, 0.08, 1.2, dieMat[0], 0, -0.02, 0);
      head.add(carried);
      const heat = box(1.1, 0.02, 1.2, glow(0xff7a1a, 0.7), 0, -0.07, 0);
      head.add(heat);
      s.add(head);
      return {
        update(dt, time) {
          const tt = time * 0.45;
          const n = Math.floor(tt) % 10;
          const c = tt % 1;
          dies.forEach((d, i) => { d.visible = i < n || (i === n && c > 0.55); });
          const top = 0.52 + Math.min(n, 8) * 0.1;
          head.position.y = n >= 8 ? 2.4 : c < 0.55 ? 2.4 - (c / 0.55) * (2.4 - top - 0.04) : top + 0.04 + ((c - 0.55) / 0.45) * (2.4 - top);
          carried.visible = n < 8 && c < 0.55;
          heat.visible = n < 8 && c > 0.4 && c < 0.6;
        },
        labels: [{ key: 'head', pos: V(0.8, 2.6, 0) }, { key: 'dram', pos: V(-0.8, 0.9, 0.6) }, { key: 'tsv', pos: V(0.4, 0.8, 0.7) }, { key: 'base', pos: V(0.8, 0.45, 0.7) }],
        target: V(0, 1.1, 0), radius: 4.4
      };
    },

    /* Wafer thinning: a diamond grinding wheel takes the wafer down to tens of microns */
    thin(THREE, K, s) {
      const { M, box, cyl, ball, V, metal, wafer } = K;
      const chuck = cyl(1.3, 0.2, M(0x475569), 0, 0.4, 0);
      s.add(chuck);
      const w = cyl(1.15, 0.12, wafer, 0, 0.56, 0);
      s.add(w);
      const wheel = new THREE.Group();
      wheel.add(cyl(0.7, 0.18, metal, 0, 0, 0));
      for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; wheel.add(box(0.14, 0.08, 0.08, M(0x334155), Math.cos(a) * 0.62, -0.12, Math.sin(a) * 0.62)); }
      wheel.add(cyl(0.12, 1.2, metal, 0, 0.7, 0));
      wheel.position.set(0.5, 0.9, 0);
      s.add(wheel);
      const drops = [];
      for (let i = 0; i < 18; i++) { const d = ball(0.03, M(0x93c5fd, { transparent: true, opacity: 0.7 })); d.userData = { a: Math.random() * 6.28, o: Math.random() }; s.add(d); drops.push(d); }
      const gauge = box(0.5, 0.3, 0.05, M(0x0f172a), -1.3, 1.4, -0.4);
      s.add(gauge);
      return {
        update(dt, time) {
          chuck.rotation.y += dt * 2;
          wheel.rotation.y -= dt * 12;
          const k = (time * 0.08) % 1;
          w.scale.y = 1 - k * 0.8;
          w.position.y = 0.5 + 0.06 * w.scale.y;
          wheel.position.y = w.position.y + 0.06 * w.scale.y + 0.21;
          drops.forEach((d) => { const q = (time * 1.2 + d.userData.o) % 1; d.position.set(0.5 + Math.cos(d.userData.a) * q * 1.2, wheel.position.y - 0.15 + Math.sin(q * Math.PI) * 0.3, Math.sin(d.userData.a) * q * 1.2); });
        },
        labels: [{ key: 'wheel', pos: V(0.5, 1.9, 0) }, { key: 'wafer', pos: V(-0.9, 0.7, 0.6) }, { key: 'coolant', pos: V(1.3, 1.0, 0.8) }, { key: 'chuck', pos: V(-1.2, 0.35, -0.7) }],
        target: V(0, 0.8, 0), radius: 4.4
      };
    }
  });

  function build(THREE, id) {
    const K = kit(THREE);
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0b1220);
    scene.fog = new THREE.Fog(0x0b1220, 9, 18);
    scene.add(new THREE.HemisphereLight(0xdbeafe, 0x1e293b, 0.9));
    const key = new THREE.DirectionalLight(0xffffff, 0.7);
    key.position.set(4, 6, 5);
    scene.add(key);
    const grid = new THREE.GridHelper(12, 24, 0x22d3ee, 0x1e293b);
    grid.material.transparent = true;
    grid.material.opacity = 0.35;
    scene.add(grid);
    // a soft cyan pool of light under the model so it sits on the grid instead of floating
    if (typeof document !== 'undefined') {
      const c = document.createElement('canvas');
      c.width = c.height = 128;
      const g = c.getContext('2d');
      const gr = g.createRadialGradient(64, 64, 4, 64, 64, 64);
      gr.addColorStop(0, 'rgba(34,211,238,0.32)'); gr.addColorStop(0.5, 'rgba(34,211,238,0.1)'); gr.addColorStop(1, 'rgba(34,211,238,0)');
      g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
      const pool = new THREE.Mesh(new THREE.PlaneGeometry(7, 7), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false }));
      pool.rotation.x = -Math.PI / 2;
      pool.position.y = 0.003;
      scene.add(pool);
    }
    const r = BUILDERS[id](THREE, K, scene);
    return { scene, update: r.update, labels: r.labels, target: r.target, radius: r.radius };
  }

  root.FabInside = { has: (id) => Object.prototype.hasOwnProperty.call(BUILDERS, id), build, IDS: Object.keys(BUILDERS) };
})(typeof self !== 'undefined' ? self : this);
