/**
 * Royal Vault Poker - Máquina de Estados e Controlador de Partida (100% PT-BR)
 * Fluxo oficial de Texas Hold'em No-Limit:
 * WAITING -> PRE_FLOP -> FLOP -> TURN -> RIVER -> SHOWDOWN
 */

const FASES_DO_JOGO = {
  AGUARDANDO: 'WAITING',
  PRE_FLOP: 'PRE_FLOP',
  FLOP: 'FLOP',
  TURN: 'TURN',
  RIVER: 'RIVER',
  SHOWDOWN: 'SHOWDOWN'
};

class RoyalVaultApp {
  constructor() {
    this.gameMode = 'lobby';
    this.players = [];
    this.heroSeatIndex = 0;
    this.dealerSeatIndex = 0;
    this.activeTurnIndex = -1;
    this.communityCards = [];
    this.deck = new window.PokerEngine.Deck();

    // Apostas e Estado da Rodada
    this.smallBlind = 50;
    this.bigBlind = 100;
    this.currentPot = 0;
    this.sidePots = [];
    this.currentHighestBet = 0;
    this.minRaise = this.bigBlind;
    this.currentPhase = FASES_DO_JOGO.AGUARDANDO;
    this.handInProgress = false;
    this.difficulty = 'pro';
    this.currentEnv = 'vegas';

    // Carreira do Jogador
    this.playerProfile = this.loadPlayerProfile();
    this.playerStats = this.loadPlayerStats();

    // Rede WebRTC
    this.network = new window.NetworkEngine();

    this.init();
  }

  init() {
    this.setupEventListeners();
    window.PokerUI.updateLobbyProfile(this.playerProfile, this.playerStats);
    window.PokerUI.updateStatsModal(this.playerStats);
    window.PokerUI.showScreen('lobby');
  }

  loadPlayerProfile() {
    const saved = localStorage.getItem('rv_player_profile');
    if (saved) {
      try { return JSON.parse(saved); } catch (e) {}
    }
    return {
      name: 'High Roller',
      avatar: '👑',
      chips: 50000
    };
  }

  savePlayerProfile() {
    localStorage.setItem('rv_player_profile', JSON.stringify(this.playerProfile));
    window.PokerUI.updateLobbyProfile(this.playerProfile, this.playerStats);
  }

  loadPlayerStats() {
    const saved = localStorage.getItem('rv_player_stats');
    if (saved) {
      try { return JSON.parse(saved); } catch (e) {}
    }
    return {
      handsPlayed: 0,
      handsWon: 0,
      biggestPotWon: 0,
      totalEarnings: 0,
      bestHandName: 'Nenhuma ainda'
    };
  }

  savePlayerStats() {
    localStorage.setItem('rv_player_stats', JSON.stringify(this.playerStats));
    window.PokerUI.updateStatsModal(this.playerStats);
  }

  setupEventListeners() {
    // 1. Botões do Menu Principal (Lobby VIP)
    const btnSolo = document.getElementById('btn-menu-solo');
    const btnOnline = document.getElementById('btn-menu-online');
    const btnStats = document.getElementById('btn-menu-stats');
    const btnSettings = document.getElementById('btn-menu-settings');
    const btnRules = document.getElementById('btn-menu-rules');
    const btnRecharge = document.getElementById('btn-recharge-lobby');

    if (btnSolo) btnSolo.onclick = () => { try { window.SoundSys.ensureContext(); } catch(e){} this.openSoloModal(); };
    if (btnOnline) btnOnline.onclick = () => { try { window.SoundSys.ensureContext(); } catch(e){} this.openOnlineModal(); };
    if (btnStats) btnStats.onclick = () => { try { window.SoundSys.ensureContext(); } catch(e){} this.openStatsModal(); };
    if (btnSettings) btnSettings.onclick = () => { try { window.SoundSys.ensureContext(); } catch(e){} this.openSettingsModal(); };
    if (btnRules) btnRules.onclick = () => { try { window.SoundSys.ensureContext(); } catch(e){} this.openRulesModal(); };
    if (btnRecharge) btnRecharge.onclick = () => { try { window.SoundSys.ensureContext(); } catch(e){} this.rechargeChips(); };

    // 2. Botões do Header da Mesa
    const btnPause = document.getElementById('btn-table-pause');
    const btnChat = document.getElementById('btn-table-chat');
    const btnSound = document.getElementById('btn-table-sound');

    if (btnPause) btnPause.onclick = () => this.openPauseModal();
    if (btnChat) btnChat.onclick = () => this.toggleChat();
    if (btnSound) btnSound.onclick = () => this.toggleSound();

    // 3. Fechamento de Modais
    document.querySelectorAll('.modal-close, .modal-cancel').forEach(btn => {
      btn.onclick = (e) => {
        const modal = e.target.closest('.modal-overlay');
        if (modal) modal.classList.remove('active');
      };
    });

    // 4. Iniciar Jogo Solo
    const btnStartSolo = document.getElementById('btn-start-solo');
    if (btnStartSolo) {
      btnStartSolo.onclick = (e) => this.handleStartSolo(e);
    }

    // 5. Hospedar Sala Online
    const btnHost = document.getElementById('btn-host-room');
    if (btnHost) {
      btnHost.onclick = () => {
        const hostName = document.getElementById('online-player-name').value.trim() || this.playerProfile.name;
        const buyIn = Number(document.getElementById('online-buyin').value) || 10000;
        this.hostOnlineRoom(hostName, buyIn);
      };
    }

    // 6. Entrar em Sala Online
    const btnJoin = document.getElementById('btn-join-room');
    if (btnJoin) {
      btnJoin.onclick = () => {
        const playerName = document.getElementById('online-player-name').value.trim() || this.playerProfile.name;
        const roomCode = document.getElementById('join-room-code').value.trim();
        if (!roomCode) {
          alert('Por favor, informe o código de 6 dígitos da sala (ex: RV-123456).');
          return;
        }
        this.joinOnlineRoom(playerName, roomCode);
      };
    }

    // 7. Ações do Menu de Pausa na Mesa
    const btnPauseReturn = document.getElementById('btn-pause-return-lobby');
    if (btnPauseReturn) {
      btnPauseReturn.onclick = () => {
        if (confirm('Tem certeza que deseja sair da mesa e retornar ao Menu Principal?')) {
          this.handInProgress = false;
          this.currentPhase = FASES_DO_JOGO.AGUARDANDO;
          window.PokerUI.stopTurnTimer();
          document.getElementById('pause-modal').classList.remove('active');
          window.PokerUI.showScreen('lobby');
          this.gameMode = 'lobby';
          window.PokerUI.updateLobbyProfile(this.playerProfile, this.playerStats);
        }
      };
    }

    const btnPauseRules = document.getElementById('btn-pause-rules');
    if (btnPauseRules) {
      btnPauseRules.onclick = () => {
        document.getElementById('pause-modal').classList.remove('active');
        this.openRulesModal();
      };
    }

    const btnPauseRecharge = document.getElementById('btn-pause-recharge');
    if (btnPauseRecharge) {
      btnPauseRecharge.onclick = () => {
        this.rechargeChips();
      };
    }

    // 8. Chat
    const chatInput = document.getElementById('chat-input');
    const sendChat = () => {
      const text = chatInput.value.trim();
      if (!text) return;
      const hero = this.players[this.heroSeatIndex] || { name: this.playerProfile.name };
      window.PokerUI.addChatMessage(hero.name, text);
      if (this.gameMode === 'online_host' || this.gameMode === 'online_client') {
        this.network.sendChat(hero.name, text);
      }
      chatInput.value = '';
    };

    const btnSendChat = document.getElementById('btn-send-chat');
    if (btnSendChat) btnSendChat.onclick = sendChat;
    if (chatInput) chatInput.onkeydown = (e) => { if (e.key === 'Enter') sendChat(); };

    // 9. Configurações de Som, Música e Cenário
    const setVol = document.getElementById('setting-volume');
    if (setVol) {
      setVol.oninput = (e) => {
        try { window.SoundSys.setVolume(Number(e.target.value) / 100); } catch(err){}
      };
    }

    const setMus = document.getElementById('setting-music');
    if (setMus) {
      setMus.oninput = (e) => {
        try { window.SoundSys.setMusicVolume(Number(e.target.value) / 100); } catch(err){}
      };
    }

    const setFelt = document.getElementById('setting-felt');
    if (setFelt) {
      setFelt.onchange = (e) => {
        window.PokerUI.setFeltTheme(e.target.value);
      };
    }

    const setEnv = document.getElementById('setting-environment');
    if (setEnv) {
      setEnv.onchange = (e) => {
        this.currentEnv = e.target.value;
        window.PokerUI.setEnvironment(e.target.value);
      };
    }
  }

  rechargeChips() {
    this.playerProfile.chips += 10000;
    this.savePlayerProfile();
    try { window.SoundSys.playChipScoop(); } catch(e){}
    window.PokerUI.showAnnouncement('RECARGA CONCLUÍDA', '+ R$ 10.000 Fichas adicionadas!');
    window.PokerUI.addChatMessage('Sistema', 'Você recebeu uma recarga bônus de R$ 10.000 fichas!', true);
    
    if (this.players[this.heroSeatIndex]) {
      this.players[this.heroSeatIndex].chips += 10000;
      this.renderGameState();
    }
  }

  toggleSound() {
    let isMuted = false;
    try { isMuted = window.SoundSys.toggleMute(); } catch(e){}
    const btn = document.getElementById('btn-table-sound');
    if (btn) btn.innerHTML = isMuted ? '🔇' : '🔊';
  }

  toggleChat() {
    if (window.PokerUI.chatDrawer) {
      window.PokerUI.chatDrawer.classList.toggle('open');
    }
  }

  openSoloModal() {
    const m = document.getElementById('modal-solo') || document.getElementById('solo-modal');
    if (m) m.classList.add('active');
  }

  openOnlineModal() {
    const m = document.getElementById('modal-online') || document.getElementById('online-modal');
    if (m) m.classList.add('active');
  }

  openStatsModal() {
    window.PokerUI.updateStatsModal(this.playerStats);
    const m = document.getElementById('modal-stats') || document.getElementById('stats-modal');
    if (m) m.classList.add('active');
  }

  openSettingsModal() {
    const m = document.getElementById('modal-settings') || document.getElementById('settings-modal');
    if (m) m.classList.add('active');
  }

  openRulesModal() {
    const m = document.getElementById('modal-rules') || document.getElementById('rules-modal');
    if (m) m.classList.add('active');
  }

  openPauseModal() {
    const m = document.getElementById('modal-pause') || document.getElementById('pause-modal');
    if (m) m.classList.add('active');
  }

  applyPresetBet(presetType) {
    const hero = this.players[this.heroSeatIndex];
    if (!hero || this.activeTurnIndex !== this.heroSeatIndex) return;

    const pot = this.currentPot + this.calculateCommittedBets();
    const minTarget = Math.max(this.minRaise, this.currentHighestBet + this.minRaise);
    const maxTarget = hero.chips + hero.currentBet;

    if (maxTarget < minTarget) return;

    const clamp = (val) => Math.max(minTarget, Math.min(maxTarget, Math.floor(val)));
    let target = minTarget;

    if (presetType === 'min') target = minTarget;
    if (presetType === 'half-pot') target = clamp(pot * 0.5 + this.currentHighestBet);
    if (presetType === 'three-quarter') target = clamp(pot * 0.75 + this.currentHighestBet);
    if (presetType === 'pot') target = clamp(pot + this.currentHighestBet);
    if (presetType === 'allin') target = maxTarget;

    const slider = window.PokerUI.betSlider;
    if (slider) {
      slider.value = target;
      if (window.PokerUI.betDisplay) window.PokerUI.betDisplay.textContent = `R$ ${target.toLocaleString('pt-BR')}`;
      if (window.PokerUI.raiseAmountSpan) window.PokerUI.raiseAmountSpan.textContent = `R$ ${target.toLocaleString('pt-BR')}`;
    }
  }

  handleStartSolo(e) {
    if (e && e.preventDefault) e.preventDefault();
    try { window.SoundSys.ensureContext(); } catch(err){}
    const heroNameInput = document.getElementById('solo-player-name');
    const heroName = (heroNameInput && heroNameInput.value.trim()) || this.playerProfile.name;
    
    const buyInEl = document.getElementById('solo-buyin');
    const buyIn = Number(buyInEl ? buyInEl.value : 10000) || 10000;
    
    const blindsEl = document.getElementById('solo-blinds');
    const blinds = (blindsEl ? blindsEl.value : '50/100').split('/');
    this.smallBlind = Number(blinds[0]) || 50;
    this.bigBlind = Number(blinds[1]) || 100;
    
    const diffEl = document.getElementById('solo-difficulty');
    this.difficulty = diffEl ? diffEl.value : 'pro';
    
    const themeEl = document.getElementById('solo-table-theme');
    const theme = themeEl ? themeEl.value : 'emerald';
    
    const envEl = document.getElementById('solo-environment');
    const env = envEl ? envEl.value : 'vegas';

    this.playerProfile.name = heroName;
    this.savePlayerProfile();
    this.currentEnv = env;
    
    const modal = document.getElementById('solo-modal');
    if (modal) modal.classList.remove('active');
    this.startSoloGame(heroName, buyIn, theme, env);
  }

  /**
   * Inicia Mesa Solo 2.5D contra 5 Bots
   */
  startSoloGame(heroName, buyIn, theme = 'emerald', env = 'vegas') {
    this.gameMode = 'solo';
    window.PokerUI.showScreen('table');
    window.PokerUI.setEnvironment(env);
    window.PokerUI.setFeltTheme(theme);

    this.players = [
      { id: 'hero', name: heroName, avatar: this.playerProfile.avatar, chips: buyIn, isBot: false, holeCards: [], currentBet: 0, totalBet: 0, folded: false, isAllIn: false, lastAction: '' },
      new window.PokerBot('bot_1', 'Víbora (Agressivo)', 'tag', '🐍', buyIn, this.difficulty),
      new window.PokerBot('bot_2', 'Barnaby (Passivo)', 'calling_station', '🤠', buyIn, this.difficulty),
      new window.PokerBot('bot_3', 'Midas (Blefador)', 'maniac', '🦁', buyIn, this.difficulty),
      new window.PokerBot('bot_4', 'Sofia (Tubarão)', 'gto', '🦊', buyIn, this.difficulty),
      new window.PokerBot('bot_5', 'Duque (Equilibrado)', 'gto', '🎩', buyIn, this.difficulty)
    ];

    this.heroSeatIndex = 0;
    this.dealerSeatIndex = 0;
    
    const stakesEl = document.getElementById('table-stakes-info');
    if (stakesEl) stakesEl.textContent = `R$ ${this.smallBlind} / R$ ${this.bigBlind}`;
    window.PokerUI.addChatMessage('Carteador', `Bem-vindo ao Royal Vault Poker, ${heroName}! Blinds: R$ ${this.smallBlind}/R$ ${this.bigBlind}.`, true);
    
    setTimeout(() => this.startNewHand(), 400);
  }

  /**
   * 1. FASE INICIAL: PRE_FLOP
   * Embaralha e distribui exatamente 2 cartas para cada jogador (fixas até o Showdown).
   * Lança os Small e Big Blinds e inicia a primeira rodada de apostas no UTG.
   */
  startNewHand() {
    if (this.gameMode === 'lobby') return;
    this.handInProgress = true;
    this.currentPhase = FASES_DO_JOGO.PRE_FLOP;
    window.PokerUI.clearWinningGlow();

    // Recarrega bots zerados
    this.players.forEach(p => {
      if (p.chips <= 0) {
        p.chips = 10000;
        window.PokerUI.addChatMessage('Carteador', `${p.name} recomprou fichas (R$ 10.000).`, true);
      }
    });

    this.deck.reset();
    this.communityCards = [];
    this.currentPot = 0;
    this.sidePots = [];
    this.currentHighestBet = 0;
    this.minRaise = this.bigBlind;

    // Reseta estado dos jogadores para a nova mão
    this.players.forEach(p => {
      p.holeCards = [];
      p.currentBet = 0;
      p.totalBet = 0;
      p.folded = false;
      p.isAllIn = false;
      p.lastAction = '';
    });

    const numPlayers = this.players.length;
    const sbIndex = (this.dealerSeatIndex + 1) % numPlayers;
    const bbIndex = (this.dealerSeatIndex + 2) % numPlayers;

    // Lançamento dos Blinds obrigatórios
    this.postBet(this.players[sbIndex], this.smallBlind, 'SB');
    this.postBet(this.players[bbIndex], this.bigBlind, 'BB');
    this.currentHighestBet = this.bigBlind;
    this.minRaise = this.bigBlind;

    // Distribuição de 2 cartas fixas para cada jogador da mesa
    this.players.forEach((player) => {
      player.holeCards = [this.deck.deal(), this.deck.deal()];
    });

    try { window.SoundSys.playCardDeal(); } catch(e){}
    this.renderGameState();
    this.updateHeroHandStrength();

    this.playerStats.handsPlayed++;
    this.savePlayerStats();

    // Primeira ação pré-flop: Under The Gun (UTG)
    const utgIndex = (this.dealerSeatIndex + 3) % numPlayers;
    this.runBettingRound(utgIndex);
  }

  postBet(player, amount, actionName) {
    const actualBet = Math.min(player.chips, amount);
    player.chips -= actualBet;
    player.currentBet += actualBet;
    player.totalBet += actualBet;
    player.lastAction = actionName;
    if (player.chips === 0) player.isAllIn = true;
  }

  /**
   * Controlador do fluxo de apostas da fase atual
   */
  runBettingRound(startIndex) {
    if (this.gameMode === 'lobby' || !this.handInProgress) return;
    this.activeTurnIndex = startIndex;

    const remainingPlayers = this.players.filter(p => !p.folded);
    if (remainingPlayers.length === 1) {
      this.awardPotToSoleSurvivor(remainingPlayers[0]);
      return;
    }

    if (this.isBettingRoundComplete()) {
      this.advanceToNextPhase();
      return;
    }

    const currentPlayer = this.players[this.activeTurnIndex];

    if (currentPlayer.folded || currentPlayer.isAllIn) {
      this.advanceTurn();
      return;
    }

    this.renderGameState();

    if (this.activeTurnIndex === this.heroSeatIndex && !currentPlayer.isBot) {
      window.PokerUI.showAnnouncement('SUA VEZ DE JOGAR');
      window.PokerUI.enableBettingControls(
        currentPlayer,
        this.currentHighestBet,
        this.currentPot + this.calculateCommittedBets(),
        this.minRaise,
        (action, amount) => this.handlePlayerAction(this.heroSeatIndex, action, amount)
      );
      window.PokerUI.startTurnTimer(this.heroSeatIndex, 25, () => {
        const canCheck = (this.currentHighestBet - currentPlayer.currentBet) === 0;
        this.handlePlayerAction(this.heroSeatIndex, canCheck ? 'check' : 'fold');
      });
    } else if (currentPlayer.isBot) {
      window.PokerUI.disableBettingControls(`⏳ Vez de ${currentPlayer.name}...`);
      window.PokerUI.startTurnTimer(this.activeTurnIndex, 10);

      const tableState = {
        communityCards: this.communityCards,
        currentHighestBet: this.currentHighestBet,
        currentPot: this.currentPot + this.calculateCommittedBets(),
        bigBlind: this.bigBlind,
        minRaise: this.minRaise,
        round: this.currentPhase.toLowerCase()
      };

      const decision = currentPlayer.decideAction(tableState);
      setTimeout(() => {
        if (this.handInProgress && this.activeTurnIndex === this.players.indexOf(currentPlayer)) {
          this.handlePlayerAction(this.activeTurnIndex, decision.action, decision.amount);
        }
      }, decision.thinkTimeMs || 350);
    }
  }

  /**
   * Registra a jogada de um jogador (Mesa, Pagar, Desistir, Aumentar, All-in)
   */
  handlePlayerAction(playerIndex, action, amount = 0) {
    window.PokerUI.stopTurnTimer();
    const player = this.players[playerIndex];
    if (!player || player.folded) return;

    if (action === 'fold') {
      player.folded = true;
      player.lastAction = 'Fold';
      window.PokerUI.addChatMessage('Carteador', `${player.name} desistiu da mão.`);
    } else if (action === 'check') {
      player.lastAction = 'Check';
      window.PokerUI.addChatMessage('Carteador', `${player.name} deu mesa / passou.`);
    } else if (action === 'call') {
      const callNeeded = this.currentHighestBet - player.currentBet;
      const actualCall = Math.min(player.chips, callNeeded);
      player.chips -= actualCall;
      player.currentBet += actualCall;
      player.totalBet += actualCall;
      if (player.chips === 0) player.isAllIn = true;
      player.lastAction = player.isAllIn ? 'All-in' : 'Call';
      window.PokerUI.addChatMessage('Carteador', `${player.name} pagou R$ ${actualCall.toLocaleString('pt-BR')}.`);
    } else if (action === 'allin') {
      const totalChips = player.chips;
      player.currentBet += totalChips;
      player.totalBet += totalChips;
      player.chips = 0;
      player.isAllIn = true;
      if (player.currentBet > this.currentHighestBet) {
        this.minRaise = Math.max(this.minRaise, player.currentBet - this.currentHighestBet);
        this.currentHighestBet = player.currentBet;
      }
      player.lastAction = 'All-in';
      window.PokerUI.addChatMessage('Carteador', `${player.name} foi de TUDO OU NADA (R$ ${player.currentBet.toLocaleString('pt-BR')})!`);
    } else if (action === 'bet' || action === 'raise') {
      const targetBet = amount;
      const raiseDiff = targetBet - player.currentBet;
      const actualRaise = Math.min(player.chips, raiseDiff);
      
      player.chips -= actualRaise;
      player.currentBet += actualRaise;
      player.totalBet += actualRaise;

      const minRaiseIncrease = player.currentBet - this.currentHighestBet;
      if (minRaiseIncrease > this.minRaise) {
        this.minRaise = minRaiseIncrease;
      }
      this.currentHighestBet = player.currentBet;

      if (player.chips === 0) player.isAllIn = true;
      player.lastAction = player.isAllIn ? 'All-in' : (action === 'bet' ? 'Bet' : 'Raise');
      const actionNamePT = player.isAllIn ? 'foi de Tudo ou Nada' : (action === 'bet' ? 'apostou' : 'aumentou para');
      window.PokerUI.addChatMessage('Carteador', `${player.name} ${actionNamePT} R$ ${player.currentBet.toLocaleString('pt-BR')}.`);
    }

    if (this.gameMode === 'online_host') {
      this.broadcastOnlineState();
    }

    this.advanceTurn();
  }

  advanceTurn() {
    this.activeTurnIndex = (this.activeTurnIndex + 1) % this.players.length;
    this.runBettingRound(this.activeTurnIndex);
  }

  calculateCommittedBets() {
    return this.players.reduce((sum, p) => sum + p.currentBet, 0);
  }

  /**
   * Verifica se a rodada de apostas da fase atual foi concluída
   */
  isBettingRoundComplete() {
    const contenders = this.players.filter(p => !p.folded);
    if (contenders.length <= 1) return true;

    const activePlayers = contenders.filter(p => !p.isAllIn);
    if (activePlayers.length === 0) return true;

    return contenders.every(p => {
      if (p.folded || p.isAllIn) return true;
      return p.lastAction !== '' && p.lastAction !== 'SB' && p.lastAction !== 'BB' && p.currentBet === this.currentHighestBet;
    });
  }

  /**
   * MÁQUINA DE ESTADOS: Transição de Fases (PRE_FLOP -> FLOP -> TURN -> RIVER -> SHOWDOWN)
   */
  advanceToNextPhase() {
    // 1. Puxa todas as apostas da rodada para o Pote Central
    this.currentPot += this.calculateCommittedBets();
    this.sidePots = window.PokerEngine.SidePotCalculator.calculatePots(this.players);
    this.currentHighestBet = 0;
    this.minRaise = this.bigBlind;

    this.players.forEach(p => {
      p.currentBet = 0;
      if (p.lastAction !== 'Fold' && p.lastAction !== 'All-in') {
        p.lastAction = '';
      }
    });

    try { window.SoundSys.playChipScoop(); } catch(e){}

    // 2. Transição de Fase
    if (this.currentPhase === FASES_DO_JOGO.PRE_FLOP) {
      this.currentPhase = FASES_DO_JOGO.FLOP;
      this.communityCards = [this.deck.deal(), this.deck.deal(), this.deck.deal()];
      try { window.SoundSys.playCardFlip(); } catch(e){}
      window.PokerUI.showAnnouncement('O FLOP', '3 Cartas Comunitárias Reveladas');
      window.PokerUI.disableBettingControls('🃏 Flop Revelado...');
    } else if (this.currentPhase === FASES_DO_JOGO.FLOP) {
      this.currentPhase = FASES_DO_JOGO.TURN;
      this.communityCards.push(this.deck.deal());
      try { window.SoundSys.playCardFlip(); } catch(e){}
      window.PokerUI.showAnnouncement('O TURN', '4ª Carta Revelada');
      window.PokerUI.disableBettingControls('🃏 Turn Revelado...');
    } else if (this.currentPhase === FASES_DO_JOGO.TURN) {
      this.currentPhase = FASES_DO_JOGO.RIVER;
      this.communityCards.push(this.deck.deal());
      try { window.SoundSys.playCardFlip(); } catch(e){}
      window.PokerUI.showAnnouncement('O RIVER', '5ª e Última Carta Revelada');
      window.PokerUI.disableBettingControls('🃏 River Revelado...');
    } else if (this.currentPhase === FASES_DO_JOGO.RIVER) {
      this.resolveShowdown();
      return;
    }

    this.updateHeroHandStrength();
    this.renderGameState();

    // Se todos ou quase todos estão All-in, avança automaticamente até o Showdown
    const activeContenders = this.players.filter(p => !p.folded && !p.isAllIn);
    if (activeContenders.length <= 1 && this.players.filter(p => !p.folded).length > 1) {
      setTimeout(() => this.advanceToNextPhase(), 1200);
      return;
    }

    // Inicia nova rodada de apostas no primeiro jogador ativo após o Dealer (SB)
    const sbIndex = (this.dealerSeatIndex + 1) % this.players.length;
    setTimeout(() => this.runBettingRound(sbIndex), 400);
  }

  /**
   * FASE FINAL: SHOWDOWN
   * Avaliação oficial das mãos (Melhores 5 cartas de 7), cálculo de potes e premiação.
   */
  resolveShowdown() {
    this.currentPhase = FASES_DO_JOGO.SHOWDOWN;
    window.PokerUI.disableBettingControls('Revelação das Cartas no Showdown');
    window.PokerUI.showAnnouncement('REVELAÇÃO DAS CARTAS');

    const contenders = this.players.filter(p => !p.folded);
    const evaluations = [];

    contenders.forEach(p => {
      const allCards = [...p.holeCards, ...this.communityCards];
      const evaluated = window.PokerEngine.HandEvaluator.evaluate(allCards);
      evaluations.push({
        player: p,
        hand: evaluated
      });
      window.PokerUI.addChatMessage('Carteador', `${p.name} revelou: ${evaluated.name}.`);
    });

    const sidePots = window.PokerEngine.SidePotCalculator.calculatePots(this.players);
    const winnersList = [];

    sidePots.forEach((pot) => {
      const eligibleEvals = evaluations.filter(e => pot.eligible.includes(e.player.id));
      if (eligibleEvals.length === 0) return;

      eligibleEvals.sort((a, b) => window.PokerEngine.HandEvaluator.compareHands(b.hand, a.hand));
      const bestScore = eligibleEvals[0].hand;
      const potWinners = eligibleEvals.filter(e => window.PokerEngine.HandEvaluator.compareHands(e.hand, bestScore) === 0);
      const splitShare = Math.floor(pot.amount / potWinners.length);

      potWinners.forEach(w => {
        w.player.chips += splitShare;
        winnersList.push({ player: w.player, hand: w.hand, amount: splitShare });
      });
    });

    if (winnersList.length > 0) {
      const primaryWinner = winnersList[0];
      const victoryTitle = `${primaryWinner.player.name} VENCEU O POTE!`;
      const victorySub = `Ganhou R$ ${primaryWinner.amount.toLocaleString('pt-BR')} com ${primaryWinner.hand.name}`;
      
      window.PokerUI.showVictoryBanner(victoryTitle, victorySub);
      try { window.SoundSys.playWinnerFanfare(); } catch(e){}

      const winnerSeatEl = document.getElementById(`player-seat-${this.players.indexOf(primaryWinner.player)}`);
      if (winnerSeatEl) winnerSeatEl.classList.add('winner');

      if (primaryWinner.player === this.players[this.heroSeatIndex]) {
        this.playerStats.handsWon++;
        this.playerStats.totalEarnings += primaryWinner.amount;
        if (primaryWinner.amount > this.playerStats.biggestPotWon) {
          this.playerStats.biggestPotWon = primaryWinner.amount;
        }
        this.playerStats.bestHandName = primaryWinner.hand.name;
        this.playerProfile.chips = this.players[this.heroSeatIndex].chips;
        this.savePlayerProfile();
        this.savePlayerStats();
      }
    }

    this.renderGameState();

    setTimeout(() => {
      if (this.gameMode === 'lobby') return;
      document.querySelectorAll('.player-seat').forEach(s => s.classList.remove('winner'));
      this.dealerSeatIndex = (this.dealerSeatIndex + 1) % this.players.length;
      this.handInProgress = false;
      this.startNewHand();
    }, 4500);
  }

  awardPotToSoleSurvivor(winner) {
    this.currentPot += this.calculateCommittedBets();
    winner.chips += this.currentPot;
    
    const victoryTitle = `${winner.name} VENCEU O POTE!`;
    const victorySub = `R$ ${this.currentPot.toLocaleString('pt-BR')} (Todos os oponentes desistiram)`;
    
    window.PokerUI.showVictoryBanner(victoryTitle, victorySub);
    window.PokerUI.addChatMessage('Carteador', `${winner.name} venceu R$ ${this.currentPot.toLocaleString('pt-BR')} (Todos os adversários desistiram).`, true);
    try { window.SoundSys.playChipScoop(); } catch(e){}

    if (winner === this.players[this.heroSeatIndex]) {
      this.playerStats.handsWon++;
      this.playerStats.totalEarnings += this.currentPot;
      if (this.currentPot > this.playerStats.biggestPotWon) {
        this.playerStats.biggestPotWon = this.currentPot;
      }
      this.playerProfile.chips = this.players[this.heroSeatIndex].chips;
      this.savePlayerProfile();
      this.savePlayerStats();
    }

    this.renderGameState();

    setTimeout(() => {
      if (this.gameMode === 'lobby') return;
      this.dealerSeatIndex = (this.dealerSeatIndex + 1) % this.players.length;
      this.handInProgress = false;
      this.startNewHand();
    }, 2400);
  }

  updateHeroHandStrength() {
    const hero = this.players[this.heroSeatIndex];
    if (!hero || hero.folded || !hero.holeCards || hero.holeCards.length === 0) {
      window.PokerUI.updateHandStrength(null);
      return;
    }

    const availableCards = [...hero.holeCards, ...this.communityCards];
    const drawInfo = (this.communityCards.length >= 3 && this.communityCards.length < 5) 
      ? window.PokerEngine.HandEvaluator.detectDraws(availableCards) 
      : null;

    if (availableCards.length >= 5) {
      const evalHand = window.PokerEngine.HandEvaluator.evaluate(availableCards);
      window.PokerUI.updateHandStrength(`✨ ${evalHand.name}`, drawInfo);
    } else if (availableCards.length >= 2) {
      const c1 = hero.holeCards[0];
      const c2 = hero.holeCards[1];
      let desc = `🎴 Cartas: ${c1.rankName}${c1.suit} ${c2.rankName}${c2.suit}`;
      if (c1.rank === c2.rank) {
        desc = `👑 Par Inicial de ${c1.rankName}s`;
      } else if (c1.suit === c2.suit) {
        desc = `💎 Conectores de ${window.PokerEngine.NOMES_NAIPES[c1.suit] || c1.suit}`;
      }
      window.PokerUI.updateHandStrength(desc, null);
    }
  }

  renderGameState() {
    const displayPlayers = this.players.map((p, idx) => {
      const isHero = (idx === this.heroSeatIndex);
      const isShowdown = (this.currentPhase === FASES_DO_JOGO.SHOWDOWN);
      return {
        ...p,
        holeCards: (isHero || isShowdown) ? p.holeCards : [null, null]
      };
    });

    const playerBets = this.players.map(p => p.currentBet);

    window.PokerUI.renderSeats(displayPlayers, this.activeTurnIndex, this.dealerSeatIndex);
    window.PokerUI.renderCommunityCards(this.communityCards);
    window.PokerUI.updatePot(this.currentPot + this.calculateCommittedBets(), this.sidePots, playerBets);
  }

  /**
   * Salas Online (WebRTC PeerJS)
   */
  async hostOnlineRoom(hostName, buyIn) {
    this.gameMode = 'online_host';
    const heroPlayer = { id: 'host_' + Date.now(), name: hostName, avatar: this.playerProfile.avatar, chips: buyIn, isBot: false, holeCards: [], currentBet: 0, totalBet: 0, folded: false, isAllIn: false, lastAction: '' };
    this.players = [heroPlayer];
    this.heroSeatIndex = 0;

    try {
      const { roomCode } = await this.network.createRoom(null, heroPlayer, {
        onPlayerJoined: (player) => this.handleRemotePlayerJoin(player),
        onPlayerLeft: (peerId) => this.handleRemotePlayerLeave(peerId),
        onMessage: (msg, sender) => this.handleRemoteMessage(msg, sender)
      });

      document.getElementById('online-modal').classList.remove('active');
      window.PokerUI.showScreen('table');
      window.PokerUI.showAnnouncement('SALA CRIADA!', `Código: ${roomCode}`);
      window.PokerUI.addChatMessage('Sistema', `Sala criada com sucesso! Convide amigos com o Código: ${roomCode}`, true);
      
      for (let i = 1; i <= 3; i++) {
        this.players.push(new window.PokerBot(`bot_${i}`, `Convidado ${i}`, 'gto', '🤖', buyIn, 'pro'));
      }
      this.startNewHand();
    } catch (err) {
      alert('Não foi possível criar a sala online: ' + err.message);
    }
  }

  async joinOnlineRoom(playerName, roomCode) {
    this.gameMode = 'online_client';
    const localPlayer = { id: 'client_' + Date.now(), name: playerName, avatar: this.playerProfile.avatar, chips: 10000 };

    try {
      await this.network.joinRoom(roomCode, localPlayer, {
        onMessage: (data) => this.handleHostStateMessage(data),
        onError: (err) => alert('Erro de conexão: ' + err.message)
      });

      document.getElementById('online-modal').classList.remove('active');
      window.PokerUI.showScreen('table');
      window.PokerUI.showAnnouncement('CONECTADO!', `Sala: ${roomCode}`);
    } catch (err) {
      alert('Falha ao conectar na sala ' + roomCode);
    }
  }

  handleRemotePlayerJoin(player) {
    if (this.players.length >= 6) return false;
    this.players.push({
      ...player,
      chips: 10000,
      holeCards: [],
      currentBet: 0,
      totalBet: 0,
      folded: false,
      isAllIn: false,
      lastAction: ''
    });
    window.PokerUI.addChatMessage('Sistema', `${player.name} entrou na mesa!`, true);
    this.broadcastOnlineState();
    return true;
  }

  handleRemotePlayerLeave(peerId) {
    this.players = this.players.filter(p => p.peerId !== peerId);
    this.broadcastOnlineState();
  }

  handleRemoteMessage(msg, sender) {
    if (msg.type === 'ACTION') {
      const idx = this.players.findIndex(p => p.peerId === sender);
      if (idx !== -1 && idx === this.activeTurnIndex) {
        this.handlePlayerAction(idx, msg.action, msg.amount);
      }
    } else if (msg.type === 'CHAT_MESSAGE') {
      window.PokerUI.addChatMessage(msg.sender, msg.text);
      this.network.sendChat(msg.sender, msg.text);
    }
  }

  broadcastOnlineState() {
    this.network.send({
      type: 'STATE_UPDATE',
      communityCards: this.communityCards,
      currentPot: this.currentPot,
      currentHighestBet: this.currentHighestBet,
      activeTurnIndex: this.activeTurnIndex,
      dealerSeatIndex: this.dealerSeatIndex,
      currentPhase: this.currentPhase,
      players: this.players.map(p => ({
        id: p.id,
        name: p.name,
        avatar: p.avatar,
        chips: p.chips,
        currentBet: p.currentBet,
        folded: p.folded,
        isAllIn: p.isAllIn,
        lastAction: p.lastAction
      }))
    });
  }

  handleHostStateMessage(msg) {
    if (msg.type === 'STATE_UPDATE') {
      this.communityCards = msg.communityCards;
      this.currentPot = msg.currentPot;
      this.currentHighestBet = msg.currentHighestBet;
      this.activeTurnIndex = msg.activeTurnIndex;
      this.dealerSeatIndex = msg.dealerSeatIndex;
      this.currentPhase = msg.currentPhase;
      this.players = msg.players;
      this.renderGameState();
    } else if (msg.type === 'CHAT_MESSAGE') {
      window.PokerUI.addChatMessage(msg.sender, msg.text);
    }
  }
}

// Inicialização imediata à prova de falhas de carregamento
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => {
    window.App = new RoyalVaultApp();
  });
} else {
  window.App = new RoyalVaultApp();
}
