# 👑 Royal Vault Poker (Hyper-Realistic Texas Hold'em)

A complete, production-ready, browser-based Texas Hold'em Poker game featuring **photographic VIP casino aesthetics**, smart heuristic AI opponents, and **zero-server WebRTC P2P private rooms** with 6-digit invite codes.

---

## 🌟 Key Features

### 1. Hyper-Realistic VIP Casino Visuals
- **Photographic Felt**: Micro-woven fabric grain with dynamic velvet sheen (Emerald Velvet, Crimson Velvet, Midnight Sapphire, Obsidian Noir).
- **Polished Mahogany Wood Racetrack**: Deep woodgrain finish with specular varnish reflections.
- **Padded Leather Armrest**: Quilted dark leather with double gold stitching.
- **High-Definition 3D Cards**: Linen paper finish, custom court faces, gold foil embossed backs, and smooth 3D perspective flip animations.
- **14g Clay-Composite Poker Chips**: Authentic edge stripes, clay inlay discs, and physical stack height rendering.
- **Solid Brass Rotating Dealer Button**.

### 2. Intelligent AI Bot Personalities (Solo Mode)
- **Viper (TAG - Tight-Aggressive)**: Patiently waits for premium starting hands, bets heavily on equity, avoids marginal traps.
- **Barnaby (Loose-Passive / Calling Station)**: High VPIP, chases draws to the river, traps opponents.
- **Midas (Maniac / Hyper-Aggressive)**: High-frequency bluffs, 3-bets, and attacks passive checks.
- **Sophia (GTO / Balanced Shark)**: Computes pot odds, position advantages, and balanced bluffing frequencies.

### 3. Serverless Online Multiplayer (WebRTC PeerJS)
- Host private 6-max tables and share 6-digit room codes (e.g., `RV-849201`).
- Direct peer-to-peer data channels with host authority and anti-tamper hidden hole cards.
- Integrated table chat & live activity log.

### 4. Diegetic Web Audio Synthesizer
- Synthesized ceramic chip clicks, multi-chip splash bets, and pot collection sweeps.
- Linen card sliding from shoe and 3D snappy flips.
- Realistic table knock for "Check".
- Tension countdown heartbeat timer and VIP victory fanfare.

---

## 🚀 How to Run Locally

Open `index.html` directly in any modern browser (Chrome, Edge, Firefox, Safari, Mobile Browsers), or serve with a local server:

```bash
# Python 3
python -m http.server 8000
```
Then visit: `http://localhost:8000`
