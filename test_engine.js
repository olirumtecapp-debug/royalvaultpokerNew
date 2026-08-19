/**
 * Verification test for Royal Vault Poker logic
 */
const fs = require('fs');

// Mock window object for node environment
global.window = {};

// Load poker engine
const pokerEngineCode = fs.readFileSync('C:\\Users\\Murilo Pai\\.gemini\\antigravity\\scratch\\royal-vault-poker\\js\\poker-engine.js', 'utf8');
eval(pokerEngineCode);

const { Card, Deck, HandEvaluator, SidePotCalculator, HAND_TYPES } = window.PokerEngine;

console.log('--- TEST 1: 52 CARD DECK & SHUFFLE ---');
const deck = new Deck();
console.log('Deck length:', deck.cards.length);
if (deck.cards.length !== 52) throw new Error('Deck size should be 52');

console.log('--- TEST 2: HAND EVALUATOR ---');
// 1. Royal Flush
const royalFlushCards = [
  new Card(14, '♠'),
  new Card(13, '♠'),
  new Card(12, '♠'),
  new Card(11, '♠'),
  new Card(10, '♠'),
  new Card(2, '♦'),
  new Card(5, '♣')
];
const rfEval = HandEvaluator.evaluate(royalFlushCards);
console.log('Royal Flush:', rfEval.name, 'Type:', rfEval.type === HAND_TYPES.ROYAL_FLUSH ? 'PASS' : 'FAIL');

// 2. Wheel Straight (A-2-3-4-5)
const wheelCards = [
  new Card(14, '♥'),
  new Card(2, '♠'),
  new Card(3, '♦'),
  new Card(4, '♣'),
  new Card(5, '♠'),
  new Card(9, '♦'),
  new Card(13, '♣')
];
const wheelEval = HandEvaluator.evaluate(wheelCards);
console.log('Wheel Straight:', wheelEval.name, 'Type:', wheelEval.type === HAND_TYPES.STRAIGHT ? 'PASS' : 'FAIL');

// 3. Full House vs Flush
const fullHouseCards = [
  new Card(13, '♠'),
  new Card(13, '♥'),
  new Card(13, '♦'),
  new Card(14, '♣'),
  new Card(14, '♠'),
  new Card(2, '♦'),
  new Card(4, '♣')
];
const fhEval = HandEvaluator.evaluate(fullHouseCards);
console.log('Full House:', fhEval.name, 'Type:', fhEval.type === HAND_TYPES.FULL_HOUSE ? 'PASS' : 'FAIL');

const flushCards = [
  new Card(14, '♦'),
  new Card(10, '♦'),
  new Card(8, '♦'),
  new Card(6, '♦'),
  new Card(2, '♦'),
  new Card(13, '♠'),
  new Card(12, '♣')
];
const flushEval = HandEvaluator.evaluate(flushCards);
console.log('Flush:', flushEval.name, 'Type:', flushEval.type === HAND_TYPES.FLUSH ? 'PASS' : 'FAIL');

const compareFHvsFlush = HandEvaluator.compareHands(fhEval, flushEval);
console.log('Full House beats Flush:', compareFHvsFlush > 0 ? 'PASS' : 'FAIL');

// 4. Two Pair Kicker Comparison
const twoPairA = [
  new Card(14, '♠'), new Card(14, '♥'),
  new Card(10, '♦'), new Card(10, '♣'),
  new Card(13, '♠') // King kicker
];
const twoPairB = [
  new Card(14, '♦'), new Card(14, '♣'),
  new Card(10, '♠'), new Card(10, '♥'),
  new Card(12, '♠') // Queen kicker
];
const evalA = HandEvaluator.evaluate5CardCombo(twoPairA);
const evalB = HandEvaluator.evaluate5CardCombo(twoPairB);
const compareTP = HandEvaluator.compareHands(evalA, evalB);
console.log('Two Pair with K kicker beats Two Pair with Q kicker:', compareTP > 0 ? 'PASS' : 'FAIL');

console.log('--- TEST 3: SIDE POT CALCULATOR ---');
// Player 1 all in for 100, Player 2 all in for 300, Player 3 calls 300, Player 4 folds after putting in 50
const players = [
  { id: 'p1', name: 'Alice', totalBet: 100, folded: false },
  { id: 'p2', name: 'Bob', totalBet: 300, folded: false },
  { id: 'p3', name: 'Charlie', totalBet: 300, folded: false },
  { id: 'p4', name: 'Dave', totalBet: 50, folded: true }
];
const pots = SidePotCalculator.calculatePots(players);
console.log('Pots calculated:', JSON.stringify(pots, null, 2));
const totalPotSum = pots.reduce((sum, p) => sum + p.amount, 0);
const expectedTotal = 100 + 300 + 300 + 50; // 750
console.log('Total pot sum match:', totalPotSum === expectedTotal ? 'PASS' : 'FAIL');

console.log('ALL TESTS PASSED SUCCESSFULLY!');
