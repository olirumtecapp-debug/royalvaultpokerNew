/**
 * Royal Vault Poker - Motor de Jogo e Avaliador de Mãos (100% PT-BR)
 * Texas Hold'em No-Limit com avaliador de melhores 5 cartas entre 7,
 * comparação de kickers, potes principais, potes paralelos e regras oficiais.
 */

const NAIPES = ['♠', '♥', '♦', '♣'];
const NOMES_NAIPES = { '♠': 'Espadas', '♥': 'Copas', '♦': 'Ouros', '♣': 'Paus' };
const VALORES = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14];
const NOMES_VALORES = {
  2: '2', 3: '3', 4: '4', 5: '5', 6: '6', 7: '7', 8: '8', 9: '9', 10: '10',
  11: 'J', 12: 'Q', 13: 'K', 14: 'A'
};
const NOMES_VALORES_EXTENSO = {
  2: 'Duques', 3: 'Três', 4: 'Quatros', 5: 'Cincos', 6: 'Seis', 7: 'Setes', 8: 'Oitos', 9: 'Noves',
  10: 'Dez', 11: 'Valetes', 12: 'Damas', 13: 'Reis', 14: 'Áses'
};
const NOMES_VALORES_SINGULAR = {
  2: 'Duque', 3: 'Três', 4: 'Quatro', 5: 'Cinco', 6: 'Seis', 7: 'Sete', 8: 'Oito', 9: 'Nove',
  10: 'Dez', 11: 'Valete', 12: 'Dama', 13: 'Rei', 14: 'Ás'
};

const TIPOS_MAO = {
  CARTA_ALTA: 1,
  UM_PAR: 2,
  DOIS_PARES: 3,
  TRINCA: 4,
  SEQUENCIA: 5,
  FLUSH: 6,
  FULL_HOUSE: 7,
  QUADRA: 8,
  STRAIGHT_FLUSH: 9,
  ROYAL_FLUSH: 10
};

const NOMES_TIPOS_MAO = {
  10: 'Royal Flush',
  9: 'Straight Flush',
  8: 'Quadra',
  7: 'Full House',
  6: 'Flush (Cor)',
  5: 'Sequência',
  4: 'Trinca',
  3: 'Dois Pares',
  2: 'Um Par',
  1: 'Carta Alta'
};

class Card {
  constructor(rank, suit) {
    this.rank = rank; // 2..14
    this.suit = suit; // '♠', '♥', '♦', '♣'
    this.suitName = NOMES_NAIPES[suit];
    this.rankName = NOMES_VALORES[rank];
    this.id = `${this.rankName}${suit}`;
    this.color = (suit === '♥' || suit === '♦') ? 'red' : 'black';
  }

  toString() {
    return `${this.rankName}${this.suit}`;
  }
}

class Deck {
  constructor() {
    this.cards = [];
    this.reset();
  }

  reset() {
    this.cards = [];
    for (const suit of NAIPES) {
      for (const rank of VALORES) {
        this.cards.push(new Card(rank, suit));
      }
    }
    this.shuffle();
  }

  shuffle() {
    // Fisher-Yates com random criptográfico do navegador
    for (let i = this.cards.length - 1; i > 0; i--) {
      let j;
      if (typeof window !== 'undefined' && window.crypto && window.crypto.getRandomValues) {
        const arr = new Uint32Array(1);
        window.crypto.getRandomValues(arr);
        j = arr[0] % (i + 1);
      } else {
        j = Math.floor(Math.random() * (i + 1));
      }
      [this.cards[i], this.cards[j]] = [this.cards[j], this.cards[i]];
    }
  }

  deal(count = 1) {
    if (this.cards.length < count) {
      this.reset();
    }
    return count === 1 ? this.cards.pop() : this.cards.splice(-count, count);
  }
}

class HandEvaluator {
  /**
   * Avalia a melhor combinação de 5 cartas a partir de até 7 cartas
   * Retorna: { type: number, typeName: string, score: number[], name: string, bestFive: Card[] }
   */
  static evaluate(cards) {
    if (!cards || cards.length < 5) {
      return { type: 0, typeName: 'Incompleta', score: [0], name: 'Aguardando cartas...', bestFive: [] };
    }

    const combos = this.getCombinations(cards, 5);
    let bestHand = null;

    for (const combo of combos) {
      const evalCombo = this.evaluate5CardCombo(combo);
      if (!bestHand || this.compareHands(evalCombo, bestHand) > 0) {
        bestHand = evalCombo;
      }
    }

    return bestHand;
  }

  /**
   * Detecta tentativas de Flush (4 cartas) ou Sequência (4 cartas)
   */
  static detectDraws(cards) {
    if (!cards || cards.length < 4) return null;
    const suits = {};
    const ranks = [];
    cards.forEach(c => {
      suits[c.suit] = (suits[c.suit] || 0) + 1;
      if (!ranks.includes(c.rank)) ranks.push(c.rank);
    });

    // Flush Draw (4 cartas do mesmo naipe)
    for (const [suit, count] of Object.entries(suits)) {
      if (count === 4) {
        return `4 cartas p/ Flush de ${NOMES_NAIPES[suit] || suit}`;
      }
    }

    // Straight Draw (4 cartas conectadas)
    ranks.sort((a, b) => a - b);
    if (ranks.includes(14)) ranks.unshift(1); // Ace low for straight
    let consecutive = 1;
    let maxConsecutive = 1;
    for (let i = 0; i < ranks.length - 1; i++) {
      if (ranks[i + 1] - ranks[i] === 1) {
        consecutive++;
        if (consecutive > maxConsecutive) maxConsecutive = consecutive;
      } else if (ranks[i + 1] !== ranks[i]) {
        consecutive = 1;
      }
    }
    if (maxConsecutive === 4) {
      return '4 cartas p/ Sequência';
    }

    return null;
  }
}

  static getCombinations(arr, k) {
    if (k === 1) return arr.map(e => [e]);
    if (k === arr.length) return [arr];
    const combinations = [];
    const head = arr[0];
    const tailCombos = this.getCombinations(arr.slice(1), k - 1);
    for (const tail of tailCombos) {
      combinations.push([head, ...tail]);
    }
    const otherCombos = this.getCombinations(arr.slice(1), k);
    return combinations.concat(otherCombos);
  }

  static evaluate5CardCombo(cards) {
    const sorted = [...cards].sort((a, b) => b.rank - a.rank);
    const ranks = sorted.map(c => c.rank);
    const suits = sorted.map(c => c.suit);

    const isFlush = suits.every(s => s === suits[0]);

    let isStraight = false;
    let straightHigh = 0;

    if (
      ranks[0] - ranks[1] === 1 &&
      ranks[1] - ranks[2] === 1 &&
      ranks[2] - ranks[3] === 1 &&
      ranks[3] - ranks[4] === 1
    ) {
      isStraight = true;
      straightHigh = ranks[0];
    } else if (
      ranks[0] === 14 &&
      ranks[1] === 5 &&
      ranks[2] === 4 &&
      ranks[3] === 3 &&
      ranks[4] === 2
    ) {
      isStraight = true;
      straightHigh = 5; // Sequência Menor A-2-3-4-5 (Wheel)
    }

    const freq = {};
    for (const r of ranks) {
      freq[r] = (freq[r] || 0) + 1;
    }
    const freqPairs = Object.entries(freq).map(([r, count]) => ({ rank: Number(r), count }));
    freqPairs.sort((a, b) => b.count - a.count || b.rank - a.rank);

    // 1. Royal Flush e Straight Flush
    if (isFlush && isStraight) {
      if (straightHigh === 14) {
        return {
          type: TIPOS_MAO.ROYAL_FLUSH,
          typeName: NOMES_TIPOS_MAO[TIPOS_MAO.ROYAL_FLUSH],
          score: [TIPOS_MAO.ROYAL_FLUSH, 14],
          name: `Royal Flush de ${NOMES_NAIPES[suits[0]]}`,
          bestFive: sorted
        };
      }
      return {
        type: TIPOS_MAO.STRAIGHT_FLUSH,
        typeName: NOMES_TIPOS_MAO[TIPOS_MAO.STRAIGHT_FLUSH],
        score: [TIPOS_MAO.STRAIGHT_FLUSH, straightHigh],
        name: `Straight Flush com ${NOMES_VALORES_SINGULAR[straightHigh]} Alto (${NOMES_NAIPES[suits[0]]})`,
        bestFive: sorted
      };
    }

    // 2. Quadra
    if (freqPairs[0].count === 4) {
      return {
        type: TIPOS_MAO.QUADRA,
        typeName: NOMES_TIPOS_MAO[TIPOS_MAO.QUADRA],
        score: [TIPOS_MAO.QUADRA, freqPairs[0].rank, freqPairs[1].rank],
        name: `Quadra de ${NOMES_VALORES_EXTENSO[freqPairs[0].rank]}`,
        bestFive: sorted
      };
    }

    // 3. Full House
    if (freqPairs[0].count === 3 && freqPairs[1].count === 2) {
      return {
        type: TIPOS_MAO.FULL_HOUSE,
        typeName: NOMES_TIPOS_MAO[TIPOS_MAO.FULL_HOUSE],
        score: [TIPOS_MAO.FULL_HOUSE, freqPairs[0].rank, freqPairs[1].rank],
        name: `Full House de ${NOMES_VALORES_EXTENSO[freqPairs[0].rank]} com ${NOMES_VALORES_EXTENSO[freqPairs[1].rank]}`,
        bestFive: sorted
      };
    }

    // 4. Flush
    if (isFlush) {
      return {
        type: TIPOS_MAO.FLUSH,
        typeName: NOMES_TIPOS_MAO[TIPOS_MAO.FLUSH],
        score: [TIPOS_MAO.FLUSH, ...ranks],
        name: `Flush com ${NOMES_VALORES_SINGULAR[ranks[0]]} Alto de ${NOMES_NAIPES[suits[0]]}`,
        bestFive: sorted
      };
    }

    // 5. Sequência
    if (isStraight) {
      return {
        type: TIPOS_MAO.SEQUENCIA,
        typeName: NOMES_TIPOS_MAO[TIPOS_MAO.SEQUENCIA],
        score: [TIPOS_MAO.SEQUENCIA, straightHigh],
        name: `Sequência com ${NOMES_VALORES_SINGULAR[straightHigh]} Alto`,
        bestFive: sorted
      };
    }

    // 6. Trinca
    if (freqPairs[0].count === 3) {
      const kickers = freqPairs.slice(1).map(p => p.rank);
      return {
        type: TIPOS_MAO.TRINCA,
        typeName: NOMES_TIPOS_MAO[TIPOS_MAO.TRINCA],
        score: [TIPOS_MAO.TRINCA, freqPairs[0].rank, ...kickers],
        name: `Trinca de ${NOMES_VALORES_EXTENSO[freqPairs[0].rank]}`,
        bestFive: sorted
      };
    }

    // 7. Dois Pares
    if (freqPairs[0].count === 2 && freqPairs[1].count === 2) {
      const higherPair = Math.max(freqPairs[0].rank, freqPairs[1].rank);
      const lowerPair = Math.min(freqPairs[0].rank, freqPairs[1].rank);
      const kicker = freqPairs[2].rank;
      return {
        type: TIPOS_MAO.DOIS_PARES,
        typeName: NOMES_TIPOS_MAO[TIPOS_MAO.DOIS_PARES],
        score: [TIPOS_MAO.DOIS_PARES, higherPair, lowerPair, kicker],
        name: `Dois Pares de ${NOMES_VALORES_EXTENSO[higherPair]} e ${NOMES_VALORES_EXTENSO[lowerPair]}`,
        bestFive: sorted
      };
    }

    // 8. Um Par
    if (freqPairs[0].count === 2) {
      const pairRank = freqPairs[0].rank;
      const kickers = freqPairs.slice(1).map(p => p.rank);
      return {
        type: TIPOS_MAO.UM_PAR,
        typeName: NOMES_TIPOS_MAO[TIPOS_MAO.UM_PAR],
        score: [TIPOS_MAO.UM_PAR, pairRank, ...kickers],
        name: `Par de ${NOMES_VALORES_EXTENSO[pairRank]}`,
        bestFive: sorted
      };
    }

    // 9. Carta Alta
    return {
      type: TIPOS_MAO.CARTA_ALTA,
      typeName: NOMES_TIPOS_MAO[TIPOS_MAO.CARTA_ALTA],
      score: [TIPOS_MAO.CARTA_ALTA, ...ranks],
      name: `Carta Alta, ${NOMES_VALORES_SINGULAR[ranks[0]]}`,
      bestFive: sorted
    };
  }

  static compareHands(handA, handB) {
    const len = Math.max(handA.score.length, handB.score.length);
    for (let i = 0; i < len; i++) {
      const valA = handA.score[i] || 0;
      const valB = handB.score[i] || 0;
      if (valA !== valB) {
        return valA - valB;
      }
    }
    return 0;
  }
}

class SidePotCalculator {
  static calculatePots(players) {
    const activeContenders = players.filter(p => p.totalBet > 0);
    if (activeContenders.length === 0) return [];

    const betLevels = [...new Set(activeContenders.map(p => p.totalBet))].sort((a, b) => a - b);
    const pots = [];
    let previousLevel = 0;

    for (const level of betLevels) {
      const contributionPerPlayer = level - previousLevel;
      if (contributionPerPlayer <= 0) continue;

      let potAmount = 0;
      const eligiblePlayers = [];

      for (const p of activeContenders) {
        if (p.totalBet >= level) {
          potAmount += contributionPerPlayer;
          if (!p.folded) {
            eligiblePlayers.push(p.id);
          }
        } else if (p.totalBet > previousLevel) {
          potAmount += (p.totalBet - previousLevel);
        }
      }

      if (potAmount > 0) {
        pots.push({
          amount: potAmount,
          eligible: eligiblePlayers
        });
      }

      previousLevel = level;
    }

    const mergedPots = [];
    for (const pot of pots) {
      if (mergedPots.length > 0) {
        const last = mergedPots[mergedPots.length - 1];
        const lastEligibleKey = last.eligible.slice().sort().join(',');
        const currEligibleKey = pot.eligible.slice().sort().join(',');
        if (lastEligibleKey === currEligibleKey) {
          last.amount += pot.amount;
          continue;
        }
      }
      mergedPots.push(pot);
    }

    return mergedPots;
  }
}

window.PokerEngine = {
  Card,
  Deck,
  HandEvaluator,
  SidePotCalculator,
  HAND_TYPES: TIPOS_MAO,
  HAND_TYPE_NAMES: NOMES_TIPOS_MAO,
  TIPOS_MAO,
  NOMES_TIPOS_MAO,
  NAIPES,
  NOMES_NAIPES,
  VALORES,
  NOMES_VALORES,
  NOMES_VALORES_EXTENSO,
  NOMES_VALORES_SINGULAR
};
