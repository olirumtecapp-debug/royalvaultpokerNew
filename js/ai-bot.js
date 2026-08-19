/**
 * Royal Vault Poker - Inteligência dos Bots de Poker (100% PT-BR)
 * Personalidades com estratégias de jogo realistas:
 * - "Víbora": Tight-Aggressive (Agressivo e Seletivo)
 * - "Barnaby": Loose-Passive (Passivo / Paga-Tudo)
 * - "Midas": Maníaco (Super-Agressivo / Blefador)
 * - "Sofia": Tubarão GTO (Estrategista Equilibrada)
 * - "Duque": Conservador Equilibrado
 */

class PokerBot {
  constructor(id, name, personality, avatar, initialChips = 10000, difficulty = 'pro') {
    this.id = id;
    this.name = name;
    this.personality = personality; // 'tag', 'calling_station', 'maniac', 'gto'
    this.avatar = avatar;
    this.chips = initialChips;
    this.difficulty = difficulty; // 'beginner', 'pro', 'shark'
    this.holeCards = [];
    this.currentBet = 0;
    this.totalBet = 0;
    this.folded = false;
    this.isAllIn = false;
    this.isBot = true;
    this.lastAction = '';
  }

  resetHand() {
    this.holeCards = [];
    this.currentBet = 0;
    this.totalBet = 0;
    this.folded = false;
    this.isAllIn = false;
    this.lastAction = '';
  }

  /**
   * Avalia a força da mão inicial pré-flop (Tier 1 a 5)
   */
  evaluatePreflopTier() {
    if (this.holeCards.length < 2) return 5;
    const c1 = this.holeCards[0];
    const c2 = this.holeCards[1];
    const highRank = Math.max(c1.rank, c2.rank);
    const lowRank = Math.min(c1.rank, c2.rank);
    const isPair = c1.rank === c2.rank;
    const isSuited = c1.suit === c2.suit;
    const gap = highRank - lowRank;

    // Monstro (AA, KK, QQ, AKs)
    if (isPair && highRank >= 12) return 1;
    if (highRank === 14 && lowRank === 13 && isSuited) return 1;

    // Muito Forte (JJ, TT, AKo, AQs, AJs, KQs)
    if (isPair && highRank >= 10) return 2;
    if (highRank === 14 && (lowRank >= 11 || (lowRank >= 10 && isSuited))) return 2;
    if (highRank === 13 && lowRank === 12 && isSuited) return 2;

    // Jogável / Especulativa (99-66, ATs, KJs, QJs, JTs, 98s, 87s, 76s, AQo)
    if (isPair && highRank >= 6) return 3;
    if (highRank >= 12 && lowRank >= 10) return 3;
    if (isSuited && gap === 1 && highRank >= 7) return 3;
    if (highRank === 14 && lowRank >= 9) return 3;

    // Marginal (55-22, Ases do mesmo naipe, K do mesmo naipe)
    if (isPair) return 4;
    if (isSuited && (highRank === 14 || highRank === 13 || gap <= 2)) return 4;
    if (highRank >= 11 && lowRank >= 8) return 4;

    // Lixo
    return 5;
  }

  /**
   * Tomada de decisão do bot durante sua vez
   */
  decideAction(tableState) {
    const {
      communityCards,
      currentHighestBet,
      currentPot,
      bigBlind,
      minRaise,
      round
    } = tableState;

    const callAmount = currentHighestBet - this.currentBet;
    const canCheck = callAmount === 0;
    const potOdds = callAmount > 0 ? callAmount / (currentPot + callAmount) : 0;

    // Tempo de pensamento rápido e ágil (300ms a 550ms)
    const thinkTimeMs = Math.floor(Math.random() * 250) + 300;

    if (round === 'preflop') {
      return {
        ...this.decidePreflop(callAmount, canCheck, currentPot, bigBlind, minRaise, currentHighestBet),
        thinkTimeMs
      };
    } else {
      return {
        ...this.decidePostflop(communityCards, callAmount, canCheck, currentPot, bigBlind, minRaise, round, potOdds, currentHighestBet),
        thinkTimeMs
      };
    }
  }

  decidePreflop(callAmount, canCheck, currentPot, bigBlind, minRaise, currentHighestBet) {
    const tier = this.evaluatePreflopTier();
    const isRaised = callAmount > bigBlind;
    const rand = Math.random();
    const minTargetRaise = Math.max(currentHighestBet + minRaise, bigBlind * 2);

    // 1. VÍBORA (Tight-Aggressive)
    if (this.personality === 'tag') {
      if (tier === 1) {
        const raiseSize = Math.max(minTargetRaise, Math.floor(currentPot * 0.75 + currentHighestBet));
        return { action: 'raise', amount: Math.min(this.chips + this.currentBet, raiseSize) };
      }
      if (tier === 2) {
        if (isRaised && callAmount > bigBlind * 4) return { action: 'call', amount: callAmount };
        const raiseSize = Math.max(minTargetRaise, currentHighestBet + bigBlind * 3);
        return { action: 'raise', amount: Math.min(this.chips + this.currentBet, raiseSize) };
      }
      if (tier === 3) {
        if (canCheck) return { action: 'check' };
        if (callAmount <= bigBlind * 3) return { action: 'call', amount: callAmount };
        return { action: 'fold' };
      }
      if (tier === 4) {
        if (canCheck) return { action: 'check' };
        if (callAmount <= bigBlind && rand < 0.4) return { action: 'call', amount: callAmount };
        return { action: 'fold' };
      }
      return canCheck ? { action: 'check' } : { action: 'fold' };
    }

    // 2. BARNABY (Passivo / Paga-Tudo)
    if (this.personality === 'calling_station') {
      if (canCheck) return { action: 'check' };
      if (tier <= 4 || (tier === 5 && callAmount <= bigBlind * 2 && rand < 0.65)) {
        if (callAmount >= this.chips && tier >= 4) return { action: 'fold' };
        return { action: 'call', amount: Math.min(this.chips, callAmount) };
      }
      return callAmount <= bigBlind * 2 ? { action: 'call', amount: callAmount } : { action: 'fold' };
    }

    // 3. MIDAS (Maníaco / Blefador)
    if (this.personality === 'maniac') {
      if (tier <= 2 || rand < 0.45) {
        const raiseSize = Math.max(minTargetRaise, currentHighestBet + bigBlind * (2 + Math.floor(rand * 3)));
        return { action: 'raise', amount: Math.min(this.chips + this.currentBet, raiseSize) };
      }
      if (canCheck) return rand < 0.5 ? { action: 'raise', amount: minTargetRaise } : { action: 'check' };
      if (callAmount <= bigBlind * 5 || rand < 0.6) {
        return { action: 'call', amount: Math.min(this.chips, callAmount) };
      }
      return { action: 'fold' };
    }

    // 4. SOFIA (Tubarão / GTO)
    if (tier === 1) {
      if (rand < 0.85) {
        const raiseSize = Math.max(minTargetRaise, Math.floor(currentPot * 0.85 + currentHighestBet));
        return { action: 'raise', amount: Math.min(this.chips + this.currentBet, raiseSize) };
      }
      return { action: 'call', amount: Math.min(this.chips, callAmount) };
    }
    if (tier === 2) {
      if (rand < 0.7) {
        const raiseSize = Math.max(minTargetRaise, currentHighestBet + bigBlind * 3);
        return { action: 'raise', amount: Math.min(this.chips + this.currentBet, raiseSize) };
      }
      return canCheck ? { action: 'check' } : { action: 'call', amount: callAmount };
    }
    if (tier === 3) {
      if (canCheck) return rand < 0.3 ? { action: 'raise', amount: minTargetRaise } : { action: 'check' };
      if (callAmount <= bigBlind * 3.5) return { action: 'call', amount: callAmount };
      return { action: 'fold' };
    }
    if (tier === 4) {
      if (canCheck) return { action: 'check' };
      if (callAmount <= bigBlind && rand < 0.5) return { action: 'call', amount: callAmount };
      return { action: 'fold' };
    }
    return canCheck ? { action: 'check' } : { action: 'fold' };
  }

  decidePostflop(communityCards, callAmount, canCheck, currentPot, bigBlind, minRaise, round, potOdds, currentHighestBet) {
    const allCards = [...this.holeCards, ...communityCards];
    const evaluated = window.PokerEngine.HandEvaluator.evaluate(allCards);
    const handType = evaluated.type;
    const rand = Math.random();
    const minTargetRaise = Math.max(currentHighestBet + minRaise, bigBlind);

    let isMonster = handType >= window.PokerEngine.TIPOS_MAO.FULL_HOUSE;
    let isStrong = handType >= window.PokerEngine.TIPOS_MAO.TRINCA;
    let isMedium = handType >= window.PokerEngine.TIPOS_MAO.DOIS_PARES || (handType === window.PokerEngine.TIPOS_MAO.UM_PAR && evaluated.score[1] >= 11);
    let isWeakPair = handType === window.PokerEngine.TIPOS_MAO.UM_PAR;
    let isDraw = this.checkForDraws(communityCards);

    // Ajuste de Dificuldade
    if (this.difficulty === 'beginner') {
      if (isMonster || isStrong) {
        return canCheck ? { action: 'check' } : { action: 'call', amount: callAmount };
      }
      if (canCheck) return { action: 'check' };
      return callAmount <= bigBlind * 2 ? { action: 'call', amount: callAmount } : { action: 'fold' };
    }

    if (this.personality === 'tag') {
      if (isMonster || isStrong) {
        const betAmount = Math.max(minTargetRaise, Math.floor(currentPot * (0.6 + rand * 0.3) + currentHighestBet));
        return canCheck ? { action: 'bet', amount: betAmount } : { action: 'raise', amount: betAmount };
      }
      if (isMedium) {
        if (canCheck) {
          return rand < 0.65 ? { action: 'bet', amount: Math.max(minTargetRaise, Math.floor(currentPot * 0.5)) } : { action: 'check' };
        }
        if (callAmount <= currentPot * 0.6) return { action: 'call', amount: callAmount };
        return { action: 'fold' };
      }
      if (isWeakPair || isDraw) {
        if (canCheck) return { action: 'check' };
        if (potOdds <= 0.28 && callAmount <= currentPot * 0.35) return { action: 'call', amount: callAmount };
        return { action: 'fold' };
      }
      if (canCheck) return rand < 0.15 ? { action: 'bet', amount: minTargetRaise } : { action: 'check' };
      return { action: 'fold' };
    }

    if (this.personality === 'calling_station') {
      if (isMonster || isStrong) {
        if (canCheck) return { action: 'bet', amount: minTargetRaise };
        return { action: 'call', amount: Math.min(this.chips, callAmount) };
      }
      if (isMedium || isWeakPair || isDraw) {
        if (canCheck) return { action: 'check' };
        if (callAmount <= currentPot * 0.75) return { action: 'call', amount: Math.min(this.chips, callAmount) };
        return { action: 'fold' };
      }
      return canCheck ? { action: 'check' } : (callAmount <= bigBlind ? { action: 'call', amount: callAmount } : { action: 'fold' });
    }

    if (this.personality === 'maniac') {
      if (isMonster || isStrong || rand < 0.4) {
        const betAmount = Math.max(minTargetRaise, Math.floor(currentPot * (0.75 + rand * 0.5) + currentHighestBet));
        return canCheck ? { action: 'bet', amount: betAmount } : { action: 'raise', amount: betAmount };
      }
      if (canCheck) return rand < 0.6 ? { action: 'bet', amount: minTargetRaise } : { action: 'check' };
      if (callAmount <= currentPot * 0.7 || rand < 0.45) return { action: 'call', amount: Math.min(this.chips, callAmount) };
      return { action: 'fold' };
    }

    // GTO (Sofia / Duque)
    if (isMonster) {
      if (canCheck) return rand < 0.8 ? { action: 'bet', amount: Math.max(minTargetRaise, Math.floor(currentPot * 0.75)) } : { action: 'check' };
      return { action: 'raise', amount: Math.max(minTargetRaise, currentHighestBet + Math.floor(currentPot * 0.8)) };
    }
    if (isStrong) {
      if (canCheck) return rand < 0.7 ? { action: 'bet', amount: Math.max(minTargetRaise, Math.floor(currentPot * 0.6)) } : { action: 'check' };
      return { action: 'raise', amount: Math.max(minTargetRaise, currentHighestBet + Math.floor(currentPot * 0.6)) };
    }
    if (isMedium) {
      if (canCheck) return rand < 0.5 ? { action: 'bet', amount: minTargetRaise } : { action: 'check' };
      if (callAmount <= currentPot * 0.5) return { action: 'call', amount: callAmount };
      return { action: 'fold' };
    }
    if (isDraw) {
      if (canCheck) return rand < 0.35 ? { action: 'bet', amount: minTargetRaise } : { action: 'check' };
      if (potOdds <= 0.3) return { action: 'call', amount: callAmount };
      return { action: 'fold' };
    }
    if (canCheck) return rand < 0.2 ? { action: 'bet', amount: minTargetRaise } : { action: 'check' };
    return { action: 'fold' };
  }

  checkForDraws(communityCards) {
    if (communityCards.length < 3) return false;
    const allCards = [...this.holeCards, ...communityCards];
    const suits = {};
    allCards.forEach(c => suits[c.suit] = (suits[c.suit] || 0) + 1);
    for (let s in suits) {
      if (suits[s] === 4) return true; // Flush Draw
    }
    return false;
  }
}

window.PokerBot = PokerBot;
