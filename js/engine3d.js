// ============================================================
// COTOCOPOSITIVO SIMULATOR (3D) — Motor Three.js + Auto-Fit
// ============================================================
window.Engine3D = (function () {
  function create(container, callbacks) {
    const M = window.Meshes3D;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xdbeafe);
    scene.fog = new THREE.Fog(0xdbeafe, 55, 120);

    const width = container.clientWidth || 800;
    const height = container.clientHeight || 600;
    const camera = new THREE.PerspectiveCamera(32, width / height, 0.5, 200);

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.9;
    container.appendChild(renderer.domElement);

    // Iluminação solar vibrante estilo The Sims
    const hemiLight = new THREE.HemisphereLight(0xfffdf5, 0x5ca65c, 0.56);
    hemiLight.position.set(0, 35, 0);
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight(0xfff1cf, 0.94);
    sunLight.position.set(26, 40, 24);
    sunLight.castShadow = true;
    sunLight.shadow.mapSize.width = 2048;
    sunLight.shadow.mapSize.height = 2048;
    sunLight.shadow.camera.near = 6;
    sunLight.shadow.camera.far = 110;
    const sc = 32;
    sunLight.shadow.camera.left = -sc;
    sunLight.shadow.camera.right = sc;
    sunLight.shadow.camera.top = sc;
    sunLight.shadow.camera.bottom = -sc;
    sunLight.shadow.bias = -0.0005;
    scene.add(sunLight);

    const fillLight = new THREE.DirectionalLight(0xbfdbfe, 0.2);
    fillLight.position.set(-20, 18, -16);
    scene.add(fillLight);

    // Grupos dinâmicos
    const envGroup = new THREE.Group();
    const roomsGroup = new THREE.Group();
    const entitiesGroup = new THREE.Group();
    const effectsGroup = new THREE.Group();
    scene.add(envGroup, roomsGroup, entitiesGroup, effectsGroup);

    // Estado da câmera orbital com Auto-Fit por nível
    const camState = {
      target: new THREE.Vector3(0, 0, 0.5),
      desiredTarget: new THREE.Vector3(0, 0, 0.5),
      angle: Math.PI / 5, // leve perspectiva arquitetônica 3D
      desiredAngle: Math.PI / 5,
      distance: 36,
      desiredDistance: 36,
      pitch: 0.78,
      baseDistance: 36
    };

    let lastGridW = 15;
    let lastGridH = 12;

    function fitToGrid(gridW, gridH) {
      lastGridW = gridW;
      lastGridH = gridH;
      const span = Math.max(gridW * M.TILE, gridH * M.TILE * 1.15);
      const aspect = (container.clientWidth || 800) / Math.max(1, container.clientHeight || 600);
      const aspectBoost = aspect < 0.75 ? 1.72 : aspect < 1.05 ? 1.42 : 1.06;
      camState.baseDistance = Math.max(28, span * 1.48 * aspectBoost);
      camState.desiredDistance = camState.baseDistance;
      camState.desiredTarget.set(0, 0, 0.6);
    }

    function updateCamera(dt) {
      const k = Math.min(1, dt * 10);
      camState.target.lerp(camState.desiredTarget, k);
      camState.angle += (camState.desiredAngle - camState.angle) * k;
      camState.distance += (camState.desiredDistance - camState.distance) * k;

      camState.desiredTarget.x = Math.max(-22, Math.min(22, camState.desiredTarget.x));
      camState.desiredTarget.z = Math.max(-18, Math.min(22, camState.desiredTarget.z));

      const horiz = Math.cos(camState.pitch) * camState.distance;
      const vert = Math.sin(camState.pitch) * camState.distance;
      camera.position.set(
        camState.target.x + Math.sin(camState.angle) * horiz,
        vert,
        camState.target.z + Math.cos(camState.angle) * horiz
      );
      camera.lookAt(camState.target);
    }

    // Interações (clique em salas vermelhas/azuis, pan com botão direito/WASD, zoom na roda)
    const keys = {};
    let isDragging = false;
    let dragButton = -1;
    let lastMouse = { x: 0, y: 0 };
    let downPos = { x: 0, y: 0 };
    const raycaster = new THREE.Raycaster();
    const mouseNDC = new THREE.Vector2();

    function updateNDC(e) {
      const rect = renderer.domElement.getBoundingClientRect();
      mouseNDC.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      mouseNDC.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    }

    function hitRoomKey(e) {
      updateNDC(e);
      raycaster.setFromCamera(mouseNDC, camera);
      const hits = raycaster.intersectObjects(roomsGroup.children, true);
      if (hits.length > 0) {
        let obj = hits[0].object;
        while (obj && !obj.userData.roomKey) obj = obj.parent;
        if (obj && obj.userData.roomKey) return obj.userData.roomKey;
      }
      return null;
    }

    renderer.domElement.addEventListener('contextmenu', (e) => e.preventDefault());

    renderer.domElement.addEventListener('pointerdown', (e) => {
      downPos = { x: e.clientX, y: e.clientY };
      lastMouse = { x: e.clientX, y: e.clientY };
      if (e.button === 2 || e.button === 1) {
        isDragging = true;
        dragButton = e.button;
      }
    });

    window.addEventListener('pointermove', (e) => {
      if (isDragging) {
        const dx = e.clientX - lastMouse.x;
        const dy = e.clientY - lastMouse.y;
        lastMouse = { x: e.clientX, y: e.clientY };
        if (dragButton === 1) {
          camState.desiredAngle -= dx * 0.008;
        } else {
          const panSpeed = camState.distance * 0.0014;
          const forward = new THREE.Vector3(-Math.sin(camState.angle), 0, -Math.cos(camState.angle));
          const right = new THREE.Vector3(Math.cos(camState.angle), 0, -Math.sin(camState.angle));
          camState.desiredTarget.addScaledVector(right, -dx * panSpeed);
          camState.desiredTarget.addScaledVector(forward, dy * panSpeed);
        }
        return;
      }

      // Muda cursor ao passar o mouse sobre qualquer sala clicável (vermelha ou azul)
      const rect = renderer.domElement.getBoundingClientRect();
      if (
        e.clientX >= rect.left &&
        e.clientX <= rect.right &&
        e.clientY >= rect.top &&
        e.clientY <= rect.bottom
      ) {
        const key = hitRoomKey(e);
        renderer.domElement.style.cursor = key ? 'pointer' : 'default';
      }
    });

    window.addEventListener('pointerup', (e) => {
      const moved = Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y);
      if (isDragging) {
        isDragging = false;
        dragButton = -1;
        return;
      }
      if (e.button === 0 && moved < 8) {
        const rect = renderer.domElement.getBoundingClientRect();
        if (
          e.clientX >= rect.left &&
          e.clientX <= rect.right &&
          e.clientY >= rect.top &&
          e.clientY <= rect.bottom
        ) {
          const key = hitRoomKey(e);
          if (callbacks.onClickRoom) callbacks.onClickRoom(key);
        }
      }
    });

    renderer.domElement.addEventListener(
      'wheel',
      (e) => {
        e.preventDefault();
        camState.desiredDistance = Math.max(18, Math.min(72, camState.desiredDistance + e.deltaY * 0.03));
      },
      { passive: false }
    );

    window.addEventListener('keydown', (e) => {
      keys[e.code] = true;
    });
    window.addEventListener('keyup', (e) => {
      keys[e.code] = false;
    });

    function handleResize() {
      const w = container.clientWidth || 800;
      const h = container.clientHeight || 600;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      fitToGrid(lastGridW, lastGridH);
    }
    window.addEventListener('resize', handleResize);
    if (window.ResizeObserver) {
      new ResizeObserver(handleResize).observe(container);
    }

    // Partículas 3D
    const particles = [];
    function spawnBurst(wx, wy, wz, color, count) {
      const n = count || 14;
      for (let i = 0; i < n; i++) {
        const m = new THREE.Mesh(
          new THREE.OctahedronGeometry(0.11, 0),
          new THREE.MeshBasicMaterial({ color: color || 0x22c55e, transparent: true, opacity: 1 })
        );
        m.position.set(wx, wy, wz);
        const angle = (Math.PI * 2 * i) / n + Math.random() * 0.4;
        const speed = 1.4 + Math.random() * 1.9;
        effectsGroup.add(m);
        particles.push({
          mesh: m,
          vx: Math.cos(angle) * speed,
          vy: 2.3 + Math.random() * 2.0,
          vz: Math.sin(angle) * speed,
          life: 0.9 + Math.random() * 0.4,
          maxLife: 1.25
        });
      }
    }

    function updateParticles(dt) {
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.life -= dt;
        if (p.life <= 0) {
          effectsGroup.remove(p.mesh);
          p.mesh.geometry.dispose();
          p.mesh.material.dispose();
          particles.splice(i, 1);
          continue;
        }
        p.vy -= 4.4 * dt;
        p.mesh.position.x += p.vx * dt;
        p.mesh.position.y += p.vy * dt;
        p.mesh.position.z += p.vz * dt;
        p.mesh.rotation.y += dt * 5;
        p.mesh.material.opacity = Math.max(0, p.life / p.maxLife);
      }
    }

    function setEnvironment(levelCfg) {
      while (envGroup.children.length > 0) envGroup.remove(envGroup.children[0]);
      envGroup.add(M.createClinicEnvironment(levelCfg));
      fitToGrid(levelCfg.gridW, levelCfg.gridH);
    }

    function projectToScreen(wx, wy, wz) {
      const v = new THREE.Vector3(wx, wy, wz);
      v.project(camera);
      return {
        x: ((v.x + 1) / 2) * renderer.domElement.clientWidth,
        y: ((-v.y + 1) / 2) * renderer.domElement.clientHeight,
        visible: v.z < 1
      };
    }

    function stepKeyboardPan(dt) {
      const speed = 16 * dt;
      const forward = new THREE.Vector3(-Math.sin(camState.angle), 0, -Math.cos(camState.angle));
      const right = new THREE.Vector3(Math.cos(camState.angle), 0, -Math.sin(camState.angle));
      if (keys['KeyW'] || keys['ArrowUp']) camState.desiredTarget.addScaledVector(forward, speed);
      if (keys['KeyS'] || keys['ArrowDown']) camState.desiredTarget.addScaledVector(forward, -speed);
      if (keys['KeyD'] || keys['ArrowRight']) camState.desiredTarget.addScaledVector(right, speed);
      if (keys['KeyA'] || keys['ArrowLeft']) camState.desiredTarget.addScaledVector(right, -speed);
    }

    return {
      scene,
      camera,
      renderer,
      roomsGroup,
      entitiesGroup,
      setEnvironment,
      fitToGrid,
      spawnBurst,
      projectToScreen,
      rotateCamera(delta) {
        camState.desiredAngle += delta;
      },
      resetCamera() {
        camState.desiredTarget.set(0, 0, 0.6);
        camState.desiredAngle = Math.PI / 5;
        camState.desiredDistance = camState.baseDistance;
      },
      render(dt) {
        stepKeyboardPan(dt);
        updateCamera(dt);
        updateParticles(dt);
        renderer.render(scene, camera);
      }
    };
  }

  return { create };
})();
