// ============================================================
// COTOCOPOSITIVO SIMULATOR (3D) — Inicialização Principal
// ============================================================
(function () {
  const container = document.getElementById('canvas-container');
  let ui = null;
  let sim = null;

  const engine = window.Engine3D.create(container, {
    onClickRoom: (roomKey) => ui && ui.handleClickRoom(roomKey)
  });

  sim = window.Simulation.create(engine, {
    onClockTick: () => ui && ui.renderTopbar(),
    onTriageTick: (rem) => ui && ui.updateTriageTimerInPlace(rem),
    onMilestone: (m) => ui && ui.showMilestoneModal(m),
    onStateChange: (kind) => {
      if (!ui) return;
      ui.renderTopbar();
      if (kind === 'triage') {
        ui.renderTriage();
        ui.renderEduBanner();
      } else if (kind === 'banner') {
        ui.renderEduBanner();
      } else if (kind === 'rooms' || kind === 'staff' || kind === 'items') {
        ui.renderTriage();
        ui.renderRoomPanel();
        ui.renderRightPanel();
      } else if (kind === 'economy' || kind === 'logs' || kind === 'testimonials') {
        ui.renderRoomPanel();
        ui.renderRightPanel();
      } else {
        ui.syncAll();
      }
    }
  });

  ui = window.UIController.create(sim, engine);

  // Inicia no Nível 1 (Salinha Comercial 15x12 com Triagem desbloqueada e 2.500,00 $)
  sim.initCurrentLevel(false);
  ui.syncAll();

  let lastTime = performance.now();
  function loop(now) {
    requestAnimationFrame(loop);
    const dt = Math.min((now - lastTime) / 1000, 0.1);
    lastTime = now;

    sim.step(dt);
    ui.updateWorldOverlay();
    engine.render(dt);
  }

  requestAnimationFrame(loop);
})();
