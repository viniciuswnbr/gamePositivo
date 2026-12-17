// ============================================================
// COTOCOPOSITIVO SIMULATOR (3D) — Fábrica de Assets 3D Estilo The Sims
// ============================================================
window.Meshes3D = (function () {
  const TILE = 1.5;

  function mat(color, opts) {
    return new THREE.MeshStandardMaterial(
      Object.assign({ color: color, roughness: 0.62, metalness: 0.06 }, opts || {})
    );
  }

  function box(w, h, d, color, opts) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(color, opts));
    m.castShadow = true;
    m.receiveShadow = true;
    return m;
  }

  function cyl(rt, rb, h, segs, color, opts) {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, segs || 12), mat(color, opts));
    m.castShadow = true;
    m.receiveShadow = true;
    return m;
  }

  function sph(r, color, opts) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 12), mat(color, opts));
    m.castShadow = true;
    m.receiveShadow = true;
    return m;
  }

  function gridToWorld(gx, gz, gridW, gridH) {
    return {
      x: (gx - gridW / 2 + 0.5) * TILE,
      z: (gz - gridH / 2 + 0.5) * TILE
    };
  }

  function createFloorTexture(gridW, gridH, entrance) {
    const canvas = document.createElement('canvas');
    const px = 48;
    canvas.width = gridW * px;
    canvas.height = gridH * px;
    const ctx = canvas.getContext('2d');

    for (let z = 0; z < gridH; z++) {
      for (let x = 0; x < gridW; x++) {
        const even = (x + z) % 2 === 0;
        ctx.fillStyle = even ? '#efe6d8' : '#e5d9c6';
        ctx.fillRect(x * px, z * px, px, px);
        ctx.strokeStyle = 'rgba(130, 112, 88, 0.2)';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(x * px + 1, z * px + 1, px - 2, px - 2);
      }
    }

    // Tapete de boas-vindas na entrada
    ctx.fillStyle = '#bfdbfe';
    ctx.fillRect((entrance.x - 0.5) * px, entrance.z * px + 4, 2 * px, px - 8);
    ctx.strokeStyle = '#2563eb';
    ctx.lineWidth = 3;
    ctx.strokeRect((entrance.x - 0.5) * px + 2, entrance.z * px + 6, 2 * px - 4, px - 12);

    const tex = new THREE.CanvasTexture(canvas);
    tex.anisotropy = 4;
    return tex;
  }

  function createLockedStripeTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 128;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#fecaca';
    ctx.fillRect(0, 0, 128, 128);
    ctx.strokeStyle = 'rgba(220, 38, 38, 0.25)';
    ctx.lineWidth = 14;
    for (let i = -128; i < 256; i += 32) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i + 128, 128);
      ctx.stroke();
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(2, 2);
    return tex;
  }

  const lockedFloorTex = createLockedStripeTexture();

  function createSignTexture(text) {
    const canvas = document.createElement('canvas');
    canvas.width = 640;
    canvas.height = 112;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#eff6ff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.strokeStyle = '#2563eb';
    ctx.lineWidth = 10;
    ctx.strokeRect(5, 5, canvas.width - 10, canvas.height - 10);
    ctx.fillStyle = '#1e3a8a';
    ctx.font = 'bold 38px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, canvas.width / 2, canvas.height / 2 + 2);
    const tex = new THREE.CanvasTexture(canvas);
    tex.anisotropy = 4;
    return tex;
  }

  function createStylizedTree(scale) {
    const g = new THREE.Group();
    const trunk = cyl(0.2, 0.3, 1.6, 8, 0x8d5b4c);
    trunk.position.y = 0.8;
    g.add(trunk);
    const c1 = sph(1.05, 0x4caf50, { roughness: 0.85 });
    c1.position.set(0, 2.0, 0);
    const c2 = sph(0.8, 0x66bb6a, { roughness: 0.85 });
    c2.position.set(0.45, 2.5, 0.25);
    const c3 = sph(0.75, 0x81c784, { roughness: 0.85 });
    c3.position.set(-0.45, 2.4, -0.2);
    g.add(c1, c2, c3);
    g.scale.setScalar(scale || 1);
    return g;
  }

  // ---------- AMBIENTE DO IMÓVEL (ADAPTA AOS 3 NÍVEIS) ----------
  function createClinicEnvironment(levelCfg) {
    const group = new THREE.Group();
    const gridW = levelCfg.gridW;
    const gridH = levelCfg.gridH;
    const entrance = levelCfg.entrance;
    const W = gridW * TILE;
    const H = gridH * TILE;
    const entWorld = gridToWorld(entrance.x, entrance.z, gridW, gridH);

    // Gramado externo vibrante
    const lawn = new THREE.Mesh(
      new THREE.PlaneGeometry(W + 52, H + 52),
      mat(0x63b856, { roughness: 0.92 })
    );
    lawn.rotation.x = -Math.PI / 2;
    lawn.position.y = -0.09;
    lawn.receiveShadow = true;
    group.add(lawn);

    // Calçada & rua frontal
    const sidewalk = box(W + 34, 0.14, 3.2, 0xdcd6cb, { roughness: 0.85 });
    sidewalk.position.set(0, -0.02, H / 2 + 5.8);
    group.add(sidewalk);

    const road = box(W + 52, 0.08, 5.6, 0x64748b, { roughness: 0.9 });
    road.position.set(0, -0.06, H / 2 + 10.2);
    group.add(road);

    // Pedras do jardim até a entrada
    for (let s = 0; s < 4; s++) {
      const stone = box(2.8, 0.1, 0.95, 0xf3ead8, { roughness: 0.8 });
      stone.position.set(entWorld.x, -0.02, H / 2 + 0.8 + s * 1.15);
      group.add(stone);
    }

    // Fundação arquitetônica
    const base = box(W + 0.8, 0.22, H + 0.8, 0xcabca4, { roughness: 0.8 });
    base.position.set(0, -0.11, 0);
    group.add(base);

    // Piso interno
    const floorTex = createFloorTexture(gridW, gridH, entrance);
    const floorMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(W, H),
      new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.68, metalness: 0.02 })
    );
    floorMesh.rotation.x = -Math.PI / 2;
    floorMesh.position.y = 0.005;
    floorMesh.receiveShadow = true;
    group.add(floorMesh);

    // Paredes externas estilo The Sims (Norte e Oeste altas; Leste e Sul cutaway baixas)
    const wallColor = 0xfef9f0;
    const trimColor = 0x2563eb;
    const wallT = 0.26;
    const highH = 2.4;
    const cutH = 0.56;

    // Parede Norte
    const north = box(W + wallT * 2, highH, wallT, wallColor);
    north.position.set(0, highH / 2, -H / 2 - wallT / 2);
    const northTrim = box(W + wallT * 2 + 0.08, 0.16, wallT + 0.06, trimColor);
    northTrim.position.set(0, highH + 0.08, -H / 2 - wallT / 2);
    group.add(north, northTrim);

    // Janelas panorâmicas na parede norte
    const winCount = Math.floor(gridW / 4);
    for (let i = 0; i < winCount; i++) {
      const wx = -W / 2 + (W / (winCount + 1)) * (i + 1);
      const frame = box(2.1, 1.25, 0.32, 0x3b82f6);
      frame.position.set(wx, 1.38, -H / 2 - wallT / 2);
      const glass = box(1.88, 1.04, 0.35, 0xbae6fd, {
        roughness: 0.15,
        emissive: 0x60a5fa,
        emissiveIntensity: 0.18
      });
      glass.position.set(wx, 1.38, -H / 2 - wallT / 2);
      group.add(frame, glass);
    }

    // Parede Oeste
    const west = box(wallT, highH, H + wallT * 2, wallColor);
    west.position.set(-W / 2 - wallT / 2, highH / 2, 0);
    const westTrim = box(wallT + 0.06, 0.16, H + wallT * 2, trimColor);
    westTrim.position.set(-W / 2 - wallT / 2, highH + 0.08, 0);
    group.add(west, westTrim);

    // Parede Leste (cutaway)
    const east = box(wallT, cutH, H + wallT * 2, wallColor);
    east.position.set(W / 2 + wallT / 2, cutH / 2, 0);
    const eastTrim = box(wallT + 0.06, 0.1, H + wallT * 2, trimColor);
    eastTrim.position.set(W / 2 + wallT / 2, cutH + 0.05, 0);
    group.add(east, eastTrim);

    // Parede Sul (cutaway com vão na entrada)
    const doorGap = TILE * 2.2;
    const leftEdge = -W / 2;
    const rightEdge = W / 2;
    const gapL = entWorld.x - doorGap / 2;
    const gapR = entWorld.x + doorGap / 2;

    if (gapL > leftEdge) {
      const lenL = gapL - leftEdge;
      const segL = box(lenL, cutH, wallT, wallColor);
      segL.position.set(leftEdge + lenL / 2, cutH / 2, H / 2 + wallT / 2);
      group.add(segL);
    }
    if (rightEdge > gapR) {
      const lenR = rightEdge - gapR;
      const segR = box(lenR, cutH, wallT, wallColor);
      segR.position.set(gapR + lenR / 2, cutH / 2, H / 2 + wallT / 2);
      group.add(segR);
    }

    // Portal + placa @COTOCOPOSITIVO
    const pillarL = box(0.28, 2.35, 0.34, 0x2563eb);
    pillarL.position.set(gapL - 0.12, 1.18, H / 2 + 0.12);
    const pillarR = box(0.28, 2.35, 0.34, 0x2563eb);
    pillarR.position.set(gapR + 0.12, 1.18, H / 2 + 0.12);
    const canopy = box(doorGap + 1.4, 0.2, 1.0, 0xfef9f0);
    canopy.position.set(entWorld.x, 2.42, H / 2 + 0.36);
    group.add(pillarL, pillarR, canopy);

    const signTex = createSignTexture(`@COTOCOPOSITIVO • ${levelCfg.name}`);
    const signBoard = new THREE.Mesh(
      new THREE.BoxGeometry(4.6, 0.68, 0.14),
      [
        mat(0x2563eb),
        mat(0x2563eb),
        mat(0x2563eb),
        mat(0x2563eb),
        new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.35 }),
        mat(0xfef9f0)
      ]
    );
    signBoard.position.set(entWorld.x, 2.82, H / 2 + 0.72);
    signBoard.castShadow = true;
    group.add(signBoard);

    // Árvores ao redor do prédio
    const trees = [
      [-W / 2 - 4.0, -H / 2 - 2.2, 1.1],
      [-W / 2 - 4.8, 2.2, 0.95],
      [W / 2 + 4.0, -H / 2 - 2.0, 1.05],
      [W / 2 + 4.6, 2.0, 0.98],
      [-4.8, -H / 2 - 4.0, 1.15],
      [4.8, -H / 2 - 3.8, 1.0]
    ];
    trees.forEach(([tx, tz, sc]) => {
      const t = createStylizedTree(sc);
      t.position.set(tx, 0, tz);
      group.add(t);
    });

    return group;
  }

  // ---------- SALA BLOQUEADA (VERMELHA + CADEADO 3D) ----------
  function createLockedRoomMesh(room) {
    const group = new THREE.Group();
    const W = room.w * TILE;
    const H = room.h * TILE;

    // Piso listrado vermelho suave
    const floor = new THREE.Mesh(
      new THREE.BoxGeometry(W - 0.08, 0.05, H - 0.08),
      new THREE.MeshStandardMaterial({
        map: lockedFloorTex,
        color: 0xfca5a5,
        roughness: 0.75,
        transparent: true,
        opacity: 0.92
      })
    );
    floor.position.y = 0.03;
    floor.receiveShadow = true;
    group.add(floor);

    // Bordas/paredinhas vermelhas baixas indicando área reservada
    const wallH = 0.42;
    const wallT = 0.12;
    const redMat = mat(0xef4444, { roughness: 0.5 });
    const nW = new THREE.Mesh(new THREE.BoxGeometry(W, wallH, wallT), redMat);
    nW.position.set(0, wallH / 2, -H / 2 + wallT / 2);
    const sW = new THREE.Mesh(new THREE.BoxGeometry(W, wallH, wallT), redMat);
    sW.position.set(0, wallH / 2, H / 2 - wallT / 2);
    const wW = new THREE.Mesh(new THREE.BoxGeometry(wallT, wallH, H), redMat);
    wW.position.set(-W / 2 + wallT / 2, wallH / 2, 0);
    const eW = new THREE.Mesh(new THREE.BoxGeometry(wallT, wallH, H), redMat);
    eW.position.set(W / 2 - wallT / 2, wallH / 2, 0);
    group.add(nW, sW, wW, eW);

    // Cadeado 3D flutuante no centro!
    const padlock = new THREE.Group();
    const lockBody = box(0.75, 0.62, 0.34, 0xdc2626, {
      emissive: 0x991b1b,
      emissiveIntensity: 0.25,
      roughness: 0.35
    });
    lockBody.position.y = 0.85;
    padlock.add(lockBody);

    const shackle = new THREE.Mesh(
      new THREE.TorusGeometry(0.24, 0.075, 8, 16, Math.PI),
      mat(0xfbbf24, { metalness: 0.5, roughness: 0.25 })
    );
    shackle.position.y = 1.15;
    padlock.add(shackle);

    const keyhole = cyl(0.08, 0.08, 0.38, 10, 0xfef08a);
    keyhole.rotation.x = Math.PI / 2;
    keyhole.position.y = 0.85;
    padlock.add(keyhole);

    group.add(padlock);

    return { group, animRefs: { padlock } };
  }

  // ---------- SALA DESBLOQUEADA / ATIVA (AZUL + MÓVEIS + ITENS 3D) ----------
  function createActiveRoomMesh(room, def) {
    const group = new THREE.Group();
    const W = room.w * TILE;
    const H = room.h * TILE;

    // Piso colorido luminoso
    const floor = box(W - 0.06, 0.05, H - 0.06, def.floorColor, { roughness: 0.55 });
    floor.position.y = 0.025;
    group.add(floor);

    // Borda de seleção arquitetônica limpa (sem diagonais!)
    const selBorder = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.BoxGeometry(W + 0.1, 0.16, H + 0.1)),
      new THREE.LineBasicMaterial({ color: 0xf59e0b })
    );
    selBorder.position.y = 0.1;
    selBorder.visible = false;
    group.add(selBorder);

    // Paredes cutaway AZUIS (padrão visual do CotocoPositivo Simulator: Azul = Ativa)
    const wallH = 0.96;
    const wallT = 0.12;
    const wallColor = 0xbfdbfe;
    const capColor = 0x2563eb;
    const doorSide = room.doorSide;
    const doorOffset = room.door.offset;

    function buildWall(side) {
      const isHoriz = side === 'north' || side === 'south';
      const len = isHoriz ? room.w : room.h;
      for (let i = 0; i < len; i++) {
        const isDoor = side === doorSide && i === doorOffset;
        const px = isHoriz
          ? -W / 2 + (i + 0.5) * TILE
          : side === 'west'
          ? -W / 2 + wallT / 2
          : W / 2 - wallT / 2;
        const pz = isHoriz
          ? side === 'north'
            ? -H / 2 + wallT / 2
            : H / 2 - wallT / 2
          : -H / 2 + (i + 0.5) * TILE;

        if (isDoor) {
          const post1 = box(0.14, wallH + 0.16, 0.14, capColor);
          const post2 = box(0.14, wallH + 0.16, 0.14, capColor);
          if (isHoriz) {
            post1.position.set(px - TILE * 0.43, (wallH + 0.16) / 2, pz);
            post2.position.set(px + TILE * 0.43, (wallH + 0.16) / 2, pz);
          } else {
            post1.position.set(px, (wallH + 0.16) / 2, pz - TILE * 0.43);
            post2.position.set(px, (wallH + 0.16) / 2, pz + TILE * 0.43);
          }
          const matDoor = box(
            isHoriz ? TILE * 0.72 : 0.48,
            0.03,
            isHoriz ? 0.48 : TILE * 0.72,
            0x3b82f6
          );
          matDoor.position.set(px, 0.055, pz);
          group.add(post1, post2, matDoor);
        } else {
          const seg = box(isHoriz ? TILE : wallT, wallH, isHoriz ? wallT : TILE, wallColor);
          seg.position.set(px, wallH / 2, pz);
          const cap = box(
            isHoriz ? TILE : wallT + 0.04,
            0.09,
            isHoriz ? wallT + 0.04 : TILE,
            capColor
          );
          cap.position.set(px, wallH + 0.045, pz);
          group.add(seg, cap);
        }
      }
    }

    buildWall('north');
    buildWall('south');
    buildWall('west');
    buildWall('east');

    // Mobília base da sala
    const furn = new THREE.Group();
    const animRefs = { selBorder };

    if (room.type === 'triagem') {
      const desk = box(2.3, 0.86, 0.7, 0xd4a373);
      desk.position.set(-0.6, 0.43, -0.5);
      const top = box(2.42, 0.08, 0.82, 0xffffff);
      top.position.set(-0.6, 0.88, -0.5);
      const monitor = box(0.65, 0.4, 0.06, 0x38bdf8, { emissive: 0x0ea5e9, emissiveIntensity: 0.35 });
      monitor.position.set(-0.6, 1.2, -0.5);
      const rug = cyl(0.95, 0.95, 0.03, 20, 0x93c5fd);
      rug.position.set(0.7, 0.06, 0.35);
      furn.add(desk, top, monitor, rug);
    } else if (room.type === 'descompressao') {
      const rug = cyl(1.6, 1.6, 0.03, 24, 0xa5f3fc);
      rug.position.set(0, 0.06, 0);
      const lounger = box(1.75, 0.34, 0.88, 0x06b6d4);
      lounger.position.set(-0.5, 0.22, -0.6);
      const cushion = box(0.45, 0.32, 0.82, 0x67e8f9);
      cushion.position.set(-1.15, 0.44, -0.6);
      cushion.rotation.z = -0.35;
      furn.add(rug, lounger, cushion);
    } else if (room.type === 'coach') {
      const rug = box(3.0, 0.03, 2.0, 0xc7d2fe);
      rug.position.set(0, 0.06, 0);
      const sofa = box(1.6, 0.42, 0.8, 0x4f46e5);
      sofa.position.set(-0.9, 0.24, -0.8);
      const chair = box(0.9, 0.42, 0.8, 0x818cf8);
      chair.position.set(1.0, 0.24, -0.8);
      const table = cyl(0.45, 0.45, 0.42, 14, 0xc68b59);
      table.position.set(0.05, 0.22, 0.15);
      furn.add(rug, sofa, chair, table);
    } else if (room.type === 'reuniao') {
      const table = box(2.2, 0.72, 1.2, 0xd4a373);
      table.position.set(0, 0.36, -0.2);
      const screen = box(1.8, 0.9, 0.08, 0x10b981, { emissive: 0x059669, emissiveIntensity: 0.2 });
      screen.position.set(0, 1.0, -2.2);
      furn.add(table, screen);
    } else if (room.type === 'motivacao') {
      const rug = cyl(1.6, 1.6, 0.03, 24, 0xfde68a);
      rug.position.set(0, 0.06, 0);
      const podium = box(1.2, 0.88, 0.7, 0xf59e0b);
      podium.position.set(0, 0.44, -1.2);
      const star = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.32, 0),
        mat(0xfde047, { emissive: 0xf59e0b, emissiveIntensity: 0.55 })
      );
      star.position.set(0, 1.65, -1.2);
      furn.add(rug, podium, star);
      animRefs.spinDecor = star;
    } else if (room.type === 'pesquisa') {
      const bench = box(2.6, 0.82, 0.78, 0xf8fafc);
      bench.position.set(0, 0.41, -1.5);
      const pod = cyl(0.55, 0.55, 0.24, 16, 0x0284c7);
      pod.position.set(-0.9, 0.15, 0.4);
      furn.add(bench, pod);
    } else if (room.type === 'streaming') {
      const desk = box(2.1, 0.78, 0.75, 0x1e293b);
      desk.position.set(0, 0.39, -1.0);
      const neon = box(2.2, 0.18, 0.08, 0xec4899, { emissive: 0xdb2777, emissiveIntensity: 0.75 });
      neon.position.set(0, 1.25, -H / 2 + 0.24);
      furn.add(desk, neon);
    } else if (room.type === 'espiritual') {
      const deck = cyl(1.75, 1.75, 0.06, 24, 0xddd6fe);
      deck.position.set(0, 0.06, 0);
      const lotus = sph(0.28, 0xc084fc, { emissive: 0x9333ea, emissiveIntensity: 0.35 });
      lotus.scale.set(1.2, 0.55, 1.2);
      lotus.position.set(0, 0.9, -1.1);
      furn.add(deck, lotus);
      animRefs.spinDecor = lotus;
    }

    // Itens exclusivos instalados aparecem em 3D nos 3 cantos dedicados da sala!
    const itemSlots = [
      [-W / 2 + 0.85, -H / 2 + 0.85],
      [W / 2 - 0.85, -H / 2 + 0.85],
      [W / 2 - 0.85, H / 2 - 0.85]
    ];

    (room.items || []).forEach((itemId, idx) => {
      const pos = itemSlots[idx % itemSlots.length];
      const prop = createRoomItemProp(itemId);
      prop.position.set(pos[0], 0.05, pos[1]);
      furn.add(prop);
    });

    group.add(furn);
    return { group, animRefs };
  }

  // Miniaturas 3D dos itens exclusivos comprados nas salas
  function createRoomItemProp(itemId) {
    const g = new THREE.Group();
    if (itemId === 'tri_ficus') {
      const pot = cyl(0.22, 0.16, 0.36, 10, 0xe07a5f);
      pot.position.y = 0.18;
      const leaves = sph(0.32, 0x16a34a);
      leaves.position.y = 0.62;
      g.add(pot, leaves);
    } else if (itemId === 'tri_bebedouro') {
      const body = box(0.42, 0.85, 0.42, 0xf8fafc);
      body.position.y = 0.42;
      const jug = cyl(0.16, 0.16, 0.38, 12, 0x38bdf8, { transparent: true, opacity: 0.82 });
      jug.position.y = 1.04;
      g.add(body, jug);
    } else if (itemId === 'des_cromo' || itemId === 'str_led') {
      const pole = cyl(0.05, 0.07, 1.35, 8, 0x334155);
      pole.position.y = 0.68;
      const lamp = sph(0.28, 0xfde047, { emissive: 0xf59e0b, emissiveIntensity: 0.75 });
      lamp.position.y = 1.42;
      g.add(pole, lamp);
    } else if (itemId === 'esp_fonte') {
      const basin = cyl(0.48, 0.38, 0.34, 14, 0x94a3b8);
      basin.position.y = 0.17;
      const water = cyl(0.4, 0.4, 0.06, 14, 0x38bdf8, { emissive: 0x0ea5e9, emissiveIntensity: 0.4 });
      water.position.y = 0.34;
      g.add(basin, water);
    } else if (itemId === 'mot_esteira') {
      const base = box(0.95, 0.14, 0.52, 0x334155);
      base.position.y = 0.08;
      const rail = box(0.12, 0.82, 0.52, 0xf59e0b);
      rail.position.set(-0.4, 0.45, 0);
      g.add(base, rail);
    } else if (itemId === 'str_cam' || itemId === 'pes_micro') {
      const tripod = cyl(0.04, 0.24, 0.95, 6, 0x334155);
      tripod.position.y = 0.48;
      const cam = box(0.34, 0.24, 0.42, 0x0f172a);
      cam.position.y = 1.02;
      const lens = cyl(0.09, 0.09, 0.18, 12, 0x38bdf8);
      lens.rotation.x = Math.PI / 2;
      lens.position.set(0, 1.02, 0.24);
      g.add(tripod, cam, lens);
    } else {
      // Pedestal de equipamento elegante com brilho de upgrade!
      const ped = box(0.54, 0.68, 0.54, 0xf8fafc);
      ped.position.y = 0.34;
      const top = box(0.42, 0.26, 0.42, 0x3b82f6, { emissive: 0x2563eb, emissiveIntensity: 0.35 });
      top.position.y = 0.82;
      g.add(ped, top);
    }
    return g;
  }

  // ---------- PERSONAGENS 3D (CLIENTES & ESPECIALISTAS COM PLUMBOBS) ----------
  function createCharacterMesh(opts) {
    const root = new THREE.Group();
    const bodyGroup = new THREE.Group();
    root.add(bodyGroup);

    const skin = opts.skin || 0xf0c097;
    const shirt = opts.shirt || 0x2563eb;
    const pants = opts.pants || 0x334155;
    const hair = opts.hair || 0x3b281c;
    const hairStyle = opts.hairStyle || 0;

    // Pernas
    const legL = new THREE.Group();
    legL.position.set(-0.1, 0.42, 0);
    const legLM = cyl(0.075, 0.07, 0.4, 8, pants);
    legLM.position.y = -0.2;
    legL.add(legLM);
    bodyGroup.add(legL);

    const legR = new THREE.Group();
    legR.position.set(0.1, 0.42, 0);
    const legRM = cyl(0.075, 0.07, 0.4, 8, pants);
    legRM.position.y = -0.2;
    legR.add(legRM);
    bodyGroup.add(legR);

    // Torso
    const torso = cyl(0.21, 0.24, 0.54, 12, shirt);
    torso.position.y = 0.69;
    bodyGroup.add(torso);

    // Braços
    const armL = new THREE.Group();
    armL.position.set(-0.27, 0.9, 0);
    const armLM = cyl(0.065, 0.058, 0.4, 8, shirt);
    armLM.position.y = -0.18;
    const handL = sph(0.062, skin);
    handL.position.y = -0.38;
    armL.add(armLM, handL);
    bodyGroup.add(armL);

    const armR = new THREE.Group();
    armR.position.set(0.27, 0.9, 0);
    const armRM = cyl(0.065, 0.058, 0.4, 8, shirt);
    armRM.position.y = -0.18;
    const handR = sph(0.062, skin);
    handR.position.y = -0.38;
    armR.add(armRM, handR);
    bodyGroup.add(armR);

    // Cabeça
    const headGroup = new THREE.Group();
    headGroup.position.set(0, 1.2, 0);
    headGroup.add(sph(0.25, skin, { roughness: 0.58 }));

    const eyeL = sph(0.035, 0x1e293b);
    eyeL.position.set(-0.085, 0.03, 0.22);
    const eyeR = sph(0.035, 0x1e293b);
    eyeR.position.set(0.085, 0.03, 0.22);
    headGroup.add(eyeL, eyeR);

    if (hairStyle === 0) {
      const cap = sph(0.265, hair, { roughness: 0.85 });
      cap.position.set(0, 0.06, -0.03);
      cap.scale.set(1.02, 0.9, 1.02);
      headGroup.add(cap);
    } else if (hairStyle === 1) {
      const cap = sph(0.265, hair, { roughness: 0.85 });
      cap.position.set(0, 0.05, -0.03);
      const bun = sph(0.12, hair);
      bun.position.set(0, 0.28, -0.09);
      headGroup.add(cap, bun);
    } else if (hairStyle === 2) {
      const cap = sph(0.27, hair);
      cap.position.set(0, 0.05, -0.04);
      const sL = sph(0.13, hair);
      sL.position.set(-0.21, -0.02, -0.04);
      const sR = sph(0.13, hair);
      sR.position.set(0.21, -0.02, -0.04);
      headGroup.add(cap, sL, sR);
    } else {
      const puff = sph(0.31, hair, { roughness: 0.92 });
      puff.position.set(0, 0.11, -0.04);
      headGroup.add(puff);
    }
    bodyGroup.add(headGroup);

    // Crachá dourado para Especialistas
    if (opts.isStaff) {
      const badge = box(0.12, 0.15, 0.04, 0xfef08a, {
        emissive: 0xf59e0b,
        emissiveIntensity: 0.35
      });
      badge.position.set(0.11, 0.8, 0.22);
      bodyGroup.add(badge);
    }

    // Plumbob 3D (Especialista = azul fixo; Cliente = cor do diagnóstico -> verde no acerto exato!)
    const crystalColor = opts.isStaff ? 0x3b82f6 : opts.crystalColor || 0x38bdf8;
    const crystal = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.2, 0),
      new THREE.MeshStandardMaterial({
        color: crystalColor,
        emissive: crystalColor,
        emissiveIntensity: 0.55,
        roughness: 0.15,
        metalness: 0.2
      })
    );
    crystal.scale.set(0.75, 1.48, 0.75);
    crystal.position.set(0, 1.98, 0);
    root.add(crystal);

    return { root, bodyGroup, headGroup, legL, legR, armL, armR, crystal };
  }

  return {
    TILE,
    gridToWorld,
    createClinicEnvironment,
    createLockedRoomMesh,
    createActiveRoomMesh,
    createCharacterMesh
  };
})();
