/**
 * Royal Vault Poker - Controlador de Interface & Renderização 2.5D (100% PT-BR)
 * Gerencia a renderização dos assentos, cartas, fichas, banners e painel de ações.
 */

class PokerUI {
  constructor() {
    this.screenLobby = document.getElementById('screen-lobby');
    this.screenTable = document.getElementById('screen-table');
    this.environmentBackdrop = document.getElementById('table-environment-backdrop');
    this.feltSurface = document.getElementById('table-felt-surface');

    // Elementos da Mesa
    this.tableSeatsContainer = document.getElementById('seats-container');
    this.potAmountEl = document.getElementById('pot-amount');
    this.sidePotsContainer = document.getElementById('side-pots-container');
    this.centerChipsCluster = document.getElementById('center-chips-cluster');
    this.communityCardsRack = document.getElementById('community-cards-rack');
    this.dealerButton = document.getElementById('dealer-button');

    this.handStrengthBanner = document.getElementById('hand-strength-banner');
    this.handStrengthText = document.getElementById('hand-strength-text');
    this.victoryBanner = document.getElementById('victory-banner');
    this.victoryText = document.getElementById('victory-text');
    this.victorySub = document.getElementById('victory-sub');
    
    // Controles de Aposta & Status
    this.actionControlBar = document.getElementById('action-control-bar');
    this.actionTurnStatus = document.getElementById('action-turn-status');
    this.betSliderPanel = document.getElementById('bet-slider-panel');
    this.betSlider = document.getElementById('bet-slider');
    this.betDisplay = document.getElementById('bet-display');
    this.btnFold = document.getElementById('btn-fold');
    this.btnCheck = document.getElementById('btn-check');
    this.btnCall = document.getElementById('btn-call');
    this.btnRaise = document.getElementById('btn-raise');
    this.btnAllIn = document.getElementById('btn-allin');
    this.callAmountSpan = document.getElementById('call-amount-span');
    this.raiseAmountSpan = document.getElementById('raise-amount-span');

    // Chat
    this.chatDrawer = document.getElementById('chat-drawer');
    this.chatMessages = document.getElementById('chat-messages');

    // Perfil do Jogador no Lobby
    this.lobbyPlayerName = document.getElementById('lobby-player-name');
    this.lobbyPlayerChips = document.getElementById('lobby-player-chips');
    this.lobbyPlayerAvatar = document.getElementById('lobby-player-avatar');

    this.timerInterval = null;
    this.onActionCallback = null;

    this.initActionListeners();
  }

  initActionListeners() {
    // 1. Botão Desistir (Fold)
    if (this.btnFold) {
      this.btnFold.onclick = (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (this.onActionCallback) this.onActionCallback('fold');
      };
    }

    // 2. Botão Mesa (Check)
    if (this.btnCheck) {
      this.btnCheck.onclick = (e) => {
        e.preventDefault();
        e.stopPropagation();
        try { window.SoundSys.playTableKnock(); } catch(err) {}
        if (this.onActionCallback) this.onActionCallback('check');
      };
    }

    // 3. Botão Pagar (Call)
    if (this.btnCall) {
      this.btnCall.onclick = (e) => {
        e.preventDefault();
        e.stopPropagation();
        try { window.SoundSys.playChipBet(); } catch(err) {}
        if (this.onActionCallback) this.onActionCallback('call');
      };
    }

    // 4. Botão Aumentar (Raise)
    if (this.btnRaise) {
      this.btnRaise.onclick = (e) => {
        e.preventDefault();
        e.stopPropagation();
        const amt = Number(this.betSlider.value);
        try { window.SoundSys.playChipBet(); } catch(err) {}
        if (this.onActionCallback) this.onActionCallback('raise', amt);
      };
    }

    // 5. Botão Tudo ou Nada (All-In)
    if (this.btnAllIn) {
      this.btnAllIn.onclick = (e) => {
        e.preventDefault();
        e.stopPropagation();
        try {
          window.SoundSys.playAllInAlarm();
          window.SoundSys.playChipBet();
        } catch(err) {}
        if (this.onActionCallback) this.onActionCallback('allin');
      };
    }

    // 6. Slider de Aposta
    if (this.betSlider) {
      this.betSlider.oninput = (e) => {
        const val = Number(e.target.value);
        if (this.betDisplay) this.betDisplay.textContent = `R$ ${val.toLocaleString('pt-BR')}`;
        if (this.raiseAmountSpan) this.raiseAmountSpan.textContent = `R$ ${val.toLocaleString('pt-BR')}`;
      };
    }

    // 7. Botões Rápidos de Aposta Pré-definida (Presets)
    document.querySelectorAll('.preset-pill').forEach(btn => {
      btn.onclick = (e) => {
        e.preventDefault();
        e.stopPropagation();
        const type = btn.dataset.preset;
        if (window.App && typeof window.App.applyPresetBet === 'function') {
          window.App.applyPresetBet(type);
        }
        try { window.SoundSys.playChipClick(); } catch(err) {}
      };
    });
  }

  showScreen(screenName) {
    if (screenName === 'lobby') {
      this.screenTable.classList.remove('active');
      setTimeout(() => {
        this.screenTable.style.display = 'none';
        this.screenLobby.style.display = 'flex';
        setTimeout(() => this.screenLobby.classList.add('active'), 20);
      }, 200);
    } else if (screenName === 'table') {
      this.screenLobby.classList.remove('active');
      setTimeout(() => {
        this.screenLobby.style.display = 'none';
        this.screenTable.style.display = 'flex';
        setTimeout(() => this.screenTable.classList.add('active'), 20);
      }, 200);
    }
  }

  setEnvironment(envName) {
    const envMap = {
      vegas: 'assets/vegas_bg.jpg',
      penthouse: 'assets/penthouse_bg.jpg',
      underground: 'assets/underground_bg.jpg',
      terrace: 'assets/terrace_bg.jpg'
    };
    const path = envMap[envName] || envMap.vegas;
    if (this.environmentBackdrop) {
      this.environmentBackdrop.style.backgroundImage = `url('${path}')`;
    }
  }

  setFeltTheme(theme) {
    if (!this.feltSurface) return;
    this.feltSurface.className = `table-felt-surface felt-${theme}`;
  }

  updateLobbyProfile(player, stats) {
    if (this.lobbyPlayerName) this.lobbyPlayerName.textContent = player.name;
    if (this.lobbyPlayerChips) this.lobbyPlayerChips.textContent = `R$ ${player.chips.toLocaleString('pt-BR')}`;
    if (this.lobbyPlayerAvatar) this.lobbyPlayerAvatar.textContent = player.avatar || '👑';
  }

  updateStatsModal(stats) {
    const hp = document.getElementById('stat-hands-played');
    const hw = document.getElementById('stat-hands-won');
    const wr = document.getElementById('stat-winrate');
    const bp = document.getElementById('stat-biggest-pot');
    const te = document.getElementById('stat-total-earnings');
    const bh = document.getElementById('stat-best-hand');

    if (hp) hp.textContent = stats.handsPlayed || 0;
    if (hw) hw.textContent = stats.handsWon || 0;
    const winRate = stats.handsPlayed > 0 ? ((stats.handsWon / stats.handsPlayed) * 100).toFixed(1) : '0.0';
    if (wr) wr.textContent = `${winRate}%`;
    if (bp) bp.textContent = `R$ ${(stats.biggestPotWon || 0).toLocaleString('pt-BR')}`;
    if (te) te.textContent = `R$ ${(stats.totalEarnings || 0).toLocaleString('pt-BR')}`;
    if (bh) bh.textContent = stats.bestHandName || 'Nenhuma ainda';
  }

  renderSeats(players, activeSeatIndex, dealerSeatIndex) {
    this.tableSeatsContainer.innerHTML = '';

    const traduzirAcao = (acao) => {
      const mapa = {
        'Fold': 'Desistiu',
        'Check': 'Mesa',
        'Call': 'Pagou',
        'Bet': 'Apostou',
        'Raise': 'Aumentou',
        'All-in': 'Tudo ou Nada',
        'SB': 'Pequeno Blind',
        'BB': 'Grande Blind'
      };
      return mapa[acao] || acao;
    };

    players.forEach((player, idx) => {
      const seatEl = document.createElement('div');
      seatEl.className = `player-seat seat-pos-${idx}`;
      seatEl.id = `player-seat-${idx}`;

      if (idx === activeSeatIndex) {
        seatEl.classList.add('active-turn');
      }
      if (player.folded) {
        seatEl.classList.add('folded');
      }

      // Renderiza as cartas dos jogadores
      let cardsHtml = '';
      if (player.holeCards && player.holeCards.length > 0) {
        cardsHtml = '<div class="player-cards-container">';
        player.holeCards.forEach(card => {
          const isFacedown = (card === null || card === undefined);
          cardsHtml += this.createCardElement(card, isFacedown).outerHTML;
        });
        cardsHtml += '</div>';
      }

      const actionText = traduzirAcao(player.lastAction);
      const actionBadge = actionText ? `<span class="player-action-badge action-${(player.lastAction || '').toLowerCase()}">${actionText}</span>` : '';
      
      let betChipsHtml = '';
      if (player.currentBet > 0) {
        betChipsHtml = `<div class="player-bet-chips"><span>🪙</span><span>R$ ${player.currentBet.toLocaleString('pt-BR')}</span></div>`;
      }

      // Estrutura do Jogador
      const playerBoxHtml = `
        <div class="player-box">
          <div class="player-header">
            <div class="player-avatar">${player.avatar || '👤'}</div>
            <div class="player-info-text">
              <span class="player-name">${player.name}</span>
              <span class="player-chips-display">R$ ${player.chips.toLocaleString('pt-BR')}</span>
            </div>
          </div>
          ${actionBadge}
          ${idx !== 0 ? cardsHtml : ''}
          ${betChipsHtml}
        </div>
      `;

      if (idx === 0) {
        // Hero: Cartas ficam em CIMA, Box do jogador fica embaixo
        seatEl.innerHTML = `
          <svg class="turn-timer-svg" viewBox="0 0 144 100">
            <rect class="timer-track" x="2" y="2" width="140" height="96" rx="12" />
            <rect class="timer-progress" id="timer-progress-${idx}" x="2" y="2" width="140" height="96" rx="12" />
          </svg>
          ${cardsHtml}
          ${playerBoxHtml}
        `;
      } else {
        seatEl.innerHTML = `
          <svg class="turn-timer-svg" viewBox="0 0 144 100">
            <rect class="timer-track" x="2" y="2" width="140" height="96" rx="12" />
            <rect class="timer-progress" id="timer-progress-${idx}" x="2" y="2" width="140" height="96" rx="12" />
          </svg>
          ${playerBoxHtml}
        `;
      }

      this.tableSeatsContainer.appendChild(seatEl);
    });

    this.updateDealerButton(dealerSeatIndex);
  }

  updateDealerButton(seatIndex) {
    if (!this.dealerButton) return;
    const positions = [
      { top: '78%', left: '42%' }, // Seat 0 (Hero)
      { top: '64%', left: '20%' }, // Seat 1
      { top: '28%', left: '20%' }, // Seat 2
      { top: '20%', left: '42%' }, // Seat 3
      { top: '28%', left: '80%' }, // Seat 4
      { top: '64%', left: '80%' }  // Seat 5
    ];
    const pos = positions[seatIndex] || positions[0];
    this.dealerButton.style.top = pos.top;
    this.dealerButton.style.left = pos.left;
  }

  createCardElement(card, isFlipped = false) {
    const cardEl = document.createElement('div');
    
    if (card && !isFlipped) {
      cardEl.className = 'poker-card';
      cardEl.dataset.id = card.id;
      const isRed = card.color === 'red';
      const colorClass = isRed ? 'red' : 'black';

      cardEl.innerHTML = `
        <div class="card-face ${colorClass}">
          <div class="card-corner top-left">
            <span class="card-rank">${card.rankName}</span>
            <span class="card-suit-mini">${card.suit}</span>
          </div>
          <div class="card-center-suit">${card.suit}</div>
          <div class="card-corner bottom-right">
            <span class="card-rank">${card.rankName}</span>
            <span class="card-suit-mini">${card.suit}</span>
          </div>
        </div>
      `;
    } else {
      cardEl.className = 'poker-card flipped';
      cardEl.innerHTML = `
        <div class="card-back">
          <span class="card-back-crown">👑</span>
        </div>
      `;
    }

    return cardEl;
  }

  renderCommunityCards(cards) {
    this.communityCardsRack.innerHTML = '';
    
    for (let i = 0; i < 5; i++) {
      if (cards && cards[i]) {
        const cardEl = this.createCardElement(cards[i], false);
        this.communityCardsRack.appendChild(cardEl);
      } else {
        const slot = document.createElement('div');
        slot.className = 'card-slot-placeholder';
        this.communityCardsRack.appendChild(slot);
      }
    }
  }

  updatePot(mainPot, sidePots = [], playerBets = []) {
    if (this.potAmountEl) {
      this.potAmountEl.textContent = `R$ ${mainPot.toLocaleString('pt-BR')}`;
    }

    if (this.sidePotsContainer) {
      if (sidePots && sidePots.length > 1) {
        let sideHtml = '';
        sidePots.forEach((sp, i) => {
          sideHtml += `<span class="side-pot-badge">Pote ${i + 1}: R$ ${sp.amount.toLocaleString('pt-BR')}</span>`;
        });
        this.sidePotsContainer.innerHTML = sideHtml;
      } else {
        this.sidePotsContainer.innerHTML = '';
      }
    }

    // Renderiza pilhas de fichas no centro (usando innerHTML para string)
    if (this.centerChipsCluster) {
      if (mainPot > 0 && window.TextureGen && typeof window.TextureGen.renderChipStack === 'function') {
        this.centerChipsCluster.innerHTML = window.TextureGen.renderChipStack(mainPot);
      } else {
        this.centerChipsCluster.innerHTML = '';
      }
    }
  }

  startTurnTimer(seatIndex, durationSeconds = 15, onTimeout = null) {
    this.stopTurnTimer();
    const progressEl = document.getElementById(`timer-progress-${seatIndex}`);
    if (!progressEl) return;

    let timeLeft = durationSeconds;
    const totalDash = 400;

    progressEl.style.strokeDashoffset = '0';
    progressEl.style.stroke = '#e6ca65';

    this.timerInterval = setInterval(() => {
      timeLeft -= 0.1;
      const progress = (durationSeconds - timeLeft) / durationSeconds;
      progressEl.style.strokeDashoffset = `${progress * totalDash}`;

      if (timeLeft <= 4 && timeLeft > 0) {
        progressEl.style.stroke = '#ef4444';
        if (Math.floor(timeLeft * 10) % 10 === 0) {
          try { window.SoundSys.playTimerTick(); } catch(e) {}
        }
      }

      if (timeLeft <= 0) {
        this.stopTurnTimer();
        if (onTimeout) onTimeout();
      }
    }, 100);
  }

  stopTurnTimer() {
    if (this.timerInterval) {
      clearInterval(this.timerInterval);
      this.timerInterval = null;
    }
  }

  updateHandStrength(text, drawText = null) {
    if (!this.handStrengthBanner) return;
    if (!text) {
      this.handStrengthBanner.style.display = 'none';
      return;
    }
    this.handStrengthBanner.style.display = 'flex';
    if (this.handStrengthText) {
      this.handStrengthText.textContent = text;
    }
    
    // Draw badge if present
    let drawEl = this.handStrengthBanner.querySelector('.hand-strength-draw');
    if (drawText) {
      if (!drawEl) {
        drawEl = document.createElement('span');
        drawEl.className = 'hand-strength-draw';
        this.handStrengthBanner.appendChild(drawEl);
      }
      drawEl.textContent = drawText;
      drawEl.style.display = 'inline-block';
    } else if (drawEl) {
      drawEl.style.display = 'none';
    }
  }

  highlightWinningCards(winningCards) {
    if (!winningCards || winningCards.length === 0) return;
    const cardIds = winningCards.map(c => typeof c === 'object' ? c.id : c);
    
    // Highlight matching cards on table and player hands
    document.querySelectorAll('.poker-card').forEach(cardEl => {
      const cid = cardEl.dataset.id;
      if (cid && cardIds.includes(cid)) {
        cardEl.classList.add('winning-card-glow');
      }
    });
  }

  clearWinningGlow() {
    document.querySelectorAll('.winning-card-glow').forEach(c => {
      c.classList.remove('winning-card-glow');
    });
  }

  animateChipsToWinner(winnerSeatIndex) {
    const winnerSeat = document.getElementById(`player-seat-${winnerSeatIndex}`);
    const potCenter = document.querySelector('.felt-center-pot');
    if (!winnerSeat || !potCenter) return;

    const potRect = potCenter.getBoundingClientRect();
    const seatRect = winnerSeat.getBoundingClientRect();

    for (let i = 0; i < 6; i++) {
      const chip = document.createElement('div');
      chip.className = 'flying-chip';
      chip.style.left = `${potRect.left + potRect.width / 2 - 14 + (Math.random() * 20 - 10)}px`;
      chip.style.top = `${potRect.top + potRect.height / 2 - 14 + (Math.random() * 20 - 10)}px`;
      document.body.appendChild(chip);

      setTimeout(() => {
        chip.style.left = `${seatRect.left + seatRect.width / 2 - 14}px`;
        chip.style.top = `${seatRect.top + seatRect.height / 2 - 14}px`;
        chip.style.opacity = '0.2';
        chip.style.transform = 'scale(0.6)';
      }, 50 + i * 80);

      setTimeout(() => {
        chip.remove();
      }, 1000 + i * 80);
    }
  }

  showVictoryBanner(title, subtitle) {
    if (!this.victoryBanner) return;
    this.victoryText.textContent = title;
    this.victorySub.textContent = subtitle;
    this.victoryBanner.classList.add('show');

    setTimeout(() => {
      this.victoryBanner.classList.remove('show');
    }, 4500);
  }

  setTurnStatus(text, isHero = false) {
    if (!this.actionTurnStatus) return;
    this.actionTurnStatus.textContent = text;
    if (isHero) {
      this.actionTurnStatus.className = 'action-turn-status status-hero-turn';
    } else {
      this.actionTurnStatus.className = 'action-turn-status';
    }
  }

  enableBettingControls(heroPlayer, highestBet, pot, minRaise, onAction) {
    this.onActionCallback = onAction;
    this.actionControlBar.classList.add('hero-turn-active');

    const callAmount = highestBet - heroPlayer.currentBet;
    const canCheck = callAmount === 0;
    const isCallAllIn = callAmount > 0 && heroPlayer.chips <= callAmount;

    if (canCheck) {
      this.setTurnStatus('⚡ SUA VEZ DE JOGAR! Escolha: Mesa, Aumentar ou Desistir', true);
    } else {
      const actualCall = Math.min(heroPlayer.chips, callAmount);
      this.setTurnStatus(`⚡ SUA VEZ DE JOGAR! Pagar R$ ${actualCall.toLocaleString('pt-BR')} ou Aumentar`, true);
    }

    // Desistir
    this.btnFold.disabled = false;

    // Mesa / Pagar
    if (canCheck) {
      this.btnCheck.style.display = 'flex';
      this.btnCheck.disabled = false;
      this.btnCall.style.display = 'none';
      this.btnCall.disabled = true;
    } else {
      this.btnCheck.style.display = 'none';
      this.btnCheck.disabled = true;
      this.btnCall.style.display = 'flex';
      this.btnCall.disabled = false;
      const actualCall = Math.min(heroPlayer.chips, callAmount);
      this.callAmountSpan.textContent = `R$ ${actualCall.toLocaleString('pt-BR')}${isCallAllIn ? ' (Tudo)' : ''}`;
    }

    // Aumentar (Raise / Bet)
    const minBetAmount = Math.max(minRaise, highestBet + minRaise);
    const maxBetAmount = heroPlayer.chips + heroPlayer.currentBet;

    if (maxBetAmount >= minBetAmount) {
      this.betSlider.disabled = false;
      this.betSlider.min = minBetAmount;
      this.betSlider.max = maxBetAmount;
      this.betSlider.step = Math.max(25, Math.floor(minRaise / 2));
      this.betSlider.value = minBetAmount;
      this.betDisplay.textContent = `R$ ${Number(minBetAmount).toLocaleString('pt-BR')}`;
      this.raiseAmountSpan.textContent = `R$ ${Number(minBetAmount).toLocaleString('pt-BR')}`;
      this.btnRaise.disabled = false;
    } else {
      this.betSlider.disabled = true;
      this.btnRaise.disabled = true;
    }

    // Tudo ou Nada (All-In)
    this.btnAllIn.disabled = false;
  }

  disableBettingControls(statusText = 'Aguardando outros jogadores...') {
    this.onActionCallback = null;
    this.actionControlBar.classList.remove('hero-turn-active');
    this.setTurnStatus(statusText, false);

    this.btnFold.disabled = true;
    this.btnCheck.disabled = true;
    this.btnCall.disabled = true;
    this.btnRaise.disabled = true;
    this.btnAllIn.disabled = true;
    this.betSlider.disabled = true;
  }

  addChatMessage(sender, text, isSystem = false) {
    const msgEl = document.createElement('div');
    msgEl.className = `chat-msg ${isSystem ? 'system' : ''}`;
    if (isSystem) {
      msgEl.innerHTML = `📢 <span>${text}</span>`;
    } else {
      msgEl.innerHTML = `<span class="sender">${sender}:</span> ${text}`;
    }
    this.chatMessages.appendChild(msgEl);
    this.chatMessages.scrollTop = this.chatMessages.scrollHeight;
  }

  showAnnouncement(title, subtitle = '') {
    const toast = document.createElement('div');
    toast.className = 'table-announcement-toast';
    toast.innerHTML = `
      <div class="announcement-title">${title}</div>
      ${subtitle ? `<div class="announcement-sub">${subtitle}</div>` : ''}
    `;
    document.body.appendChild(toast);
    setTimeout(() => toast.classList.add('show'), 10);
    setTimeout(() => {
      toast.classList.remove('show');
      setTimeout(() => toast.remove(), 400);
    }, 1800);
  }
}

window.PokerUI = new PokerUI();
