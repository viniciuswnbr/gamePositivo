// ============================================================
// CLÍNICA LUMINA — Pathfinding A* no Grid da Clínica
// ============================================================
window.Pathfinding = (function () {
  // Permite andar por corredores e atravessar somente pelas portas das salas.
  // Para isso, cada tile sabe a qual sala pertence (roomId ou null) e se é tile de porta.
  function key(x, z) {
    return x + ',' + z;
  }

  function canStep(grid, ax, az, bx, bz, allowTargetRoomId) {
    const W = grid.w;
    const H = grid.h;
    if (bx < 0 || bz < 0 || bx >= W || bz >= H) return false;

    const aCell = grid.cells[az][ax];
    const bCell = grid.cells[bz][bx];

    // Objeto bloqueante no corredor (exceto bancos quando é o destino)
    if (bCell.blocked) return false;

    // Mesma zona (corredor -> corredor ou dentro da mesma sala)
    if (aCell.roomId === bCell.roomId) return true;

    // Transição entre corredor e sala: só permitida exatamente pelo par de tiles da porta!
    if (aCell.doorPartner && aCell.doorPartner.x === bx && aCell.doorPartner.z === bz) {
      if (bCell.roomId === null || bCell.roomId === allowTargetRoomId) return true;
      return true; // permite sair de uma sala para o corredor
    }
    if (bCell.doorPartner && bCell.doorPartner.x === ax && bCell.doorPartner.z === az) {
      if (bCell.roomId === null || bCell.roomId === allowTargetRoomId) return true;
      return true;
    }

    return false;
  }

  function findPath(grid, startX, startZ, goalX, goalZ, allowTargetRoomId) {
    const sx = Math.max(0, Math.min(grid.w - 1, Math.round(startX)));
    const sz = Math.max(0, Math.min(grid.h - 1, Math.round(startZ)));
    const gx = Math.max(0, Math.min(grid.w - 1, Math.round(goalX)));
    const gz = Math.max(0, Math.min(grid.h - 1, Math.round(goalZ)));

    if (sx === gx && sz === gz) return [{ x: gx, z: gz }];

    const open = [];
    const gScore = new Map();
    const cameFrom = new Map();
    const closed = new Set();

    const startKey = key(sx, sz);
    gScore.set(startKey, 0);
    open.push({ x: sx, z: sz, f: Math.abs(gx - sx) + Math.abs(gz - sz) });

    const dirs = [
      { dx: 1, dz: 0 },
      { dx: -1, dz: 0 },
      { dx: 0, dz: 1 },
      { dx: 0, dz: -1 }
    ];

    let iterations = 0;
    const maxIter = 700;

    while (open.length > 0 && iterations++ < maxIter) {
      // Menor f
      let bestIdx = 0;
      for (let i = 1; i < open.length; i++) {
        if (open[i].f < open[bestIdx].f) bestIdx = i;
      }
      const curr = open.splice(bestIdx, 1)[0];
      const ck = key(curr.x, curr.z);

      if (curr.x === gx && curr.z === gz) {
        const path = [];
        let k = ck;
        let curNode = { x: curr.x, z: curr.z };
        while (curNode) {
          path.push(curNode);
          curNode = cameFrom.get(k);
          k = curNode ? key(curNode.x, curNode.z) : null;
        }
        path.reverse();
        return path;
      }

      closed.add(ck);

      for (let d = 0; d < dirs.length; d++) {
        const nx = curr.x + dirs[d].dx;
        const nz = curr.z + dirs[d].dz;
        const nk = key(nx, nz);
        if (closed.has(nk)) continue;

        const isGoal = nx === gx && nz === gz;
        if (!isGoal && !canStep(grid, curr.x, curr.z, nx, nz, allowTargetRoomId)) {
          continue;
        }
        if (isGoal) {
          // Mesmo sendo o destino, não pode atravessar parede sem porta
          const aCell = grid.cells[curr.z][curr.x];
          const bCell = grid.cells[nz][nx];
          if (aCell.roomId !== bCell.roomId) {
            const isDoor =
              (aCell.doorPartner && aCell.doorPartner.x === nx && aCell.doorPartner.z === nz) ||
              (bCell.doorPartner && bCell.doorPartner.x === curr.x && bCell.doorPartner.z === curr.z);
            if (!isDoor) continue;
          }
        }

        const tentativeG = (gScore.get(ck) || 0) + 1;
        if (!gScore.has(nk) || tentativeG < gScore.get(nk)) {
          cameFrom.set(nk, { x: curr.x, z: curr.z });
          gScore.set(nk, tentativeG);
          const h = Math.abs(gx - nx) + Math.abs(gz - nz);
          const existing = open.find((n) => n.x === nx && n.z === nz);
          if (existing) {
            existing.f = tentativeG + h;
          } else {
            open.push({ x: nx, z: nz, f: tentativeG + h });
          }
        }
      }
    }

    return null;
  }

  return { findPath };
})();
