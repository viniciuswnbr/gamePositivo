// ============================================================
// COTOCOPOSITIVO SIMULATOR (3D) — Interface 3 Colunas & Modais
// ============================================================
window.UIController = (function () {
  function create(sim, engine) {
    const D = window.GAME_DATA;
    const SFX = window.SoundFX;

    const el = {
      btnPause: document.getElementById('btn-pause'),
      hudClock: document.getElementById('hud-clock'),
      hudLevel: document.getElementById('hud-level'),
      hudMoney: document.getElementById('hud-money'),
      hudCured: document.getElementById('hud-cured'),
      chkAutoTriage: document.getElementById('chk-auto-triage'),
      triageContent: document.getElementById('triage-content'),
      eduBanner: document.getElementById('edu-banner'),
      roomPanelTitle: document.getElementById('room-panel-title'),
      roomPanelBody: document.getElementById('room-panel-body'),
      rightTabContent: document.getElementById('right-tab-content'),
      worldOverlay: document.getElementById('world-overlay'),
      confirmModal: document.getElementById('confirm-modal'),
      modalIcon: document.getElementById('modal-icon'),
      modalTitle: document.getElementById('modal-title'),
      modalDesc: document.getElementById('modal-desc'),
      modalMeta: document.getElementById('modal-meta'),
      btnModalCancel: document.getElementById('btn-modal-cancel'),
      btnModalConfirm: document.getElementById('btn-modal-confirm'),
      milestoneModal: document.getElementById('milestone-modal'),
      msTitle: document.getElementById('ms-title'),
      msBonus: document.getElementById('ms-bonus'),
      btnMsClose: document.getElementById('btn-ms-close')
    };

    let activeRightTab = 'feed';
    let pendingConfirmFn = null;

    function formatTimer(sec) {
      const s = Math.max(0, Math.floor(sec));
      const m = Math.floor(s / 60);
      const r = s % 60;
      return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
    }

    // ---------- TOPBAR ----------
    function renderTopbar() {
      const st = sim.state;
      const cfg = D.LEVELS[st.currentLevel];
      const hh = String(st.gameHour).padStart(2, '0');
      const mm = String(st.gameMinute).padStart(2, '0');

      el.hudClock.textContent = `📅 Dia ${st.gameDay} • ${hh}:${mm}`;
      el.hudLevel.textContent = `🏢 ${cfg.label} • ${cfg.name}`;
      el.hudMoney.textContent = `💰 ${D.formatMoney(st.money)}`;
      el.hudCured.textContent = `💚 ${st.curedCount} curados`;

      el.btnPause.textContent = st.isPaused ? '▶ Continuar' : '⏸ Pausar';
      el.btnPause.classList.toggle('paused', st.isPaused);
    }

    // ---------- TRIAGEM (CARD SUPERIOR ESQUERDO) ----------
    function renderTriage() {
      const p = sim.state.patientInTriagem;
      if (!p) {
        el.triageContent.innerHTML = `
          <div class="empty-hint">
            Aguardando o próximo visitante chegar à <strong>Triagem</strong>...
          </div>
        `;
        return;
      }

      const readyRooms = sim.getReadyTreatmentRooms();
      const idealDef = D.ROOM_TYPES[p.sickness.idealRoom];
      let actionsHtml = '';

      if (readyRooms.length === 0) {
        actionsHtml = `
          <div class="warn-callout">
            ⚠️ Nenhuma sala de tratamento pronta! Clique em uma <strong>sala vermelha</strong> (ex.: ${idealDef.icon} <strong>${idealDef.shortName}</strong>) para desbloquear e contratar o especialista.
          </div>
        `;
      } else {
        actionsHtml = `
          <div class="triage-rooms-label">Encaminhar para qual sala?</div>
          <div class="triage-btn-grid">
            ${readyRooms
              .map(
                (r) =>
                  `<button class="triage-room-btn" data-assign-room="${r.key}">${D.ROOM_TYPES[r.type].icon} ${r.label}</button>`
              )
              .join('')}
          </div>
        `;
      }

      el.triageContent.innerHTML = `
        <div class="triage-patient-head">
          <span class="triage-name">🧑 ${p.name}</span>
          <span id="triage-timer-badge" class="triage-timer ${sim.state.triageRemaining <= 25 ? 'urgent' : ''}">⏱ ${formatTimer(sim.state.triageRemaining)}</span>
        </div>
        <div class="triage-diag">
          <div class="triage-diag-title">${p.sickness.icon} ${p.sickness.name}</div>
          <div class="triage-complaint">${p.sickness.complaint}</div>
        </div>
        ${actionsHtml}
      `;

      el.triageContent.querySelectorAll('[data-assign-room]').forEach((btn) => {
        btn.addEventListener('click', () => {
          sim.assignPatientFromTriagem(btn.dataset.assignRoom, false);
        });
      });
    }

    // Atualização IN-PLACE do cronômetro de triagem (sem re-renderizar nem resetar scroll!)
    function updateTriageTimerInPlace(remaining) {
      const badge = document.getElementById('triage-timer-badge');
      if (!badge) return;
      badge.textContent = `⏱ ${formatTimer(remaining)}`;
      badge.classList.toggle('urgent', remaining <= 25);
    }

    // ---------- BANNER EDUCATIVO (10s) ----------
    function renderEduBanner() {
      const b = sim.state.eduBanner;
      if (!b) {
        el.eduBanner.classList.add('hidden');
        return;
      }
      el.eduBanner.classList.remove('hidden', 'match', 'learn');
      el.eduBanner.classList.add(b.isMatch ? 'match' : 'learn');
      el.eduBanner.textContent = b.text;
    }

    // ---------- GESTÃO CONTEXTUAL DA SALA SELECIONADA ----------
    function renderRoomPanel() {
      const key = sim.state.selectedRoom;
      const room = sim.state.rooms.find((r) => r.key === key && r.unlocked);
      if (!room) {
        el.roomPanelTitle.textContent = '🏛️ Gestão de Sala';
        el.roomPanelBody.innerHTML = `
          <div class="empty-hint">
            Clique em qualquer <strong>sala azul</strong> no mapa 3D para contratar especialistas e instalar itens exclusivos, ou clique em uma <strong>sala vermelha</strong> para desbloquear novos espaços!
          </div>
        `;
        return;
      }

      const def = D.ROOM_TYPES[room.type];
      const staffDef = D.STAFF_CATALOG[def.staffType];
      const hiredStaff = room.staffId
        ? sim.state.staff.find((s) => s.id === room.staffId)
        : null;
      const boostPct = Math.round(sim.getRoomBoost(room) * 100);

      // Itens exclusivos: Disponíveis primeiro, Já Adquiridos (INSTALADO) por último!
      const catalog = D.ROOM_SPECIFIC_ITEMS[room.type] || [];
      const available = catalog.filter((it) => !room.items.includes(it.id));
      const installed = catalog.filter((it) => room.items.includes(it.id));
      const sortedItems = available.concat(installed);

      el.roomPanelTitle.textContent = `${def.icon} ${room.label}`;
      el.roomPanelBody.innerHTML = `
        <p class="room-desc">${def.description}</p>
        <div class="room-boost-pill">⚡ Velocidade da Sala: ${boostPct}%</div>

        <div class="staff-box">
          <div class="staff-box-title">Especialista Responsável</div>
          ${
            hiredStaff
              ? `<div class="staff-active-row">
                  <span>💙 ${hiredStaff.name}</span>
                  <span class="comm-badge">Comissão ${hiredStaff.def.commissionPct}%</span>
                </div>
                <div style="font-size:11px;color:#64748b;margin-top:3px;">${hiredStaff.def.name}</div>`
              : `<button id="btn-open-hire" class="hire-btn">
                  ${staffDef.icon} Contratar ${staffDef.name} (${D.formatMoney(staffDef.cost)})
                </button>
                <div style="font-size:11px;color:#64748b;margin-top:4px;">Comissão por cura: ${staffDef.commissionPct}% • Sem salário fixo</div>`
          }
        </div>

        <div class="items-heading">✨ Itens Exclusivos (${installed.length}/${catalog.length})</div>
        <div class="item-list">
          ${sortedItems
            .map((it) => {
              const isOwned = room.items.includes(it.id);
              const canAfford = sim.state.money >= it.cost;
              return `
                <div class="item-row ${isOwned ? 'installed' : ''}">
                  <div class="item-info">
                    <strong>${it.icon} ${it.name}</strong>
                    <small>+${Math.round(it.boost * 100)}% velocidade</small>
                  </div>
                  ${
                    isOwned
                      ? `<span class="installed-tag">INSTALADO</span>`
                      : `<button class="buy-item-btn" data-buy-item="${it.id}" ${canAfford ? '' : 'disabled'}>
                          ${D.formatMoney(it.cost)}
                        </button>`
                  }
                </div>
              `;
            })
            .join('')}
        </div>
      `;

      const hireBtn = document.getElementById('btn-open-hire');
      if (hireBtn) {
        hireBtn.addEventListener('click', () => openHireModal(room, staffDef));
      }

      el.roomPanelBody.querySelectorAll('[data-buy-item]').forEach((btn) => {
        btn.addEventListener('click', () => {
          sim.buyRoomItem(room.key, btn.dataset.buyItem);
        });
      });
    }

    // ---------- PAINEL DIREITO (FEED / DEPOIMENTOS / GUIA DE NÍVEL) ----------
    function renderRightPanel() {
      if (activeRightTab === 'feed') {
        if (sim.state.logs.length === 0) {
          el.rightTabContent.innerHTML = `<div class="empty-hint">Os acontecimentos da clínica aparecerão aqui.</div>`;
          return;
        }
        el.rightTabContent.innerHTML = sim.state.logs
          .map(
            (l) => `
            <div class="log-item ${l.kind}">
              <div class="log-time">${l.time}</div>
              <div>${l.text}</div>
            </div>
          `
          )
          .join('');
      } else if (activeRightTab === 'testimonials') {
        if (sim.state.testimonials.length === 0) {
          el.rightTabContent.innerHTML = `
            <div class="empty-hint">
              Quando seus primeiros visitantes forem atendidos, os depoimentos de <strong>antes e depois</strong> aparecerão aqui!
            </div>
          `;
          return;
        }
        el.rightTabContent.innerHTML = sim.state.testimonials
          .map(
            (t) => `
            <div class="test-card">
              <div class="test-head">
                <span>${t.sicknessIcon} ${t.name}</span>
                <span>+${D.formatMoney(t.netClinic)}</span>
              </div>
              <div class="test-diag">${t.sicknessName} • ${t.roomName} ${t.isPerfectMatch ? '⭐ +75%' : ''}</div>
              <div class="test-before"><strong>Chegou:</strong> ${t.complaint}</div>
              <div class="test-after"><strong>Saiu:</strong> ${t.gratitude}</div>
            </div>
          `
          )
          .join('');
      } else {
        // Guia de Nível (4 Pilares de Expansão)
        const prog = sim.getLevelProgress();
        const c = prog.checks;
        const nextLevel = D.LEVELS[sim.state.currentLevel + 1];

        function pillar(label, curText, reqText, pct, ok) {
          return `
            <div class="pillar-row">
              <div class="pillar-top">
                <span>${ok ? '✅' : '⬜'} ${label}</span>
                <span class="${ok ? 'ok' : ''}">${curText} / ${reqText}</span>
              </div>
              <div class="pillar-bar">
                <div class="pillar-fill ${ok ? 'ok' : ''}" style="width:${Math.min(100, Math.round(pct))}%"></div>
              </div>
            </div>
          `;
        }

        const btnHtml = nextLevel
          ? `<button id="btn-upgrade-level" class="expand-btn" ${prog.canExpand ? '' : 'disabled'}>
              🚀 Expandir para ${nextLevel.name}
            </button>`
          : prog.isFinalComplete
          ? `<div class="warn-callout" style="background:#f0fdf4;border-color:#86efac;color:#166534;">
              🏆 <strong>Parabéns!</strong> Você alcançou a meta máxima do Edifício CotocoPositivo HQ!
            </div>`
          : `<div class="empty-hint">Complete os 4 pilares finais para coroar o Edifício HQ!</div>`;

        el.rightTabContent.innerHTML = `
          <div class="guide-card">
            <div class="guide-title">🏢 ${prog.cfg.label}: ${prog.cfg.name} (${prog.cfg.gridW}×${prog.cfg.gridH})</div>
            <p class="empty-hint">
              ${
                nextLevel
                  ? `Complete os 4 pilares para migrar para o <strong>${nextLevel.name}</strong> mantendo 100% das salas, itens e equipe!`
                  : `Sede máxima desbloqueada! Continue expandindo o impacto do @cotocopositivo.`
              }
            </p>
            ${pillar('Clientes Curados', c.cured.cur, c.cured.req, (c.cured.cur / c.cured.req) * 100, c.cured.ok)}
            ${pillar('Salas Desbloqueadas', c.rooms.cur, c.rooms.req, (c.rooms.cur / c.rooms.req) * 100, c.rooms.ok)}
            ${pillar('Itens Instalados', c.items.cur, c.items.req, (c.items.cur / c.items.req) * 100, c.items.ok)}
            ${pillar('Caixa Acumulado', D.formatMoney(c.money.cur), D.formatMoney(c.money.req), (c.money.cur / c.money.req) * 100, c.money.ok)}
            ${btnHtml}
          </div>

          <div class="guide-card">
            <div class="guide-title">🏆 Marcos de Cura (Bônus $)</div>
            ${D.CURED_MILESTONES.map((m) => {
              const done = !!sim.state.awardedMilestones[m.count];
              return `<div style="display:flex;justify-content:space-between;font-size:12px;font-weight:700;color:${done ? '#16a34a' : '#475569'}">
                <span>${done ? '✅' : '🎯'} ${m.count} curados</span>
                <span>+${D.formatMoney(m.bonus)}</span>
              </div>`;
            }).join('')}
          </div>
        `;

        const upBtn = document.getElementById('btn-upgrade-level');
        if (upBtn) {
          upBtn.addEventListener('click', () => {
            sim.upgradeLevel();
          });
        }
      }
    }

    // ---------- MODAIS DE CONFIRMAÇÃO ----------
    function openConfirmModal(opts) {
      el.modalIcon.textContent = opts.icon;
      el.modalTitle.textContent = opts.title;
      el.modalDesc.textContent = opts.desc;
      el.modalMeta.innerHTML = opts.metaHtml;
      el.btnModalConfirm.textContent = opts.confirmLabel || 'Confirmar';
      el.btnModalConfirm.disabled = !opts.canAfford;
      pendingConfirmFn = opts.onConfirm;
      el.confirmModal.classList.remove('hidden');
    }

    function closeConfirmModal() {
      el.confirmModal.classList.add('hidden');
      pendingConfirmFn = null;
    }

    function openBuyRoomModal(room) {
      const def = D.ROOM_TYPES[room.type];
      const staffDef = D.STAFF_CATALOG[def.staffType];
      const canAfford = sim.state.money >= room.cost;
      openConfirmModal({
        icon: def.icon,
        title: `Desbloquear ${room.label}?`,
        desc: def.description,
        metaHtml: `
          Valor da obra: <strong>${D.formatMoney(room.cost)}</strong><br/>
          <small>Especialista recomendado: ${staffDef.icon} ${staffDef.name}</small>
          ${!canAfford ? `<div style="color:#dc2626;margin-top:6px;">Saldo atual insuficiente (${D.formatMoney(sim.state.money)})</div>` : ''}
        `,
        confirmLabel: `Comprar (${D.formatMoney(room.cost)})`,
        canAfford,
        onConfirm: () => sim.unlockRoom(room.key)
      });
    }

    function openHireModal(room, staffDef) {
      const canAfford = sim.state.money >= staffDef.cost;
      openConfirmModal({
        icon: staffDef.icon,
        title: `Contratar ${staffDef.name}?`,
        desc: `${staffDef.description} Atuará em ${room.label}.`,
        metaHtml: `
          Contratação única: <strong>${D.formatMoney(staffDef.cost)}</strong><br/>
          Comissão por atendimento: <strong>${staffDef.commissionPct}%</strong> (sem salário fixo!)
          ${!canAfford ? `<div style="color:#dc2626;margin-top:6px;">Saldo atual insuficiente (${D.formatMoney(sim.state.money)})</div>` : ''}
        `,
        confirmLabel: `Contratar (${D.formatMoney(staffDef.cost)})`,
        canAfford,
        onConfirm: () => sim.hireStaffForRoom(room.key)
      });
    }

    function showMilestoneModal(m) {
      el.msTitle.textContent = m.title;
      el.msBonus.textContent = `+${D.formatMoney(m.bonus)}`;
      el.milestoneModal.classList.remove('hidden');
    }

    // ---------- CLIQUE NAS SALAS NO 3D ----------
    function handleClickRoom(roomKey) {
      if (!roomKey) {
        sim.state.selectedRoom = null;
        renderRoomPanel();
        return;
      }
      const room = sim.state.rooms.find((r) => r.key === roomKey);
      if (!room) return;
      SFX.click();
      if (!room.unlocked) {
        openBuyRoomModal(room);
      } else {
        sim.state.selectedRoom = room.key;
        renderRoomPanel();
      }
    }

    // ---------- OVERLAY 3D (PLACAS DE SALA & PROGRESSO DE TRATAMENTO) ----------
    function updateWorldOverlay() {
      el.worldOverlay.innerHTML = '';

      sim.state.rooms.forEach((r) => {
        const def = D.ROOM_TYPES[r.type];
        const p = engine.projectToScreen(r.cx, r.unlocked ? 1.5 : 1.7, r.cz);
        if (!p.visible) return;
        const div = document.createElement('div');
        div.style.left = p.x + 'px';
        div.style.top = p.y + 'px';

        if (!r.unlocked) {
          div.className = 'world-label locked';
          div.textContent = `🔒 ${r.label} • ${D.formatMoney(r.cost)}`;
        } else if (!r.staffId && def.isTreatment) {
          div.className = 'world-label no-staff';
          div.textContent = `${def.icon} ${r.label} • Contratar!`;
        } else {
          div.className = 'world-label active';
          div.textContent = `${def.icon} ${r.label}`;
        }
        el.worldOverlay.appendChild(div);
      });

      sim.state.patients.forEach((pt) => {
        if (pt.state === 'in_treatment') {
          const p = engine.projectToScreen(pt.wx, 2.45, pt.wz);
          if (!p.visible) return;
          const wrap = document.createElement('div');
          wrap.className = 'treatment-ring-wrap' + (pt.isPerfectMatch ? ' perfect' : '');
          wrap.style.left = p.x + 'px';
          wrap.style.top = p.y + 'px';
          const pct = Math.min(100, Math.round(pt.treatmentProgress));
          wrap.innerHTML = `
            <span>${pt.isPerfectMatch ? '💚 Match +75%' : '✨ Sessão'} ${pct}%</span>
            <div class="prog-track"><div class="prog-fill" style="width:${pct}%"></div></div>
          `;
          el.worldOverlay.appendChild(wrap);
        }
      });
    }

    function syncAll() {
      renderTopbar();
      renderTriage();
      renderEduBanner();
      renderRoomPanel();
      renderRightPanel();
    }

    // ---------- EVENTOS ----------
    el.btnPause.addEventListener('click', () => {
      SFX.click();
      sim.state.isPaused = !sim.state.isPaused;
      renderTopbar();
    });

    document.querySelectorAll('.speed-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        SFX.click();
        sim.state.gameSpeed = Number(btn.dataset.speed);
        if (sim.state.isPaused) sim.state.isPaused = false;
        document.querySelectorAll('.speed-btn').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        renderTopbar();
      });
    });

    el.chkAutoTriage.addEventListener('change', (e) => {
      SFX.click();
      sim.state.autoTriageEnabled = e.target.checked;
    });

    document.querySelectorAll('.rtab').forEach((btn) => {
      btn.addEventListener('click', () => {
        SFX.click();
        document.querySelectorAll('.rtab').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        activeRightTab = btn.dataset.rtab;
        renderRightPanel();
      });
    });

    document.getElementById('btn-cam-left').addEventListener('click', () => {
      SFX.click();
      engine.rotateCamera(-Math.PI / 5);
    });
    document.getElementById('btn-cam-right').addEventListener('click', () => {
      SFX.click();
      engine.rotateCamera(Math.PI / 5);
    });
    document.getElementById('btn-cam-reset').addEventListener('click', () => {
      SFX.click();
      engine.resetCamera();
    });

    const muteBtn = document.getElementById('btn-mute');
    muteBtn.addEventListener('click', () => {
      const next = !SFX.isMuted();
      SFX.setMuted(next);
      muteBtn.textContent = next ? '🔇' : '🔊';
    });

    el.btnModalCancel.addEventListener('click', () => {
      SFX.click();
      closeConfirmModal();
    });

    el.btnModalConfirm.addEventListener('click', () => {
      if (pendingConfirmFn) pendingConfirmFn();
      closeConfirmModal();
    });

    el.btnMsClose.addEventListener('click', () => {
      SFX.click();
      el.milestoneModal.classList.add('hidden');
    });

    window.addEventListener('keydown', (e) => {
      if (e.code === 'KeyQ') engine.rotateCamera(-Math.PI / 5);
      if (e.code === 'KeyE') engine.rotateCamera(Math.PI / 5);
      if (e.code === 'Escape') closeConfirmModal();
      if (e.code === 'Space' && document.activeElement.tagName !== 'BUTTON') {
        e.preventDefault();
        sim.state.isPaused = !sim.state.isPaused;
        renderTopbar();
      }
    });

    return {
      handleClickRoom,
      syncAll,
      renderTopbar,
      renderTriage,
      renderEduBanner,
      renderRoomPanel,
      renderRightPanel,
      updateTriageTimerInPlace,
      showMilestoneModal,
      updateWorldOverlay
    };
  }

  return { create };
})();
