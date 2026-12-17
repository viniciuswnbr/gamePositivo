// ============================================================
// COTOCOPOSITIVO SIMULATOR (3D) — Simulação Completa v11
// ============================================================
window.Simulation = (function () {
  function create(engine, callbacks) {
    const D = window.GAME_DATA;
    const M = window.Meshes3D;
    const PF = window.Pathfinding;
    const SFX = window.SoundFX;

    let nextId = 1;
    function uid(prefix) {
      return prefix + '_' + nextId++;
    }

    const state = {
      money: 2500.0,
      curedCount: 0,
      currentLevel: 0,
      gameDay: 1,
      gameHour: 8,
      gameMinute: 0,
      isPaused: false,
      gameSpeed: 1,
      selectedRoom: null,
      patientInTriagem: null,
      autoTriageEnabled: false,
      triageTimerSeconds: 120,
      triageRemaining: 120,
      rooms: [],
      staff: [],
      patients: [],
      logs: [],
      testimonials: [],
      awardedMilestones: {},
      eduBanner: null,
      elapsed: 0
    };

    // Acumuladores de tempo escalonados por effectiveDt
    let clockAcc = 0;
    let spawnAcc = 2.0; // primeiro cliente chega rápido (~2s)
    let triageAcc = 0;
    let autoTriageDelay = 0;

    // Grid lógico para pathfinding A*
    const grid = { w: 15, h: 12, cells: [] };

    function currentLevelCfg() {
      return D.LEVELS[state.currentLevel];
    }

    function addLog(text, kind) {
      const hh = String(state.gameHour).padStart(2, '0');
      const mm = String(state.gameMinute).padStart(2, '0');
      state.logs.unshift({
        id: uid('log'),
        time: `Dia ${state.gameDay} • ${hh}:${mm}`,
        text,
        kind: kind || 'info'
      });
      if (state.logs.length > 50) state.logs.pop();
      if (callbacks.onStateChange) callbacks.onStateChange('logs');
    }

    function addTestimonial(p, room, isPerfectMatch, netClinic) {
      state.testimonials.unshift({
        id: uid('test'),
        name: p.name,
        day: state.gameDay,
        sicknessName: p.sickness.name,
        sicknessIcon: p.sickness.icon,
        complaint: p.sickness.complaint,
        gratitude: p.sickness.gratitude,
        roomName: room.label,
        isPerfectMatch,
        netClinic
      });
      if (state.testimonials.length > 50) state.testimonials.pop();
      if (callbacks.onStateChange) callbacks.onStateChange('testimonials');
    }

    function setEduBanner(text, isMatch) {
      state.eduBanner = {
        text,
        isMatch: !!isMatch,
        remaining: 10.0
      };
      if (callbacks.onStateChange) callbacks.onStateChange('banner');
    }

    function randomItem(arr) {
      return arr[Math.floor(Math.random() * arr.length)];
    }

    function randomName() {
      return randomItem(D.FIRST_NAMES) + ' ' + randomItem(D.LAST_NAMES);
    }

    // Calcula porta (insideX/Z e outsideX/Z) de um slot pré-determinado
    function computeDoor(slot) {
      const side = slot.doorSide || 'south';
      let offset = 0;
      let insideX = slot.gx;
      let insideZ = slot.gz;
      let outsideX = slot.gx;
      let outsideZ = slot.gz;

      if (side === 'south') {
        offset = Math.floor(slot.w / 2);
        insideX = slot.gx + offset;
        insideZ = slot.gz + slot.h - 1;
        outsideX = insideX;
        outsideZ = insideZ + 1;
      } else if (side === 'north') {
        offset = Math.floor(slot.w / 2);
        insideX = slot.gx + offset;
        insideZ = slot.gz;
        outsideX = insideX;
        outsideZ = insideZ - 1;
      } else if (side === 'west') {
        offset = Math.floor(slot.h / 2);
        insideX = slot.gx;
        insideZ = slot.gz + offset;
        outsideX = insideX - 1;
        outsideZ = insideZ;
      } else {
        offset = Math.floor(slot.h / 2);
        insideX = slot.gx + slot.w - 1;
        insideZ = slot.gz + offset;
        outsideX = insideX + 1;
        outsideZ = insideZ;
      }

      return { side, offset, insideX, insideZ, outsideX, outsideZ };
    }

    function rebuildGrid() {
      const cfg = currentLevelCfg();
      grid.w = cfg.gridW;
      grid.h = cfg.gridH;
      grid.cells = [];
      for (let z = 0; z < grid.h; z++) {
        const row = [];
        for (let x = 0; x < grid.w; x++) {
          row.push({ roomId: null, blocked: false, doorPartner: null });
        }
        grid.cells.push(row);
      }

      state.rooms.forEach((r) => {
        for (let z = r.gz; z < r.gz + r.h; z++) {
          for (let x = r.gx; x < r.gx + r.w; x++) {
            if (r.unlocked) {
              grid.cells[z][x].roomId = r.key;
            } else {
              // Sala bloqueada (vermelha) não pode ser atravessada
              grid.cells[z][x].roomId = r.key;
              grid.cells[z][x].blocked = true;
            }
          }
        }
        if (r.unlocked) {
          grid.cells[r.door.insideZ][r.door.insideX].doorPartner = {
            x: r.door.outsideX,
            z: r.door.outsideZ
          };
        }
      });
    }

    function buildRoomVisual(room, animatePop) {
      if (room.mesh) {
        engine.roomsGroup.remove(room.mesh);
      }
      const def = D.ROOM_TYPES[room.type];
      const built = room.unlocked
        ? M.createActiveRoomMesh(room, def)
        : M.createLockedRoomMesh(room);

      built.group.position.set(room.cx, 0, room.cz);
      built.group.userData.roomKey = room.key;
      if (animatePop) {
        built.group.scale.set(0.01, 0.01, 0.01);
        room.popProgress = 0;
      } else {
        room.popProgress = 1;
      }
      engine.roomsGroup.add(built.group);
      room.mesh = built.group;
      room.animRefs = built.animRefs;
    }

    // ---------- INICIALIZAÇÃO & MIGRAÇÃO DE NÍVEL (PRESERVAÇÃO TOTAL) ----------
    function initCurrentLevel(isMigration) {
      const savedByKey = {};
      if (isMigration) {
        state.rooms.forEach((r) => {
          savedByKey[r.key] = {
            unlocked: r.unlocked,
            items: r.items.slice(),
            staffId: r.staffId
          };
        });
      }

      // Limpa cena anterior de salas e pacientes ativos (clientes em trânsito voltam na nova sede)
      state.rooms.forEach((r) => {
        if (r.mesh) engine.roomsGroup.remove(r.mesh);
      });
      state.patients.forEach((p) => {
        if (p.rig) engine.entitiesGroup.remove(p.rig.root);
      });
      state.patients = [];
      state.patientInTriagem = null;
      state.triageRemaining = state.triageTimerSeconds;
      state.selectedRoom = null;

      if (!isMigration) {
        state.staff.forEach((s) => {
          if (s.rig) engine.entitiesGroup.remove(s.rig.root);
        });
        state.staff = [];
      }

      const cfg = currentLevelCfg();
      engine.setEnvironment(cfg);

      // Cria slots pré-determinados do nível atual preservando tudo do nível anterior!
      state.rooms = cfg.slots.map((slot) => {
        const saved = savedByKey[slot.key];
        const door = computeDoor(slot);
        const cx = (slot.gx + slot.w / 2 - cfg.gridW / 2) * M.TILE;
        const cz = (slot.gz + slot.h / 2 - cfg.gridH / 2) * M.TILE;

        const room = {
          key: slot.key,
          type: slot.type,
          label: slot.label,
          cost: slot.cost,
          gx: slot.gx,
          gz: slot.gz,
          w: slot.w,
          h: slot.h,
          doorSide: slot.doorSide,
          door,
          cx,
          cz,
          centerTile: {
            x: slot.gx + Math.floor(slot.w / 2),
            z: slot.gz + Math.floor(slot.h / 2)
          },
          staffWorld: { x: cx + 0.52, z: cz - 0.36 },
          patientWorld: { x: cx - 0.52, z: cz + 0.42 },
          unlocked: saved ? saved.unlocked : slot.cost === 0,
          items: saved ? saved.items : [],
          staffId: saved ? saved.staffId : null,
          activePatientId: null,
          mesh: null,
          animRefs: {},
          popProgress: 1
        };
        buildRoomVisual(room, false);
        return room;
      });

      rebuildGrid();

      // Reposiciona todos os especialistas preservados dentro de suas novas salas!
      state.rooms.forEach((r) => {
        if (r.staffId) {
          const st = state.staff.find((x) => x.id === r.staffId);
          if (st) {
            st.roomKey = r.key;
            st.wx = r.staffWorld.x;
            st.wz = r.staffWorld.z;
            st.rig.root.position.set(st.wx, 0, st.wz);
          }
        }
      });

      if (isMigration) {
        SFX.milestone();
        addLog(`🏢 Expansão concluída! Bem-vindo ao ${cfg.name} (${cfg.gridW}×${cfg.gridH})! Todas as salas, itens e equipe foram preservados.`, 'milestone');
      } else {
        addLog(`🌻 Bem-vindo ao CotocoPositivo Simulator! Sua Triagem já está aberta — clique nas salas vermelhas para desbloquear novas áreas!`, 'success');
      }

      if (callbacks.onStateChange) callbacks.onStateChange('level');
    }

    // ---------- COMPRAS: SALA, ESPECIALISTA, ITEM EXCLUSIVO ----------
    function unlockRoom(roomKey) {
      const r = state.rooms.find((x) => x.key === roomKey);
      if (!r || r.unlocked) return false;
      if (state.money < r.cost) {
        SFX.error();
        addLog(`Saldo insuficiente para desbloquear ${r.label} (${D.formatMoney(r.cost)}).`, 'warn');
        return false;
      }
      state.money -= r.cost;
      r.unlocked = true;
      buildRoomVisual(r, true);
      rebuildGrid();
      state.selectedRoom = r.key;

      SFX.build();
      engine.spawnBurst(r.cx, 1.0, r.cz, 0x3b82f6, 20);
      addLog(`🏗️ Sala ${r.label} desbloqueada por ${D.formatMoney(r.cost)}! Clique nela para contratar um especialista.`, 'success');
      if (callbacks.onStateChange) callbacks.onStateChange('rooms');
      return true;
    }

    function hireStaffForRoom(roomKey) {
      const r = state.rooms.find((x) => x.key === roomKey);
      if (!r || !r.unlocked || r.staffId) return false;
      const roomDef = D.ROOM_TYPES[r.type];
      const staffDef = D.STAFF_CATALOG[roomDef.staffType];
      if (!staffDef) return false;

      if (state.money < staffDef.cost) {
        SFX.error();
        addLog(`Saldo insuficiente para contratar ${staffDef.name} (${D.formatMoney(staffDef.cost)}).`, 'warn');
        return false;
      }

      state.money -= staffDef.cost;
      const id = uid('staff');
      const rig = M.createCharacterMesh({
        skin: randomItem(D.SKIN_TONES),
        hair: randomItem(D.HAIR_COLORS),
        hairStyle: Math.floor(Math.random() * 4),
        shirt: staffDef.shirtColor,
        pants: 0x1e293b,
        isStaff: true
      });
      rig.root.position.set(r.staffWorld.x, 0, r.staffWorld.z);
      rig.root.rotation.y = Math.atan2(r.patientWorld.x - r.staffWorld.x, r.patientWorld.z - r.staffWorld.z);
      engine.entitiesGroup.add(rig.root);

      const member = {
        id,
        name: randomName(),
        type: staffDef.id,
        def: staffDef,
        roomKey: r.key,
        wx: r.staffWorld.x,
        wz: r.staffWorld.z,
        rotY: rig.root.rotation.y,
        rig
      };
      state.staff.push(member);
      r.staffId = id;

      SFX.hire();
      engine.spawnBurst(r.staffWorld.x, 1.3, r.staffWorld.z, 0x3b82f6, 16);
      addLog(`💙 ${member.name} (${staffDef.name}) contratado para ${r.label} (${D.formatMoney(staffDef.cost)}, comissão ${staffDef.commissionPct}%).`, 'success');
      if (callbacks.onStateChange) callbacks.onStateChange('staff');
      return true;
    }

    function buyRoomItem(roomKey, itemId) {
      const r = state.rooms.find((x) => x.key === roomKey);
      if (!r || !r.unlocked) return false;
      if (r.items.includes(itemId)) return false;

      const catalog = D.ROOM_SPECIFIC_ITEMS[r.type] || [];
      const item = catalog.find((i) => i.id === itemId);
      if (!item) return false;

      if (state.money < item.cost) {
        SFX.error();
        addLog(`Saldo insuficiente para ${item.name} (${D.formatMoney(item.cost)}).`, 'warn');
        return false;
      }

      state.money -= item.cost;
      r.items.push(item.id);
      buildRoomVisual(r, false);

      SFX.build();
      engine.spawnBurst(r.cx, 1.1, r.cz, 0xfbbf24, 14);
      addLog(`✨ ${item.icon} ${item.name} instalado em ${r.label} (+${Math.round(item.boost * 100)}% velocidade)!`, 'success');
      if (callbacks.onStateChange) callbacks.onStateChange('items');
      return true;
    }

    function getRoomBoost(room) {
      const catalog = D.ROOM_SPECIFIC_ITEMS[room.type] || [];
      let sum = 0;
      room.items.forEach((id) => {
        const it = catalog.find((x) => x.id === id);
        if (it) sum += it.boost;
      });
      return 1.0 + sum;
    }

    // ---------- METAS DE PROGRESSÃO & EXPANSÃO DE IMÓVEL ----------
    function getLevelProgress() {
      const cfg = currentLevelCfg();
      const goal = cfg.goal;
      const unlockedRooms = state.rooms.filter((r) => r.unlocked).length;
      const totalItems = state.rooms.reduce((acc, r) => acc + r.items.length, 0);
      const checks = {
        cured: { cur: state.curedCount, req: goal.cured, ok: state.curedCount >= goal.cured },
        rooms: { cur: unlockedRooms, req: goal.rooms, ok: unlockedRooms >= goal.rooms },
        items: { cur: totalItems, req: goal.items, ok: totalItems >= goal.items },
        money: { cur: state.money, req: goal.money, ok: state.money >= goal.money }
      };
      const canExpand =
        state.currentLevel < D.LEVELS.length - 1 &&
        checks.cured.ok &&
        checks.rooms.ok &&
        checks.items.ok &&
        checks.money.ok;
      const isFinalComplete =
        state.currentLevel === D.LEVELS.length - 1 &&
        checks.cured.ok &&
        checks.rooms.ok &&
        checks.items.ok &&
        checks.money.ok;
      return { checks, canExpand, isFinalComplete, cfg };
    }

    function upgradeLevel() {
      const prog = getLevelProgress();
      if (!prog.canExpand) return false;
      state.currentLevel++;
      initCurrentLevel(true);
      return true;
    }

    // ---------- SPAWNER & NAVEGAÇÃO DOS CLIENTES ----------
    function pickSickness() {
      // Sorteia entre diagnósticos compatíveis com os tipos de salas da planta atual (evita frustração inicial no Level 1)
      const levelTypes = new Set(state.rooms.map((r) => r.type));
      const pool = D.SICKNESS_TYPES.filter((s) => levelTypes.has(s.idealRoom));
      return randomItem(pool.length > 0 ? pool : D.SICKNESS_TYPES);
    }

    function spawnPatient() {
      const cfg = currentLevelCfg();
      const triagem = state.rooms.find((r) => r.type === 'triagem' && r.unlocked);
      if (!triagem) return;
      if (state.patients.length >= 5 + state.currentLevel * 3) return;

      const sickness = pickSickness();
      const id = uid('pat');
      const ent = cfg.entrance;
      const entW = M.gridToWorld(ent.x, ent.z, cfg.gridW, cfg.gridH);
      const startW = { x: entW.x + (Math.random() - 0.5) * 1.4, z: entW.z + 3.8 };

      const rig = M.createCharacterMesh({
        skin: randomItem(D.SKIN_TONES),
        hair: randomItem(D.HAIR_COLORS),
        hairStyle: Math.floor(Math.random() * 4),
        shirt: randomItem(D.SHIRT_COLORS),
        pants: 0x334155,
        isStaff: false,
        crystalColor: sickness.crystalColor
      });
      rig.root.position.set(startW.x, 0, startW.z);
      engine.entitiesGroup.add(rig.root);

      const p = {
        id,
        name: randomName(),
        sickness,
        x: ent.x,
        y: ent.z,
        wx: startW.x,
        wz: startW.z,
        rotY: Math.PI,
        path: [{ x: entW.x, z: entW.z }],
        state: 'to_triagem',
        assignedRoomKey: null,
        isPerfectMatch: false,
        treatmentProgress: 0,
        celebrateTimer: 0,
        walkPhase: Math.random() * 6,
        rig
      };

      // Calcula caminho A* até a porta da triagem
      const pth = PF.findPath(grid, ent.x, ent.z, triagem.door.outsideX, triagem.door.outsideZ, null);
      if (pth) {
        pth.forEach((pt) => p.path.push(M.gridToWorld(pt.x, pt.z, cfg.gridW, cfg.gridH)));
      }
      state.patients.push(p);
    }

    function setPathToRoom(p, room, enterInside) {
      const cfg = currentLevelCfg();
      const curGX = Math.max(0, Math.min(cfg.gridW - 1, Math.round(p.wx / M.TILE + cfg.gridW / 2 - 0.5)));
      const curGZ = Math.max(0, Math.min(cfg.gridH - 1, Math.round(p.wz / M.TILE + cfg.gridH / 2 - 0.5)));
      const tx = enterInside ? room.centerTile.x : room.door.outsideX;
      const tz = enterInside ? room.centerTile.z : room.door.outsideZ;
      const path = PF.findPath(grid, curGX, curGZ, tx, tz, enterInside ? room.key : null);
      if (path && path.length > 0) {
        p.path = path.map((pt) => M.gridToWorld(pt.x, pt.z, cfg.gridW, cfg.gridH));
      } else {
        p.path = [M.gridToWorld(tx, tz, cfg.gridW, cfg.gridH)];
      }
      if (enterInside) {
        p.path.push({ x: room.patientWorld.x, z: room.patientWorld.z });
      }
    }

    function sendPatientLeaving(p) {
      const cfg = currentLevelCfg();
      const curGX = Math.max(0, Math.min(cfg.gridW - 1, Math.round(p.wx / M.TILE + cfg.gridW / 2 - 0.5)));
      const curGZ = Math.max(0, Math.min(cfg.gridH - 1, Math.round(p.wz / M.TILE + cfg.gridH / 2 - 0.5)));
      const path = PF.findPath(grid, curGX, curGZ, cfg.entrance.x, cfg.entrance.z, null);
      p.path = path
        ? path.map((pt) => M.gridToWorld(pt.x, pt.z, cfg.gridW, cfg.gridH))
        : [M.gridToWorld(cfg.entrance.x, cfg.entrance.z, cfg.gridW, cfg.gridH)];
      const entW = M.gridToWorld(cfg.entrance.x, cfg.entrance.z, cfg.gridW, cfg.gridH);
      p.path.push({ x: entW.x + 2.5, z: entW.z + 4.4 });
      p.state = 'leaving';
    }

    function movePatient(p, speed, effectiveDt) {
      if (!p.path || p.path.length === 0) return true;
      const tgt = p.path[0];
      const dx = tgt.x - p.wx;
      const dz = tgt.z - p.wz;
      const dist = Math.hypot(dx, dz);
      if (dist < 0.09) {
        p.wx = tgt.x;
        p.wz = tgt.z;
        p.path.shift();
        const cfg = currentLevelCfg();
        p.x = Math.round(p.wx / M.TILE + cfg.gridW / 2 - 0.5);
        p.y = Math.round(p.wz / M.TILE + cfg.gridH / 2 - 0.5);
        return p.path.length === 0;
      }
      const step = Math.min(dist, speed * effectiveDt);
      p.wx += (dx / dist) * step;
      p.wz += (dz / dist) * step;
      const targetAngle = Math.atan2(dx, dz);
      let diff = targetAngle - p.rotY;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      p.rotY += diff * Math.min(1, effectiveDt * 10);
      p.walkPhase += effectiveDt * speed * 3.0;
      return false;
    }

    // ---------- TRIAGEM MANUAL & AUTOMÁTICA (IA 80% ACERTO) ----------
    function getReadyTreatmentRooms() {
      return state.rooms.filter(
        (r) => D.ROOM_TYPES[r.type].isTreatment && r.unlocked && r.staffId
      );
    }

    function assignPatientFromTriagem(roomKey, isAuto) {
      const p = state.patientInTriagem;
      if (!p) return false;
      const triagem = state.rooms.find((r) => r.type === 'triagem');
      const target = state.rooms.find((r) => r.key === roomKey);

      if (!target || !target.unlocked || !target.staffId) {
        SFX.error();
        addLog(`⚠️ Escolha uma sala desbloqueada e com especialista contratado!`, 'warn');
        return false;
      }

      const idealDef = D.ROOM_TYPES[p.sickness.idealRoom];
      const isMatch = target.type === p.sickness.idealRoom;
      p.assignedRoomKey = target.key;
      p.isPerfectMatch = isMatch;
      p.state = 'to_treatment';

      if (triagem && triagem.activePatientId === p.id) triagem.activePatientId = null;
      state.patientInTriagem = null;
      state.triageRemaining = state.triageTimerSeconds;

      setPathToRoom(p, target, false);

      if (isMatch) {
        SFX.sparkle();
        setEduBanner(
          `✅ Acerto Exato${isAuto ? ' (IA)' : ''}! "${p.sickness.name}" combina perfeitamente com ${target.label} (+75% de bônus na sessão!).`,
          true
        );
        addLog(`✅ ${p.name} encaminhado com precisão para ${target.label} (+75% bônus)!`, 'success');
      } else {
        SFX.click();
        setEduBanner(
          `💡 Aprendizado${isAuto ? ' (IA)' : ''}: ${p.name} foi para ${target.label}, mas a sala ideal para "${p.sickness.name}" seria ${idealDef.icon} ${idealDef.shortName}.`,
          false
        );
        addLog(`🧭 ${p.name} encaminhado para ${target.label} (ideal: ${idealDef.shortName}).`, 'info');
      }

      if (callbacks.onStateChange) callbacks.onStateChange('triage');
      return true;
    }

    function runAutoTriage(reason) {
      const p = state.patientInTriagem;
      if (!p) return;

      const idealType = p.sickness.idealRoom;
      const idealDef = D.ROOM_TYPES[idealType];
      const idealReadyRooms = state.rooms.filter(
        (r) => r.type === idealType && r.unlocked && r.staffId
      );
      const allReady = getReadyTreatmentRooms();

      // Se não houver sala ideal desbloqueada ou especialista alocado, avisa e pede para voltar depois
      if (idealReadyRooms.length === 0) {
        const idealSlot = state.rooms.find((r) => r.type === idealType);
        const faltaMsg = !idealSlot || !idealSlot.unlocked
          ? `desbloquear ${idealDef.name}`
          : `contratar ${D.STAFF_CATALOG[idealDef.staffType].name} em ${idealSlot.label}`;
        addLog(
          `⚠️ Falta ${faltaMsg} para atender "${p.sickness.name}". Pedimos para ${p.name} voltar em breve!`,
          'warn'
        );
        setEduBanner(`⚠️ Sem sala/equipe ideal (${idealDef.shortName}): ${p.name} voltará outro dia.`, false);

        const triagem = state.rooms.find((r) => r.type === 'triagem');
        if (triagem && triagem.activePatientId === p.id) triagem.activePatientId = null;
        state.patientInTriagem = null;
        state.triageRemaining = state.triageTimerSeconds;
        sendPatientLeaving(p);
        if (callbacks.onStateChange) callbacks.onStateChange('triage');
        return;
      }

      // IA com 80% de chance de acertar a sala ideal
      let chosen = randomItem(idealReadyRooms);
      if (Math.random() > 0.8 && allReady.length > idealReadyRooms.length) {
        const others = allReady.filter((r) => r.type !== idealType);
        if (others.length > 0) chosen = randomItem(others);
      }
      assignPatientFromTriagem(chosen.key, true);
    }

    // ---------- CONCLUSÃO DE TRATAMENTO & ECONOMIA POR COMISSÃO ----------
    function finishTreatment(p, room) {
      const staff = state.staff.find((s) => s.id === room.staffId);
      const commPct = staff ? staff.def.commissionPct : 20;
      const grossValue = p.sickness.grossValue;
      const grossPayout = p.isPerfectMatch ? Math.round(grossValue * 1.75) : grossValue;
      const commValue = Math.round(grossPayout * (commPct / 100));
      const netClinic = grossPayout - commValue;

      state.money += netClinic;
      state.curedCount++;
      room.activePatientId = null;

      SFX.cure();
      engine.spawnBurst(p.wx, 1.7, p.wz, p.isPerfectMatch ? 0x22c55e : 0xfde047, 22);

      addLog(
        `💚 ${p.name} curado em ${room.label}! Bruto ${D.formatMoney(grossPayout)} − Comissão ${commPct}% (${D.formatMoney(commValue)}) = +${D.formatMoney(netClinic)}`,
        'success'
      );
      addTestimonial(p, room, p.isPerfectMatch, netClinic);

      // Checa marcos de curas (CURED_MILESTONES)
      D.CURED_MILESTONES.forEach((m) => {
        if (state.curedCount >= m.count && !state.awardedMilestones[m.count]) {
          state.awardedMilestones[m.count] = true;
          state.money += m.bonus;
          SFX.milestone();
          addLog(`🏆 MARCO ATINGIDO: ${m.title} Bônus de +${D.formatMoney(m.bonus)}!`, 'milestone');
          if (callbacks.onMilestone) callbacks.onMilestone(m);
        }
      });

      p.celebrateTimer = 1.2;
      p.state = 'celebrating';
      if (callbacks.onStateChange) callbacks.onStateChange('economy');
    }

    // ---------- ANIMAÇÃO DE PERSONAGENS ----------
    function animateRig(entity, isMoving, isCelebrating, isPerfect, t) {
      const rig = entity.rig;
      rig.root.position.x = entity.wx;
      rig.root.position.z = entity.wz;
      rig.root.rotation.y = entity.rotY;

      if (isCelebrating) {
        rig.bodyGroup.position.y = Math.abs(Math.sin(t * 10)) * 0.38;
        rig.armL.rotation.x = -2.5;
        rig.armR.rotation.x = -2.5;
      } else if (isMoving) {
        const s = Math.sin(entity.walkPhase);
        rig.bodyGroup.position.y = Math.abs(s) * 0.06;
        rig.legL.rotation.x = s * 0.6;
        rig.legR.rotation.x = -s * 0.6;
        rig.armL.rotation.x = -s * 0.45;
        rig.armR.rotation.x = s * 0.45;
      } else {
        rig.bodyGroup.position.y = Math.sin(t * 2.4 + (entity.walkPhase || 0)) * 0.02;
        rig.legL.rotation.x *= 0.8;
        rig.legR.rotation.x *= 0.8;
        rig.armL.rotation.x *= 0.8;
        rig.armR.rotation.x *= 0.8;
      }

      if (rig.crystal) {
        rig.crystal.rotation.y = t * 2.0;
        rig.crystal.position.y = 1.98 + Math.sin(t * 3.2 + (entity.walkPhase || 0)) * 0.08;
        if (isPerfect) {
          rig.crystal.material.color.setHex(0x22c55e);
          rig.crystal.material.emissive.setHex(0x16a34a);
        }
      }
    }

    // ---------- STEP PRINCIPAL ----------
    function step(rawDt) {
      state.elapsed += rawDt;

      // Animação suave das salas (cadeados, estrelas, pop-in e borda de seleção)
      state.rooms.forEach((r) => {
        if (r.popProgress < 1) {
          r.popProgress = Math.min(1, r.popProgress + rawDt * 4.5);
          const ease = 1 - Math.pow(1 - r.popProgress, 3);
          r.mesh.scale.setScalar(ease);
        }
        if (r.animRefs.padlock) {
          r.animRefs.padlock.rotation.y = state.elapsed * 1.1;
          r.animRefs.padlock.position.y = Math.sin(state.elapsed * 2.5) * 0.1;
        }
        if (r.animRefs.spinDecor) {
          r.animRefs.spinDecor.rotation.y = state.elapsed * 1.4;
        }
        if (r.animRefs.selBorder) {
          r.animRefs.selBorder.visible = Boolean(state.selectedRoom === r.key);
        }
      });

      // Anima Plumbob azul dos especialistas mesmo em pausa visual suave
      state.staff.forEach((s) => {
        animateRig(s, false, false, false, state.elapsed);
      });

      // Banner educativo temporário (10s em tempo real para dar tempo de ler)
      if (state.eduBanner) {
        state.eduBanner.remaining -= rawDt;
        if (state.eduBanner.remaining <= 0) {
          state.eduBanner = null;
          if (callbacks.onStateChange) callbacks.onStateChange('banner');
        }
      }

      if (state.isPaused) return;

      const effectiveDt = Math.min(rawDt, 0.08) * state.gameSpeed;

      // 1) Relógio do Dia (a cada 1.2s em 1x -> +10 min; 22:00 vira Dia+1 08:00)
      clockAcc += effectiveDt;
      if (clockAcc >= 1.2) {
        clockAcc -= 1.2;
        state.gameMinute += 10;
        if (state.gameMinute >= 60) {
          state.gameMinute = 0;
          state.gameHour++;
        }
        if (state.gameHour >= 22) {
          state.gameHour = 8;
          state.gameMinute = 0;
          state.gameDay++;
          addLog(`🌅 Bom dia! Iniciado o Dia ${state.gameDay} na sede ${currentLevelCfg().name}.`, 'info');
        }
        if (callbacks.onClockTick) callbacks.onClockTick();
      }

      // 2) Spawner de Clientes (a cada 4.0s em 1x)
      spawnAcc += effectiveDt;
      if (spawnAcc >= 4.0) {
        spawnAcc -= 4.0;
        spawnPatient();
      }

      // 3) Cronômetro de Triagem (a cada 1.0s em 1x)
      if (state.patientInTriagem) {
        if (state.autoTriageEnabled) {
          autoTriageDelay += effectiveDt;
          if (autoTriageDelay >= 0.7) {
            autoTriageDelay = 0;
            runAutoTriage('auto');
          }
        } else {
          triageAcc += effectiveDt;
          if (triageAcc >= 1.0) {
            triageAcc -= 1.0;
            state.triageRemaining = Math.max(0, state.triageRemaining - 1);
            if (callbacks.onTriageTick) callbacks.onTriageTick(state.triageRemaining);
            if (state.triageRemaining <= 0) {
              runAutoTriage('timeout');
            }
          }
        }
      } else {
        triageAcc = 0;
        autoTriageDelay = 0;
      }

      // 4) Atualização dos Clientes
      const triagem = state.rooms.find((r) => r.type === 'triagem');
      for (let i = state.patients.length - 1; i >= 0; i--) {
        const p = state.patients[i];
        let isMoving = false;
        let isCelebrating = false;

        if (p.state === 'to_triagem') {
          if (p.path.length > 0) {
            isMoving = true;
            movePatient(p, 2.9, effectiveDt);
          } else if (triagem && !triagem.activePatientId) {
            triagem.activePatientId = p.id;
            setPathToRoom(p, triagem, true);
            p.state = 'entering_triagem';
          }
        } else if (p.state === 'entering_triagem') {
          isMoving = true;
          if (movePatient(p, 3.0, effectiveDt)) {
            if (triagem) {
              p.rotY = Math.atan2(triagem.staffWorld.x - p.wx, triagem.staffWorld.z - p.wz);
            }
            p.state = 'in_triagem_wait';
            state.patientInTriagem = p;
            state.triageRemaining = state.triageTimerSeconds;
            autoTriageDelay = 0;
            if (callbacks.onStateChange) callbacks.onStateChange('triage');
          }
        } else if (p.state === 'in_triagem_wait') {
          // Aguarda decisão no card de triagem (ou IA automática)
        } else if (p.state === 'to_treatment') {
          const room = state.rooms.find((r) => r.key === p.assignedRoomKey);
          if (!room) {
            sendPatientLeaving(p);
          } else if (p.path.length > 0) {
            isMoving = true;
            movePatient(p, 3.0, effectiveDt);
          } else if (!room.activePatientId) {
            room.activePatientId = p.id;
            setPathToRoom(p, room, true);
            p.state = 'entering_treatment';
          }
        } else if (p.state === 'entering_treatment') {
          isMoving = true;
          if (movePatient(p, 3.0, effectiveDt)) {
            const room = state.rooms.find((r) => r.key === p.assignedRoomKey);
            if (room) {
              p.rotY = Math.atan2(room.staffWorld.x - p.wx, room.staffWorld.z - p.wz);
              p.treatmentProgress = 0;
              p.state = 'in_treatment';
            } else {
              sendPatientLeaving(p);
            }
          }
        } else if (p.state === 'in_treatment') {
          const room = state.rooms.find((r) => r.key === p.assignedRoomKey);
          if (!room) {
            sendPatientLeaving(p);
          } else {
            const totalBoost = getRoomBoost(room);
            // Avança proporcional ao boost dos itens exclusivos e gameSpeed
            p.treatmentProgress += 15.0 * totalBoost * effectiveDt;
            if (p.treatmentProgress >= 100) {
              p.treatmentProgress = 100;
              finishTreatment(p, room);
            }
          }
        } else if (p.state === 'celebrating') {
          isCelebrating = true;
          p.celebrateTimer -= effectiveDt;
          if (p.celebrateTimer <= 0) {
            sendPatientLeaving(p);
          }
        } else if (p.state === 'leaving') {
          isMoving = true;
          if (movePatient(p, 3.2, effectiveDt)) {
            engine.entitiesGroup.remove(p.rig.root);
            state.patients.splice(i, 1);
            continue;
          }
        }

        const showGreen = p.isPerfectMatch && (p.state === 'in_treatment' || p.state === 'celebrating' || p.state === 'leaving');
        animateRig(p, isMoving, isCelebrating, showGreen, state.elapsed);
      }
    }

    return {
      state,
      initCurrentLevel,
      unlockRoom,
      hireStaffForRoom,
      buyRoomItem,
      getRoomBoost,
      getLevelProgress,
      upgradeLevel,
      getReadyTreatmentRooms,
      assignPatientFromTriagem,
      step
    };
  }

  return { create };
})();
