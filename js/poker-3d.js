/**
 * Royal Vault Poker - Motor de Renderização 3D WebGL (Three.js)
 * Cena 3D completa com Mesa Oval, Apoio de Braço Acolchoado, Cartas 3D Físicas,
 * Pilhas de Fichas Cilíndricas, 4 Ambientes Selecionáveis e Câmera Interativa.
 */

class Poker3DScene {
  constructor(containerId) {
    this.container = document.getElementById(containerId);
    this.scene = null;
    this.camera = null;
    this.renderer = null;
    this.tableGroup = new THREE.Group();
    
    // Iluminação
    this.spotLight = null;
    this.ambientLight = null;
    this.envMesh = null;

    // Elementos da Mesa 3D
    this.feltMesh = null;
    this.armrestMesh = null;
    this.deckMesh = null;
    this.dealerButtonMesh = null;

    // Gerenciamento de Objetos 3D
    this.cardMeshes = new Map(); // id -> THREE.Mesh
    this.chipMeshes = [];        // Array de pilhas de fichas 3D
    this.player3DPositions = []; // Coordenadas 3D dos 6 assentos
    this.animatingCards = [];

    // Câmera & Interatividade
    this.mouseOffset = { x: 0, y: 0 };
    this.targetCameraPos = { x: 0, y: 15.5, z: 19.5 };
    this.isDragging = false;
    this.previousMousePosition = { x: 0, y: 0 };

    this.currentEnv = 'penthouse';
    this.currentFeltTheme = 'emerald';

    this.textureLoader = new THREE.TextureLoader();
    this.init();
  }

  init() {
    if (!this.container) return;

    // 1. Cena
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x07080a);

    // 2. Câmera em Perspectiva de Jogador (~38° de inclinação)
    const aspect = this.container.clientWidth / this.container.clientHeight;
    this.camera = new THREE.PerspectiveCamera(42, aspect, 0.1, 1000);
    this.camera.position.set(0, 15.5, 19.5);
    this.camera.lookAt(0, -0.5, 1.2);

    // 3. Renderizador WebGL de Alta Fidelidade
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    this.renderer.setSize(this.container.clientWidth, this.container.clientHeight);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.1;

    this.container.innerHTML = '';
    this.container.appendChild(this.renderer.domElement);

    // 4. Configurar Iluminação & Ambientes
    this.setupLighting();
    this.setupEnvironment(this.currentEnv);

    // 5. Construir a Mesa 3D Realista
    this.build3DTable();

    // 6. Configurar Posições dos 6 Jogadores no Espaço 3D
    this.setupPlayerPositions();

    // 7. Eventos de Janela e Câmera
    window.addEventListener('resize', () => this.onWindowResize());
    this.setupCameraInteraction();

    // 8. Iniciar Render Loop 60 FPS
    this.animate();
  }

  setupLighting() {
    // Luz Ambiente Suave
    this.ambientLight = new THREE.AmbientLight(0xffffff, 0.7);
    this.scene.add(this.ambientLight);

    // Spotlight Principal Direcionado ao Centro do Feltro (Gera sombras táteis)
    this.spotLight = new THREE.SpotLight(0xfffae6, 2.2);
    this.spotLight.position.set(0, 24, 6);
    this.spotLight.angle = Math.PI / 3.2;
    this.spotLight.penumbra = 0.5;
    this.spotLight.decay = 1.2;
    this.spotLight.distance = 50;
    this.spotLight.castShadow = true;
    this.spotLight.shadow.mapSize.width = 2048;
    this.spotLight.shadow.mapSize.height = 2048;
    this.spotLight.shadow.bias = -0.001;
    this.scene.add(this.spotLight);

    // Luz de Preenchimento para a Borda Acolchoada
    const fillLight = new THREE.DirectionalLight(0xdbeafe, 0.4);
    fillLight.position.set(0, 10, 20);
    this.scene.add(fillLight);
  }

  setupEnvironment(envType) {
    this.currentEnv = envType;
    const envPaths = {
      penthouse: 'assets/penthouse_bg.jpg',
      vegas: 'assets/vegas_bg.jpg',
      underground: 'assets/underground_bg.jpg',
      terrace: 'assets/terrace_bg.jpg'
    };

    const path = envPaths[envType] || envPaths.penthouse;

    this.textureLoader.load(path, (texture) => {
      texture.mapping = THREE.EquirectangularReflectionMapping;
      texture.colorSpace = THREE.SRGBColorSpace;

      // Fundo esférico 360° em perspectiva
      if (this.envMesh) this.scene.remove(this.envMesh);
      const sphereGeo = new THREE.SphereGeometry(70, 32, 24);
      const sphereMat = new THREE.MeshBasicMaterial({
        map: texture,
        side: THREE.BackSide
      });
      this.envMesh = new THREE.Mesh(sphereGeo, sphereMat);
      this.envMesh.rotation.y = Math.PI / 1.8;
      this.scene.add(this.envMesh);
    });
  }

  build3DTable() {
    this.scene.add(this.tableGroup);

    // 1. Superfície do Feltro Oval
    const feltShape = new THREE.Shape();
    const w = 11.5, h = 6.8, r = 3.4;
    feltShape.moveTo(-w/2 + r, -h/2);
    feltShape.lineTo(w/2 - r, -h/2);
    feltShape.absarc(w/2 - r, 0, r, -Math.PI/2, Math.PI/2, false);
    feltShape.lineTo(-w/2 + r, h/2);
    feltShape.absarc(-w/2 + r, 0, r, Math.PI/2, -Math.PI/2, false);

    const feltGeo = new THREE.ShapeGeometry(feltShape, 32);
    
    // Textura procedural de alta resolução para o feltro
    const feltCanvas = this.createProceduralFeltCanvas(this.currentFeltTheme);
    const feltTexture = new THREE.CanvasTexture(feltCanvas);
    feltTexture.wrapS = THREE.RepeatWrapping;
    feltTexture.wrapT = THREE.RepeatWrapping;
    feltTexture.repeat.set(4, 3);

    const feltMat = new THREE.MeshStandardMaterial({
      map: feltTexture,
      roughness: 0.85,
      metalness: 0.05,
      color: 0xffffff
    });

    this.feltMesh = new THREE.Mesh(feltGeo, feltMat);
    this.feltMesh.rotation.x = -Math.PI / 2;
    this.feltMesh.receiveShadow = true;
    this.tableGroup.add(this.feltMesh);

    // 2. Linha Dourada de Demarcação no Feltro
    const lineShape = new THREE.Shape();
    const lw = 9.5, lh = 5.2, lr = 2.6;
    lineShape.moveTo(-lw/2 + lr, -lh/2);
    lineShape.lineTo(lw/2 - lr, -lh/2);
    lineShape.absarc(lw/2 - lr, 0, lr, -Math.PI/2, Math.PI/2, false);
    lineShape.lineTo(-lw/2 + lr, lh/2);
    lineShape.absarc(-lw/2 + lr, 0, lr, Math.PI/2, -Math.PI/2, false);

    const linePoints = lineShape.getPoints();
    const lineGeo = new THREE.BufferGeometry().setFromPoints(linePoints);
    const lineMat = new THREE.LineBasicMaterial({ color: 0xe6ca65, transparent: true, opacity: 0.35, linewidth: 2 });
    const ringLine = new THREE.Line(lineGeo, lineMat);
    ringLine.rotation.x = -Math.PI / 2;
    ringLine.position.y = 0.01;
    this.tableGroup.add(ringLine);

    // 3. Apoio de Braço 3D Acolchoado (Armrest Bumper)
    // Extrusão de borda arredondada estilo Trendpoker
    const armrestPts = [];
    for (let i = 0; i <= 16; i++) {
      const a = (i / 16) * Math.PI;
      armrestPts.push(new THREE.Vector2(Math.cos(a) * 0.45 + 0.45, Math.sin(a) * 0.45));
    }

    const armrestCurve = new THREE.Shape(feltShape.getPoints());
    const extrudeSettings = {
      steps: 64,
      bevelEnabled: true,
      bevelSegments: 8,
      bevelSize: 0.35,
      bevelThickness: 0.3,
      depth: 0.2
    };

    const armrestGeo = new THREE.ExtrudeGeometry(armrestCurve, extrudeSettings);
    const armrestMat = new THREE.MeshStandardMaterial({
      color: 0x2b3038,
      roughness: 0.35,
      metalness: 0.25,
      bumpScale: 0.05
    });

    this.armrestMesh = new THREE.Mesh(armrestGeo, armrestMat);
    this.armrestMesh.rotation.x = -Math.PI / 2;
    this.armrestMesh.position.y = -0.15;
    this.armrestMesh.scale.set(1.08, 1.08, 1.08);
    this.armrestMesh.castShadow = true;
    this.armrestMesh.receiveShadow = true;
    this.tableGroup.add(this.armrestMesh);

    // 4. Baralho Físico 3D (Shoe Deck)
    const deckGeo = new THREE.BoxGeometry(1.8, 0.45, 2.6);
    const deckMat = new THREE.MeshStandardMaterial({
      color: 0x0d4a2b,
      roughness: 0.6,
      metalness: 0.1
    });
    this.deckMesh = new THREE.Mesh(deckGeo, deckMat);
    this.deckMesh.position.set(3.8, 0.25, -0.6);
    this.deckMesh.rotation.y = -0.15;
    this.deckMesh.castShadow = true;
    this.deckMesh.receiveShadow = true;
    this.tableGroup.add(this.deckMesh);

    // 5. Botão Físico DEALER em Acrílico Branco
    const dealerGeo = new THREE.CylinderGeometry(0.5, 0.5, 0.12, 32);
    const dealerCanvas = this.createDealerCanvas();
    const dealerTex = new THREE.CanvasTexture(dealerCanvas);
    
    const dealerMatSide = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.2 });
    const dealerMatTop = new THREE.MeshStandardMaterial({ map: dealerTex, roughness: 0.2 });
    
    this.dealerButtonMesh = new THREE.Mesh(dealerGeo, [dealerMatSide, dealerMatTop, dealerMatSide]);
    this.dealerButtonMesh.position.set(0, 0.06, 0);
    this.dealerButtonMesh.castShadow = true;
    this.tableGroup.add(this.dealerButtonMesh);
  }

  setFeltTheme(theme) {
    this.currentFeltTheme = theme;
    if (!this.feltMesh) return;
    const canvas = this.createProceduralFeltCanvas(theme);
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(4, 3);
    this.feltMesh.material.map = tex;
    this.feltMesh.material.needsUpdate = true;
  }

  createProceduralFeltCanvas(theme) {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext('2d');

    const themes = {
      emerald: { base: '#0a4b3b', dark: '#04241c', light: '#12634e' },
      crimson: { base: '#4a0e17', dark: '#28060c', light: '#681523' },
      midnight: { base: '#0d2b45', dark: '#051422', light: '#16436c' },
      obsidian: { base: '#1a1d20', dark: '#0c0e10', light: '#2c3137' }
    };

    const c = themes[theme] || themes.emerald;
    const grad = ctx.createRadialGradient(256, 256, 40, 256, 256, 320);
    grad.addColorStop(0, c.light);
    grad.addColorStop(0.6, c.base);
    grad.addColorStop(1, c.dark);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 512);

    // Ruído de veludo micro-tecido
    const imgData = ctx.getImageData(0, 0, 512, 512);
    const data = imgData.data;
    for (let i = 0; i < data.length; i += 4) {
      const n = (Math.random() - 0.5) * 8;
      data[i] = Math.min(255, Math.max(0, data[i] + n));
      data[i+1] = Math.min(255, Math.max(0, data[i+1] + n));
      data[i+2] = Math.min(255, Math.max(0, data[i+2] + n));
    }
    ctx.putImageData(imgData, 0, 0);

    return canvas;
  }

  createDealerCanvas() {
    const canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 128;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(64, 64, 62, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#d1d5db';
    ctx.lineWidth = 4;
    ctx.stroke();

    ctx.fillStyle = '#111827';
    ctx.font = 'bold 22px "Montserrat", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('DEALER', 64, 64);

    return canvas;
  }

  setupPlayerPositions() {
    // Coordenadas 3D dos 6 assentos (em volta do feltro oval)
    this.player3DPositions = [
      { x: 0, y: 0.05, z: 4.2, rotY: 0 },          // Assento 0 (Jogador Hero - Centro Inferior)
      { x: -5.2, y: 0.05, z: 2.2, rotY: 0.4 },     // Assento 1 (Esquerda Inferior)
      { x: -5.2, y: 0.05, z: -2.2, rotY: 0.8 },    // Assento 2 (Esquerda Superior)
      { x: 0, y: 0.05, z: -4.2, rotY: Math.PI },   // Assento 3 (Centro Superior)
      { x: 5.2, y: 0.05, z: -2.2, rotY: -0.8 },    // Assento 4 (Direita Superior)
      { x: 5.2, y: 0.05, z: 2.2, rotY: -0.4 }      // Assento 5 (Direita Inferior)
    ];
  }

  /**
   * Converte coordenadas 3D da cena para pixels da tela (para sincronizar o HUD 2D)
   */
  getScreenCoordinates(pos3D) {
    if (!this.camera || !this.renderer) return { x: 0, y: 0 };
    const vec = new THREE.Vector3(pos3D.x, pos3D.y, pos3D.z);
    vec.project(this.camera);

    const width = this.container.clientWidth;
    const height = this.container.clientHeight;

    return {
      x: (vec.x * 0.5 + 0.5) * width,
      y: (-(vec.y * 0.5) + 0.5) * height
    };
  }

  /**
   * Cria uma carta 3D física com frente e verso independentes
   */
  createCardMesh(card, isFacedown = false) {
    const cardGeo = new THREE.BoxGeometry(1.4, 0.02, 2.0);

    const frontCanvas = this.createCardFaceCanvas(card);
    const frontTex = new THREE.CanvasTexture(frontCanvas);
    frontTex.colorSpace = THREE.SRGBColorSpace;

    const backCanvas = this.createCardBackCanvas();
    const backTex = new THREE.CanvasTexture(backCanvas);
    backTex.colorSpace = THREE.SRGBColorSpace;

    const edgeMat = new THREE.MeshStandardMaterial({ color: 0xeeeeee, roughness: 0.5 });
    const frontMat = new THREE.MeshStandardMaterial({ map: frontTex, roughness: 0.35 });
    const backMat = new THREE.MeshStandardMaterial({ map: backTex, roughness: 0.35 });

    // Materiais: [direita, esquerda, topo, base, frente, verso]
    const materials = [edgeMat, edgeMat, frontMat, backMat, edgeMat, edgeMat];
    const mesh = new THREE.Mesh(cardGeo, materials);
    mesh.castShadow = true;
    mesh.receiveShadow = true;

    if (isFacedown) {
      mesh.rotation.x = Math.PI; // vira para baixo
    }

    return mesh;
  }

  createCardFaceCanvas(card) {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 360;
    const ctx = canvas.getContext('2d');

    // Fundo branco com borda sutil
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, 256, 360);
    ctx.strokeStyle = '#d1d5db';
    ctx.lineWidth = 4;
    ctx.strokeRect(4, 4, 248, 352);

    if (!card) return canvas;

    const isRed = card.color === 'red';
    ctx.fillStyle = isRed ? '#dc2626' : '#111827';

    // Canto Superior Esquerdo
    ctx.font = 'bold 36px "Montserrat", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(card.rankName, 18, 46);
    ctx.font = '30px sans-serif';
    ctx.fillText(card.suit, 20, 82);

    // Naipe Gigante Central
    ctx.font = '110px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(card.suit, 128, 180);

    // Canto Inferior Direito (Invertido)
    ctx.save();
    ctx.translate(238, 314);
    ctx.rotate(Math.PI);
    ctx.font = 'bold 36px "Montserrat", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(card.rankName, 0, 0);
    ctx.font = '30px sans-serif';
    ctx.fillText(card.suit, 2, 36);
    ctx.restore();

    return canvas;
  }

  createCardBackCanvas() {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 360;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#062b18';
    ctx.fillRect(0, 0, 256, 360);

    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 6;
    ctx.strokeRect(10, 10, 236, 340);

    // Padrão geométrico de losangos
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.15)';
    ctx.lineWidth = 2;
    for (let x = 20; x < 240; x += 20) {
      for (let y = 20; y < 340; y += 20) {
        ctx.strokeRect(x, y, 14, 14);
      }
    }

    // Coroa central
    ctx.fillStyle = '#e6ca65';
    ctx.font = '48px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('👑', 128, 180);

    return canvas;
  }

  /**
   * Distribui cartas com animação fluida 3D
   */
  dealCard3D(card, targetPos, targetRot, delay = 0, isFacedown = false) {
    const mesh = this.createCardMesh(card, isFacedown);
    // Começa no topo do baralho
    mesh.position.set(3.8, 2.5, -0.6);
    mesh.rotation.set(0, -0.15, 0);
    this.scene.add(mesh);

    const anim = {
      mesh,
      startPos: mesh.position.clone(),
      targetPos: new THREE.Vector3(targetPos.x, targetPos.y, targetPos.z),
      startRot: mesh.rotation.clone(),
      targetRot: new THREE.Euler(targetRot.x, targetRot.y, targetRot.z),
      progress: 0,
      speed: 0.045,
      delay: delay
    };

    this.animatingCards.push(anim);
    if (card) {
      this.cardMeshes.set(card.id, mesh);
    }
    return mesh;
  }

  /**
   * Renderiza cartas comunitárias no centro do feltro 3D
   */
  renderCommunityCards3D(cards) {
    // Remove cartas comunitárias anteriores
    for (let i = 0; i < 5; i++) {
      const oldKey = `comm_${i}`;
      if (this.cardMeshes.has(oldKey)) {
        this.scene.remove(this.cardMeshes.get(oldKey));
        this.cardMeshes.delete(oldKey);
      }
    }

    const startX = -3.2;
    const spacing = 1.6;

    cards.forEach((card, idx) => {
      const posX = startX + idx * spacing;
      const mesh = this.createCardMesh(card, false);
      mesh.position.set(posX, 0.02, 0.2);
      mesh.rotation.x = -Math.PI / 2;
      this.scene.add(mesh);
      this.cardMeshes.set(`comm_${idx}`, mesh);
    });
  }

  /**
   * Renderiza pilhas 3D de fichas de cerâmica no espaço
   */
  renderChips3D(playerBets, totalPot) {
    // Limpa fichas 3D anteriores
    this.chipMeshes.forEach(m => this.scene.remove(m));
    this.chipMeshes = [];

    // 1. Pilhas de Fichas do Pote Central
    if (totalPot > 0) {
      this.buildChipStack3D(0, 0.02, -0.8, totalPot);
    }

    // 2. Fichas apostadas de cada jogador
    playerBets.forEach((bet, seatIdx) => {
      if (bet > 0 && this.player3DPositions[seatIdx]) {
        const p = this.player3DPositions[seatIdx];
        const dirX = -p.x * 0.35;
        const dirZ = -p.z * 0.35;
        this.buildChipStack3D(p.x + dirX, 0.02, p.z + dirZ, bet);
      }
    });
  }

  buildChipStack3D(x, y, z, amount) {
    const chipGeo = new THREE.CylinderGeometry(0.38, 0.38, 0.08, 20);
    const colors = [
      { val: 1000, color: 0x111827 },
      { val: 500, color: 0x7e22ce },
      { val: 100, color: 0x111827 },
      { val: 25, color: 0x15803d },
      { val: 10, color: 0x1d4ed8 },
      { val: 5, color: 0xb91c1c }
    ];

    let rem = amount;
    let stackHeight = 0;

    for (const c of colors) {
      const count = Math.floor(rem / c.val);
      if (count > 0) {
        const visible = Math.min(count, 6);
        const mat = new THREE.MeshStandardMaterial({ color: c.color, roughness: 0.3 });
        
        for (let i = 0; i < visible; i++) {
          const mesh = new THREE.Mesh(chipGeo, mat);
          mesh.position.set(x, y + stackHeight * 0.08, z);
          mesh.castShadow = true;
          mesh.receiveShadow = true;
          this.scene.add(mesh);
          this.chipMeshes.push(mesh);
          stackHeight++;
        }
        rem %= c.val;
      }
    }
  }

  updateDealerButtonPos(seatIndex) {
    if (!this.dealerButtonMesh || !this.player3DPositions[seatIndex]) return;
    const p = this.player3DPositions[seatIndex];
    const offsetX = -p.x * 0.25 + 0.6;
    const offsetZ = -p.z * 0.25;
    this.dealerButtonMesh.position.set(p.x + offsetX, 0.06, p.z + offsetZ);
  }

  clearTable3D() {
    for (const mesh of this.cardMeshes.values()) {
      this.scene.remove(mesh);
    }
    this.cardMeshes.clear();
    this.chipMeshes.forEach(m => this.scene.remove(m));
    this.chipMeshes = [];
    this.animatingCards = [];
  }

  setupCameraInteraction() {
    this.container.addEventListener('mousedown', (e) => {
      this.isDragging = true;
      this.previousMousePosition = { x: e.clientX, y: e.clientY };
    });

    window.addEventListener('mouseup', () => {
      this.isDragging = false;
      this.targetCameraPos.x = 0;
      this.targetCameraPos.y = 15.5;
    });

    this.container.addEventListener('mousemove', (e) => {
      if (this.isDragging) {
        const deltaX = e.clientX - this.previousMousePosition.x;
        const deltaY = e.clientY - this.previousMousePosition.y;
        
        // Limita a rotação interativa para espiar a mesa (+/- 3 unidades)
        this.targetCameraPos.x = Math.max(-4, Math.min(4, this.targetCameraPos.x - deltaX * 0.02));
        this.targetCameraPos.y = Math.max(12, Math.min(18, this.targetCameraPos.y + deltaY * 0.02));
        
        this.previousMousePosition = { x: e.clientX, y: e.clientY };
      }
    });

    // Touch para dispositivos móveis
    this.container.addEventListener('touchstart', (e) => {
      if (e.touches.length === 1) {
        this.isDragging = true;
        this.previousMousePosition = { x: e.touches[0].clientX, y: e.touches[0].clientY };
      }
    });

    window.addEventListener('touchend', () => {
      this.isDragging = false;
      this.targetCameraPos.x = 0;
      this.targetCameraPos.y = 15.5;
    });

    this.container.addEventListener('touchmove', (e) => {
      if (this.isDragging && e.touches.length === 1) {
        const deltaX = e.touches[0].clientX - this.previousMousePosition.x;
        const deltaY = e.touches[0].clientY - this.previousMousePosition.y;
        this.targetCameraPos.x = Math.max(-4, Math.min(4, this.targetCameraPos.x - deltaX * 0.02));
        this.previousMousePosition = { x: e.touches[0].clientX, y: e.touches[0].clientY };
      }
    });
  }

  onWindowResize() {
    if (!this.camera || !this.renderer || !this.container) return;
    const w = this.container.clientWidth;
    const h = this.container.clientHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  }

  animate() {
    requestAnimationFrame(() => this.animate());

    // Suavização da posição da câmera (Damping)
    this.camera.position.x += (this.targetCameraPos.x - this.camera.position.x) * 0.08;
    this.camera.position.y += (this.targetCameraPos.y - this.camera.position.y) * 0.08;
    this.camera.lookAt(0, -0.5, 1.2);

    // Animação de cartas em trânsito
    for (let i = this.animatingCards.length - 1; i >= 0; i--) {
      const anim = this.animatingCards[i];
      if (anim.delay > 0) {
        anim.delay--;
        continue;
      }

      anim.progress += anim.speed;
      anim.mesh.position.lerpVectors(anim.startPos, anim.targetPos, anim.progress);
      
      // Curva de elevação suave em arco
      anim.mesh.position.y = anim.startPos.y + Math.sin(anim.progress * Math.PI) * 1.5;

      anim.mesh.rotation.x = THREE.MathUtils.lerp(anim.startRot.x, anim.targetRot.x, anim.progress);
      anim.mesh.rotation.y = THREE.MathUtils.lerp(anim.startRot.y, anim.targetRot.y, anim.progress);
      anim.mesh.rotation.z = THREE.MathUtils.lerp(anim.startRot.z, anim.targetRot.z, anim.progress);

      if (anim.progress >= 1) {
        anim.mesh.position.copy(anim.targetPos);
        anim.mesh.rotation.copy(anim.targetRot);
        this.animatingCards.splice(i, 1);
      }
    }

    if (this.renderer && this.scene && this.camera) {
      this.renderer.render(this.scene, this.camera);
    }
  }
}

window.Poker3DScene = Poker3DScene;
