export class GameRenderer {
  constructor(canvas) {
    this.canvas = canvas; this.ctx = canvas.getContext('2d');
    this.particles = []; this.lastHitDir = null;
    this.resize(); window.addEventListener('resize', () => this.resize());
  }
  resize() {
    const r = this.canvas.parentElement.getBoundingClientRect();
    const dpr = Math.max(window.devicePixelRatio || 1, 3);
    this.canvas.width = Math.round(r.width * dpr);
    this.canvas.height = Math.round(r.height * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.ctx.imageSmoothingEnabled = true;
    this.ctx.imageSmoothingQuality = 'high';
    this.w = r.width; this.h = r.height;
  }
  spawnHitParticles(x, y, color) {
    for (let i = 0; i < 12; i++) {
      const a = (Math.PI * 2 * i) / 12 + Math.random() * 0.4, s = 2.5 + Math.random() * 4.5;
      this.particles.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 1.5, size: 4 + Math.random() * 4, color, life: 1 });
    }
  }
  draw(st) {
    const { ctx, w, h } = this, { isFast, fxEnabled, knockPulse, score, roundNum, totalRounds, notes, currentTime, beatDuration, activeDir, hitFeedback, texts } = st;
    ctx.clearRect(0, 0, w, h); const floorY = h * 0.62, cx = w * 0.5;
    const wg = ctx.createLinearGradient(0, 0, 0, floorY);
    wg.addColorStop(0, isFast ? '#3b2d71' : '#1a6375'); wg.addColorStop(0.6, isFast ? '#58508d' : '#2b8a9e'); wg.addColorStop(1, isFast ? '#7c3aed' : '#3da5ba');
    ctx.fillStyle = wg; ctx.fillRect(0, 0, w, floorY);
    ctx.strokeStyle = isFast ? 'rgba(255,255,255,0.14)' : 'rgba(0,0,0,0.16)'; ctx.lineWidth = 2;
    for (let x = 0; x < w; x += 48) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, floorY); ctx.stroke(); }
    for (let y = 0; y < floorY; y += 48) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }
    ctx.fillStyle = '#1e293b'; ctx.fillRect(0, floorY - 10, w, 10);
    const fg = ctx.createLinearGradient(0, floorY, 0, h);
    fg.addColorStop(0, isFast ? '#94a3b8' : '#cbd5e1'); fg.addColorStop(0.3, isFast ? '#cbd5e1' : '#e2e8f0'); fg.addColorStop(1, '#f8fafc');
    ctx.fillStyle = fg; ctx.fillRect(0, floorY, w, h - floorY);
    ctx.beginPath(); ctx.moveTo(0, floorY); ctx.lineTo(w, floorY); ctx.strokeStyle = '#000'; ctx.lineWidth = 4; ctx.stroke();
    const sx = (isFast && fxEnabled) ? Math.sin(performance.now() * 0.065) * 5.5 : 0;
    const sy = (isFast && fxEnabled) ? Math.cos(performance.now() * 0.085) * 3.5 : 0;
    this.drawDoor(sx, sy, isFast, knockPulse, texts.knock); this.drawDuck();
    this.drawHUD(score, roundNum, totalRounds, texts.score, texts.round);
    const topY = h * 0.22, topHW = w * 0.13, botHW = w * 0.43;
    this.drawTrack(cx, topY, floorY, topHW, botHW, activeDir, hitFeedback, texts);
    this.drawNotes(cx, topY, floorY, topHW, botHW, notes, currentTime, beatDuration, texts.hold);
    this.drawParticles(); this.drawPlayerOnToilet(cx, h, floorY, activeDir, isFast);
  }
  drawDoor(sx, sy, isFast, knockPulse, knockText) {
    const { ctx, w, h } = this, dx = -16 + sx, dy = h * 0.2 + sy, dw = w * 0.27, dh = h * 0.42;
    ctx.fillStyle = 'rgba(0,0,0,0.22)'; ctx.beginPath(); ctx.roundRect(dx + 6, dy + 4, dw + 4, dh, 10); ctx.fill();
    const dg = ctx.createLinearGradient(dx, dy, dx + dw, dy);
    dg.addColorStop(0, '#6b2d0c'); dg.addColorStop(0.8, '#853a12'); dg.addColorStop(1, '#5c2408');
    ctx.fillStyle = dg; ctx.strokeStyle = '#000'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.roundRect(dx, dy, dw, dh, 8); ctx.fill(); ctx.stroke();
    [{ y: dy + 18, h: dh * 0.34 }, { y: dy + dh * 0.52, h: dh * 0.38 }].forEach(p => {
      ctx.fillStyle = '#9a4618'; ctx.beginPath(); ctx.roundRect(dx + 14, p.y, dw - 28, p.h, 6); ctx.fill(); ctx.stroke();
    });
    ctx.fillStyle = '#facc15'; ctx.beginPath(); ctx.arc(dx + dw - 19, dy + dh * 0.47, 8, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    if (isFast) {
      const wo = Math.sin(performance.now() * 0.03) * 4;
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 3.5; ctx.lineCap = 'round'; ctx.beginPath();
      ctx.moveTo(dx + dw + 8 + wo, dy + 28); ctx.lineTo(dx + dw + 22 + wo, dy + 16);
      ctx.moveTo(dx + dw + 12 + wo, dy + 56); ctx.lineTo(dx + dw + 28 + wo, dy + 56);
      ctx.moveTo(dx + dw + 8 + wo, dy + 84); ctx.lineTo(dx + dw + 22 + wo, dy + 96); ctx.stroke();
      if (knockPulse > 0) {
        const sc = 0.9 + knockPulse * 0.16, bx = 14, by = dy - 54, bw = w * 0.56, bh = 46;
        ctx.save(); ctx.translate(bx + bw / 2, by + bh / 2); ctx.scale(sc, sc); ctx.translate(-(bx + bw / 2), -(by + bh / 2));
        ctx.fillStyle = '#000'; ctx.beginPath(); ctx.roundRect(bx + 4, by + 5, bw, bh, 18); ctx.fill();
        ctx.fillStyle = '#fff'; ctx.strokeStyle = '#000'; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.roundRect(bx, by, bw, bh, 18); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(bx + 26, by + bh - 1); ctx.lineTo(bx + 18, by + bh + 13); ctx.lineTo(bx + 44, by + bh - 1); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#dc2626'; ctx.font = '900 18px Rubik, sans-serif'; ctx.textAlign = 'center';
        ctx.fillText(knockText, bx + bw / 2, by + 30); ctx.restore();
      }
    }
  }
  drawDuck() {
    const { ctx, w, h } = this, x = w * 0.88, y = h * 0.45;
    ctx.fillStyle = '#f8fafc'; ctx.strokeStyle = '#000'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.roundRect(w * 0.77, y + 12, w * 0.27, 48, 18); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#facc15'; ctx.beginPath(); ctx.ellipse(x, y + 2, 16, 13, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(x - 7, y - 13, 10.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#f97316'; ctx.beginPath(); ctx.moveTo(x - 16, y - 14); ctx.lineTo(x - 25, y - 10); ctx.lineTo(x - 16, y - 7); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#000'; ctx.beginPath(); ctx.arc(x - 10, y - 15, 2.2, 0, Math.PI * 2); ctx.fill();
  }
  drawHUD(score, roundNum, totalRounds, scoreLabel, roundLabel) {
    const { ctx, w } = this; ctx.strokeStyle = '#000';
    ctx.textAlign = 'center'; ctx.font = '900 21px Rubik, sans-serif'; ctx.lineWidth = 6;
    ctx.strokeText('TOILET BREAK BEAT', w / 2, 42); ctx.fillStyle = '#fff'; ctx.fillText('TOILET BREAK BEAT', w / 2, 42);
    ctx.textAlign = 'left'; ctx.font = '900 15px Rubik, sans-serif'; ctx.lineWidth = 4;
    ctx.strokeText(`${roundLabel} ${roundNum}/${totalRounds}`, 16, 86); ctx.fillStyle = '#fde047'; ctx.fillText(`${roundLabel} ${roundNum}/${totalRounds}`, 16, 86);
    ctx.textAlign = 'right'; ctx.strokeText(scoreLabel, w - 16, 70); ctx.fillStyle = '#fff'; ctx.fillText(scoreLabel, w - 16, 70);
    ctx.font = '900 24px Rubik, sans-serif'; ctx.lineWidth = 5;
    ctx.strokeText(`${score}`, w - 16, 96); ctx.fillStyle = '#facc15'; ctx.fillText(`${score}`, w - 16, 96);
  }
  drawTrack(cx, topY, botY, topHW, botHW, activeDir, hitFeedback, texts) {
    const { ctx } = this;
    ctx.fillStyle = '#f1f5f9'; ctx.strokeStyle = '#000'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.roundRect(cx - topHW - 10, topY - 38, (topHW + 10) * 2, 44, 12); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(cx + topHW + 8, topY - 16, 9, 20, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#334155'; ctx.beginPath(); ctx.ellipse(cx + topHW + 8, topY - 16, 3.5, 8, 0, 0, Math.PI * 2); ctx.fill();
    ctx.save(); ctx.beginPath();
    ctx.moveTo(cx - topHW, topY); ctx.lineTo(cx + topHW, topY); ctx.lineTo(cx + botHW, botY); ctx.lineTo(cx - botHW, botY); ctx.closePath();
    ctx.fillStyle = '#fff'; ctx.fill(); ctx.clip();
    ['rgba(244,63,94,0.22)', 'rgba(250,204,21,0.25)', 'rgba(56,189,248,0.22)'].forEach((c, i) => {
      const tL = cx - topHW + (topHW * 2 / 3) * i, tR = cx - topHW + (topHW * 2 / 3) * (i + 1);
      const bL = cx - botHW + (botHW * 2 / 3) * i, bR = cx - botHW + (botHW * 2 / 3) * (i + 1);
      ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(tL, topY); ctx.lineTo(tR, topY); ctx.lineTo(bR, botY); ctx.lineTo(bL, botY); ctx.closePath(); ctx.fill();
    });
    ctx.strokeStyle = '#94a3b8'; ctx.setLineDash([7, 7]); ctx.lineWidth = 2;
    [0.33, 0.66].forEach(r => { const y = topY + (botY - topY) * r; ctx.beginPath(); ctx.moveTo(cx - botHW, y); ctx.lineTo(cx + botHW, y); ctx.stroke(); });
    ctx.setLineDash([]); ctx.restore();
    ctx.strokeStyle = '#000'; ctx.lineWidth = 4; ctx.beginPath();
    ctx.moveTo(cx - topHW, topY); ctx.lineTo(cx + topHW, topY); ctx.lineTo(cx + botHW, botY); ctx.lineTo(cx - botHW, botY); ctx.closePath(); ctx.stroke();
    const btns = [{ dir: 'left', label: texts.left, color: '#f43f5e', off: -0.66 }, { dir: 'forward', label: texts.forward, color: '#facc15', off: 0 }, { dir: 'right', label: texts.right, color: '#38bdf8', off: 0.66 }];
    const btnY = botY - 24;
    if (hitFeedback && this.lastHitDir !== hitFeedback) {
      const hb = btns.find(b => b.dir === hitFeedback);
      if (hb) this.spawnHitParticles(cx + botHW * hb.off, btnY, hb.color);
    }
    this.lastHitDir = hitFeedback;
    btns.forEach(b => {
      const bx = cx + botHW * b.off;
      ctx.fillStyle = '#000'; ctx.beginPath(); ctx.ellipse(bx, btnY + 3, botHW * 0.28, 17, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = hitFeedback === b.dir ? '#22c55e' : (activeDir === b.dir ? b.color : '#fff');
      ctx.strokeStyle = b.color; ctx.lineWidth = 5; ctx.beginPath(); ctx.ellipse(bx, btnY, botHW * 0.28, 17, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#000'; ctx.font = '900 12px Rubik, sans-serif'; ctx.textAlign = 'center'; ctx.fillText(b.label, bx, btnY + 4);
    });
  }
  drawNotes(cx, topY, botY, topHW, botHW, notes, currentTime, beatDuration, holdText) {
    const { ctx } = this, hitY = botY - 24, tb = 3.0;
    const lane = { left: -0.66, forward: 0, right: 0.66 }, col = { left: '#f43f5e', forward: '#facc15', right: '#38bdf8' }, arr = { left: '⬅', forward: '⬆', right: '➡' };
    notes.forEach(n => {
      if (n.hit && !n.holdBeats) return;
      const tHit = n.beat * beatDuration - currentTime, tEnd = (n.beat + (n.holdBeats || 0)) * beatDuration - currentTime;
      if (tHit > tb * beatDuration || tEnd < -0.25) return;
      const p = Math.max(0, Math.min(1.06, 1 - tHit / (tb * beatDuration))), y = topY + (hitY - topY) * p;
      const x = cx + (topHW + (botHW - topHW) * p) * lane[n.dir], sc = 0.45 + 0.55 * p;
      if (n.holdBeats > 0) {
        const ep = Math.max(0, Math.min(1, 1 - tEnd / (tb * beatDuration))), ey = topY + (hitY - topY) * ep;
        const ex = cx + (topHW + (botHW - topHW) * ep) * lane[n.dir];
        ctx.lineCap = 'round'; ctx.strokeStyle = '#000'; ctx.lineWidth = 28 * sc; ctx.beginPath(); ctx.moveTo(ex, ey); ctx.lineTo(x, y); ctx.stroke();
        ctx.strokeStyle = col[n.dir]; ctx.lineWidth = 20 * sc; ctx.beginPath(); ctx.moveTo(ex, ey); ctx.lineTo(x, y); ctx.stroke();
        ctx.fillStyle = '#facc15'; ctx.strokeStyle = '#000'; ctx.lineWidth = 5; ctx.font = '900 19px Rubik, sans-serif'; ctx.textAlign = 'center';
        ctx.strokeText(holdText, cx, (y + ey) / 2); ctx.fillText(holdText, cx, (y + ey) / 2);
      }
      if (!n.hit) {
        const r = 19 * sc;
        ctx.fillStyle = '#000'; ctx.beginPath(); ctx.arc(x, y + 4 * sc, r, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = col[n.dir]; ctx.strokeStyle = '#000'; ctx.lineWidth = 3 * sc; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#fff'; ctx.font = `900 ${Math.round(19 * sc)}px sans-serif`; ctx.textAlign = 'center';
        ctx.strokeStyle = '#000'; ctx.lineWidth = 3 * sc; ctx.strokeText(arr[n.dir], x, y + 6 * sc); ctx.fillText(arr[n.dir], x, y + 6 * sc);
      }
    });
  }
  drawParticles() {
    const { ctx } = this;
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i]; p.x += p.vx; p.y += p.vy; p.vy += 0.25; p.life -= 0.05;
      if (p.life <= 0) { this.particles.splice(i, 1); continue; }
      ctx.save(); ctx.globalAlpha = p.life; ctx.fillStyle = p.color; ctx.strokeStyle = '#000'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.size * p.life, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); ctx.restore();
    }
  }
  drawPlayerOnToilet(cx, h, floorY, activeDir, isFast) {
    const { ctx, w } = this, bottomH = h - floorY;
    ctx.fillStyle = '#cbd5e1'; ctx.strokeStyle = '#000'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.ellipse(cx, h - bottomH * 0.28, w * 0.34, bottomH * 0.42, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#94a3b8';
    ctx.beginPath(); ctx.ellipse(cx, h - bottomH * 0.25, w * 0.21, bottomH * 0.28, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 18;
    ctx.beginPath(); ctx.ellipse(cx, h - bottomH * 0.28, w * 0.31, bottomH * 0.38, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = '#000'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.ellipse(cx, h - bottomH * 0.28, w * 0.35, bottomH * 0.43, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(cx, h - bottomH * 0.28, w * 0.26, bottomH * 0.33, 0, 0, Math.PI * 2); ctx.stroke();

    const sg = ctx.createLinearGradient(0, floorY + 25, 0, h);
    sg.addColorStop(0, '#f3c68f'); sg.addColorStop(0.55, '#e8b377'); sg.addColorStop(1, '#c98a4b');
    [-1, 1].forEach(side => {
      ctx.fillStyle = sg; ctx.strokeStyle = '#000'; ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(cx + side * 46, h + 10);
      ctx.quadraticCurveTo(cx + side * 42, floorY + bottomH * 0.22, cx + side * 98, floorY + bottomH * 0.22);
      ctx.quadraticCurveTo(cx + side * 155, floorY + bottomH * 0.25, cx + side * 150, h + 10);
      ctx.closePath(); ctx.fill(); ctx.stroke();

      const jx = cx + side * 98;
      ctx.fillStyle = '#1e40af';
      ctx.beginPath(); ctx.roundRect(jx - 54, floorY + bottomH * 0.16, 108, 42, 18); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#2563eb';
      ctx.beginPath(); ctx.roundRect(jx - 50, floorY + bottomH * 0.28, 100, 34, 15); ctx.fill(); ctx.stroke();
    });

    const px = cx - 56 + (activeDir === 'left' ? -18 : (activeDir === 'right' ? 18 : 0));
    const py = h - bottomH * 0.62 + (activeDir === 'forward' ? -10 : 0);
    ctx.fillStyle = '#0f172a'; ctx.strokeStyle = '#000'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.roundRect(px, py, 112, 165, 20); ctx.fill(); ctx.stroke();
    ctx.fillStyle = isFast ? '#3b2d71' : '#1e293b'; ctx.fillRect(px + 9, py + 15, 94, 134);

    ['#f43f5e', '#facc15', '#38bdf8'].forEach((c, idx) => {
      ctx.strokeStyle = c; ctx.lineWidth = activeDir === ['left', 'forward', 'right'][idx] ? 6 : 3;
      ctx.beginPath(); ctx.moveTo(px + 40 + idx * 16, py + 28); ctx.lineTo(px + 25 + idx * 31, py + 136); ctx.stroke();
    });

    ctx.fillStyle = '#f1c27d'; ctx.strokeStyle = '#000'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.ellipse(px - 4, py + 82, 14, 28, -0.15, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(px + 116, py + 82, 14, 28, 0.15, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(px + 14, py + 76, 12, 8, 0.3, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(px + 98, py + 76, 12, 8, -0.3, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  }
}
