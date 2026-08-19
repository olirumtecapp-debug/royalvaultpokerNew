/**
 * Royal Vault Poker - Gerador de Texturas e Fichas Físicas 3D
 * Renderiza pilhas volumosas de fichas de argila/cerâmica (Azuis, Vermelhas, Pretas, Verdes, Brancas),
 * feltro de alta densidade, baralho 3D e botão DEALER com relevo.
 */

class TextureGenerator {
  constructor() {
    this.cache = new Map();
  }

  generateFeltTexture(theme = 'emerald', width = 512, height = 512) {
    const key = `felt_${theme}_${width}_${height}`;
    if (this.cache.has(key)) return this.cache.get(key);

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');

    const palettes = {
      emerald: { base: '#0a4b3b', dark: '#04241c', highlight: '#10634f' },
      crimson: { base: '#4a0e17', dark: '#2e080e', highlight: '#631521' },
      midnight: { base: '#0d2b45', dark: '#061624', highlight: '#154168' },
      obsidian: { base: '#1a1d20', dark: '#0f1113', highlight: '#2a2f34' }
    };

    const colors = palettes[theme] || palettes.emerald;

    const bgGrad = ctx.createRadialGradient(width / 2, height / 2, 40, width / 2, height / 2, width / 1.3);
    bgGrad.addColorStop(0, colors.highlight);
    bgGrad.addColorStop(0.55, colors.base);
    bgGrad.addColorStop(1, colors.dark);
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, width, height);

    const imgData = ctx.getImageData(0, 0, width, height);
    if (imgData) {
      const data = imgData.data;
      for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
          const index = (y * width + x) * 4;
          const weave = ((x % 2 === 0 ? 1 : -1) * (y % 2 === 0 ? 1 : -1) * 3) + ((Math.random() - 0.5) * 6);
          data[index] = Math.min(255, Math.max(0, data[index] + weave));
          data[index + 1] = Math.min(255, Math.max(0, data[index + 1] + weave));
          data[index + 2] = Math.min(255, Math.max(0, data[index + 2] + weave));
        }
      }
      ctx.putImageData(imgData, 0, 0);
    }

    const dataUrl = canvas.toDataURL();
    this.cache.set(key, dataUrl);
    return dataUrl;
  }

  /**
   * Renderiza pilhas volumosas e realistas de fichas em múltiplas colunas (como na imagem de referência)
   */
  renderChipStack(amount) {
    if (amount <= 0) return '';

    // Cores fiéis à imagem: Azul (10), Vermelho (5), Preto (100), Verde (25), Branco (1)
    const denoms = [
      { val: 1000, cls: 'chip-black', color: '#1a1a1a', stripe: '#ffffff' },
      { val: 500, cls: 'chip-purple', color: '#6b21a8', stripe: '#f3e8ff' },
      { val: 100, cls: 'chip-black', color: '#1a1a1a', stripe: '#ffffff' },
      { val: 25, cls: 'chip-green', color: '#15803d', stripe: '#ffffff' },
      { val: 10, cls: 'chip-blue', color: '#1d4ed8', stripe: '#ffffff' },
      { val: 5, cls: 'chip-red', color: '#b91c1c', stripe: '#ffffff' },
      { val: 1, cls: 'chip-white', color: '#e5e7eb', stripe: '#1f2937' }
    ];

    let rem = amount;
    const columns = [];

    // Cria até 3 colunas de fichas para dar volume físico
    for (const d of denoms) {
      const count = Math.floor(rem / d.val);
      if (count > 0 && columns.length < 3) {
        const visibleChips = Math.min(count, 8); // até 8 fichas por coluna
        columns.push({ denom: d, count: visibleChips });
        rem %= d.val;
      }
    }

    if (columns.length === 0) {
      columns.push({ denom: denoms[5], count: 3 }); // default red
    }

    let html = `<div class="realistic-chips-cluster" title="R$ ${amount.toLocaleString('pt-BR')}">`;
    columns.forEach((col, cIdx) => {
      const xOffset = (cIdx - (columns.length - 1) / 2) * 16;
      const yOffset = cIdx % 2 === 1 ? -4 : 0;

      html += `<div class="chip-column" style="transform: translate(${xOffset}px, ${yOffset}px);">`;
      for (let i = 0; i < col.count; i++) {
        const bottom = i * 3.2;
        const rot = ((i % 3) - 1) * 2;
        html += `<div class="clay-chip ${col.denom.cls}" style="bottom: ${bottom}px; transform: rotate(${rot}deg);"></div>`;
      }
      html += `</div>`;
    });

    html += `<span class="chip-total-label">R$ ${amount >= 1000000 ? (amount/1000000).toFixed(1)+'M' : (amount >= 1000 ? (amount/1000).toFixed(1)+'k' : amount)}</span>`;
    html += `</div>`;

    return html;
  }
}

window.TextureGen = new TextureGenerator();
