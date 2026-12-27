(function (global) {
  'use strict';

  function roundRect(ctx, x, y, w, h, r) {
    const radius = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.arcTo(x + w, y, x + w, y + h, radius);
    ctx.arcTo(x + w, y + h, x, y + h, radius);
    ctx.arcTo(x, y + h, x, y, radius);
    ctx.arcTo(x, y, x + w, y, radius);
    ctx.closePath();
  }

  function wrapText(ctx, text, x, y, maxWidth, lineHeight, maxLines) {
    const chars = Array.from(text);
    let line = '';
    let lineCount = 0;
    for (let i = 0; i < chars.length; i++) {
      const test = line + chars[i];
      if (ctx.measureText(test).width > maxWidth && line.length > 0) {
        lineCount += 1;
        if (maxLines && lineCount >= maxLines) {
          ctx.fillText(line.slice(0, -1) + '…', x, y);
          return y + lineHeight;
        }
        ctx.fillText(line, x, y);
        line = chars[i];
        y += lineHeight;
      } else {
        line = test;
      }
    }
    if (line) {
      ctx.fillText(line, x, y);
      y += lineHeight;
    }
    return y;
  }

  /**
   * Renders a 900x1200 (3:4 Xiaohongshu golden ratio) editorial diagnosis card
   * and returns a PNG Data URL.
   */
  function generatePosterDataUrl(report) {
    const W = 900;
    const H = 1200;
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');

    const {
      mode,
      dateDisplay,
      count,
      score,
      maxCombo,
      maxAngleDeg,
      killerItem,
      reasonText,
      itemsSnapshot,
      finalAngle,
      rankInfo,
    } = report;

    // 1. Warm cream paper background
    ctx.fillStyle = '#F7F1E5';
    ctx.fillRect(0, 0, W, H);

    // Subtle paper dot grid
    ctx.fillStyle = 'rgba(31, 26, 23, 0.06)';
    for (let gx = 24; gx < W; gx += 26) {
      for (let gy = 24; gy < H; gy += 26) {
        ctx.beginPath();
        ctx.arc(gx, gy, 1.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // 2. Main editorial card sheet
    ctx.save();
    roundRect(ctx, 42, 42, W - 84, H - 84, 34);
    ctx.fillStyle = '#FFFDF8';
    ctx.shadowColor = 'rgba(31, 26, 23, 0.14)';
    ctx.shadowBlur = 28;
    ctx.shadowOffsetY = 12;
    ctx.fill();
    ctx.restore();

    roundRect(ctx, 42, 42, W - 84, H - 84, 34);
    ctx.lineWidth = 5;
    ctx.strokeStyle = '#1F1A17';
    ctx.stroke();

    // Inner hairline frame
    roundRect(ctx, 60, 60, W - 120, H - 120, 22);
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = '#E5D9C6';
    ctx.stroke();

    // 3. Header strip
    ctx.fillStyle = '#1F1A17';
    roundRect(ctx, 88, 86, 272, 44, 22);
    ctx.fill();

    ctx.fillStyle = '#FFFDF8';
    ctx.font = '800 22px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(mode === 'daily' ? `📅 ${dateDisplay} 今日同款` : '♾️ 无尽端水挑战', 224, 109);

    ctx.textAlign = 'right';
    ctx.fillStyle = '#7A6C60';
    ctx.font = '700 22px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillText('LIBRA BALANCE · 诊断单', W - 92, 109);

    // Main title
    ctx.textAlign = 'left';
    ctx.fillStyle = '#1F1A17';
    ctx.font = '900 54px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillText('人生失衡诊断书', 88, 190);

    ctx.fillStyle = '#6E6055';
    ctx.font = '600 24px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillText(rankInfo.percentile + '  ·  评级 ' + rankInfo.rank, 90, 238);

    // 4. Red tilted rubber stamp seal (top-right)
    ctx.save();
    ctx.translate(W - 185, 200);
    ctx.rotate(-0.18);
    roundRect(ctx, -106, -46, 212, 92, 14);
    ctx.fillStyle = 'rgba(224, 74, 56, 0.08)';
    ctx.fill();
    ctx.lineWidth = 5;
    ctx.strokeStyle = '#E04A38';
    ctx.stroke();

    roundRect(ctx, -98, -38, 196, 76, 9);
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = '#E04A38';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '900 30px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillText(rankInfo.stamp, 0, -4);
    ctx.font = '700 16px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillText('天秤局认证', 0, 24);
    ctx.restore();

    // Divider
    ctx.beginPath();
    ctx.moveTo(88, 276);
    ctx.lineTo(W - 88, 276);
    ctx.setLineDash([8, 8]);
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#D8CBB8';
    ctx.stroke();
    ctx.setLineDash([]);

    // 5. Big KPI Metrics Row
    const kpis = [
      { label: '稳住筹码', val: `${count}`, unit: '件', accent: '#1F1A17' },
      { label: '平衡总分', val: `${score}`, unit: '分', accent: '#D98A2B' },
      { label: '极限连击', val: `${maxCombo}`, unit: '连', accent: '#2B9E70' },
    ];
    kpis.forEach((k, idx) => {
      const bx = 88 + idx * 246;
      const by = 302;
      roundRect(ctx, bx, by, 230, 128, 20);
      ctx.fillStyle = idx === 1 ? '#FFF8EB' : '#F8F3E9';
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = idx === 1 ? '#E5A243' : '#DFD3C0';
      ctx.stroke();

      ctx.textAlign = 'center';
      ctx.fillStyle = '#736559';
      ctx.font = '700 22px "PingFang SC", "Microsoft YaHei", sans-serif';
      ctx.fillText(k.label, bx + 115, by + 34);

      ctx.fillStyle = k.accent;
      ctx.font = '900 50px "PingFang SC", "Microsoft YaHei", sans-serif';
      ctx.fillText(k.val, bx + 104, by + 88);

      ctx.font = '700 22px "PingFang SC", "Microsoft YaHei", sans-serif';
      const valWidth = ctx.measureText(k.val).width;
      ctx.textAlign = 'left';
      ctx.fillText(k.unit, bx + 104 + valWidth * 0.5 + 16, by + 95);
    });

    // 6. Mini Scale Replay Snapshot Box
    const snapX = 88;
    const snapY = 458;
    const snapW = W - 176;
    const snapH = 236;
    roundRect(ctx, snapX, snapY, snapW, snapH, 22);
    ctx.fillStyle = '#F5EDE0';
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = '#1F1A17';
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.fillStyle = '#736559';
    ctx.font = '700 20px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillText('📸 翻车前一秒现场回放', snapX + 22, snapY + 32);

    ctx.textAlign = 'right';
    ctx.fillStyle = '#E04A38';
    ctx.fillText(`倾角 ${maxAngleDeg.toFixed(1)}° · ${reasonText}`, snapX + snapW - 22, snapY + 32);

    // Draw mini scale inside snapshot box
    ctx.save();
    ctx.beginPath();
    roundRect(ctx, snapX + 4, snapY + 4, snapW - 8, snapH - 8, 19);
    ctx.clip();

    const pivotX = snapX + snapW / 2;
    const pivotY = snapY + snapH - 52;
    const miniHalfBeam = 235;
    const clampedAngle = Math.max(-0.52, Math.min(0.52, finalAngle));

    // Base pedestal
    ctx.fillStyle = '#1F1A17';
    ctx.beginPath();
    ctx.moveTo(pivotX - 36, pivotY + 42);
    ctx.lineTo(pivotX + 36, pivotY + 42);
    ctx.lineTo(pivotX, pivotY);
    ctx.closePath();
    ctx.fill();

    // Tilted beam + items
    ctx.save();
    ctx.translate(pivotX, pivotY);
    ctx.rotate(clampedAngle);

    roundRect(ctx, -miniHalfBeam, -9, miniHalfBeam * 2, 18, 9);
    ctx.fillStyle = '#D98A2B';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#1F1A17';
    ctx.stroke();

    const list = (itemsSnapshot || []).slice(-14);
    list.forEach((it) => {
      const ix = it.normX * (miniHalfBeam - 18);
      const iw = Math.max(26, it.w * 0.62);
      const ih = Math.max(22, it.h * 0.62);
      const iy = -9 - ih - (it.stackOffset || 0) * 0.62;
      roundRect(ctx, ix - iw / 2, iy, iw, ih, 7);
      ctx.fillStyle = it.color;
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#1F1A17';
      ctx.stroke();

      ctx.font = '20px "Apple Color Emoji", "Segoe UI Emoji", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(it.emoji, ix, iy + ih / 2 + 1);
    });

    // Fulcrum pin
    ctx.beginPath();
    ctx.arc(0, 0, 10, 0, Math.PI * 2);
    ctx.fillStyle = '#FFFDF8';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#1F1A17';
    ctx.stroke();
    ctx.restore();
    ctx.restore();

    // 7. Killer Item Callout Card
    const killY = 720;
    roundRect(ctx, 88, killY, W - 176, 150, 22);
    ctx.fillStyle = '#FFF1EE';
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = '#E04A38';
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.fillStyle = '#E04A38';
    ctx.font = '800 22px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillText('💀 压垮天秤的最后一根稻草', 114, killY + 38);

    const kEmoji = killerItem ? killerItem.emoji : '⚖️';
    const kName = killerItem ? killerItem.name : '地心引力';
    const kWeight = killerItem
      ? (killerItem.weight < 0 ? `浮力 ${killerItem.weight}` : `重量 ${killerItem.weight}`)
      : '';
    ctx.fillStyle = '#1F1A17';
    ctx.font = '900 34px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillText(`${kEmoji} ${kName}`, 114, killY + 86);

    if (kWeight) {
      ctx.textAlign = 'right';
      ctx.fillStyle = '#B83324';
      ctx.font = '800 24px "PingFang SC", "Microsoft YaHei", sans-serif';
      ctx.fillText(kWeight, W - 114, killY + 86);
    }

    ctx.textAlign = 'left';
    ctx.fillStyle = '#5D4E45';
    ctx.font = '600 22px "PingFang SC", "Microsoft YaHei", sans-serif';
    const roastLine = killerItem && killerItem.roast ? killerItem.roast : rankInfo.comment;
    wrapText(ctx, roastLine, 114, killY + 126, W - 228, 30, 1);

    // 8. Doctor's funny summary quote
    ctx.fillStyle = '#1F1A17';
    ctx.font = '700 25px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.textAlign = 'left';
    wrapText(ctx, `“${rankInfo.comment}”`, 94, 922, W - 188, 36, 2);

    // 9. Bottom Brand & Viral Callout Footer
    roundRect(ctx, 88, 1000, W - 176, 112, 22);
    ctx.fillStyle = '#1F1A17';
    ctx.fill();

    ctx.fillStyle = '#F5B84B';
    ctx.font = '900 30px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('⚖️ game.ht-libra.top', 118, 1044);

    ctx.fillStyle = '#E6DDD0';
    ctx.font = '600 21px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillText('浏览器搜这个网址，测测你今天能撑几件？', 118, 1084);

    // Decorative badge on right
    roundRect(ctx, W - 252, 1025, 140, 62, 14);
    ctx.fillStyle = '#E04A38';
    ctx.fill();
    ctx.fillStyle = '#FFF';
    ctx.textAlign = 'center';
    ctx.font = '900 23px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillText('不服来战', W - 182, 1058);

    return canvas.toDataURL('image/png');
  }

  function buildShareCopyText(report) {
    const modeTag = report.mode === 'daily'
      ? `【${report.dateDisplay} 今日同款挑战】`
      : '【无尽端水模式】';
    const killer = report.killerItem ? `【${report.killerItem.emoji}${report.killerItem.name}】` : '地心引力';
    return `⚖️ 玩《别让天秤翻车》上头了！\n${modeTag}我稳住了 ${report.count} 件（${report.score} 分），获得称号「${report.rankInfo.stamp}」🏆\n最后居然被 ${killer} 压翻车了💀\n谁能破我记录？直接浏览器玩 👉 https://game.ht-libra.top`;
  }

  global.LibraPoster = {
    generatePosterDataUrl,
    buildShareCopyText,
  };
})(window);
