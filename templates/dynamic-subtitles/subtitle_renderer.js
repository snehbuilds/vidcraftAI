/**
 * VideoAI Studio — Universal Dynamic Subtitle Engine
 * Renders high-impact, word-level animated subtitles with glowing keyword pops,
 * bilingual typography (Hindi, Bengali, English), and safe-area auto-positioning.
 */

export class SubtitleRenderer {
  constructor(options = {}) {
    this.style = options.style || 'pop-yellow'; // 'pop-yellow', 'pop-red', 'neon-cyan', 'clean-minimal'
    this.fontFamily = options.fontFamily || '"Noto Sans Bengali", "Kohinoor Devanagari", "Inter", system-ui, sans-serif';
    this.fontSize = options.fontSize || 48;
    this.yPosition = options.yPosition || 1560; // 9:16 safe zone above TikTok/Reels captions
    this.activeColor = options.activeColor || '#FDE047'; // Luminous yellow
    this.passedColor = options.passedColor || 'rgba(255, 255, 255, 0.7)';
    this.upcomingColor = options.upcomingColor || 'rgba(255, 255, 255, 0.95)';
    this.pillBg = options.pillBg || 'rgba(10, 14, 23, 0.90)';
    this.pillBorder = options.pillBorder || 'rgba(255, 255, 255, 0.16)';
    this.pillRadius = options.pillRadius || 24;
    this.padX = options.padX || 36;
    this.padY = options.padY || 20;

    // Automatic highlight keywords
    this.keywords = new Set(options.keywords || [
      'ai', 'free', 'viral', 'secret', 'money', 'tool', 'video', 'studio',
      'ফ্রি', 'এআই', 'ভিডিও', 'টাকা', 'গোপন', 'ভাইরাল', 'স্টুডিও',
      'गूगल', 'फ्री', 'सीक्रेट', 'वायरल', 'पैसे', 'कमाओ', 'टूल्स'
    ]);
  }

  setKeywords(words) {
    this.keywords = new Set(words.map(w => w.toLowerCase()));
  }

  /**
   * Render subtitle frame onto an HTML5 Canvas context.
   * @param {CanvasRenderingContext2D} ctx - 2D context
   * @param {number} t - Current playback time in seconds
   * @param {Array} words - Array of { word, start, end } or segments { start, end, text }
   * @param {number} W - Canvas width (e.g. 1080)
   * @param {number} H - Canvas height (e.g. 1920)
   */
  render(ctx, t, wordsOrSegments, W = 1080, H = 1920) {
    if (!wordsOrSegments || wordsOrSegments.length === 0) return;

    // Check if input is word-level or segment-level
    const isWordList = wordsOrSegments[0].word !== undefined;

    if (isWordList) {
      this._renderWords(ctx, t, wordsOrSegments, W, H);
    } else {
      this._renderSegments(ctx, t, wordsOrSegments, W, H);
    }
  }

  _renderWords(ctx, t, words, W, H) {
    // Find active word
    const activeIdx = words.findIndex(w => t >= w.start && t < w.end);
    if (activeIdx === -1) {
      // Find closest word if in short pause
      const recent = words.find(w => Math.abs(t - w.end) < 0.2);
      if (!recent) return;
    }

    // Determine 3 to 5 word window around active word for snappy pacing
    const windowSize = 4;
    const currentWord = activeIdx !== -1 ? words[activeIdx] : words[0];
    const targetIdx = activeIdx !== -1 ? activeIdx : 0;
    
    // Group words into chunks of windowSize
    const chunkStart = Math.floor(targetIdx / windowSize) * windowSize;
    const chunk = words.slice(chunkStart, chunkStart + windowSize);
    if (chunk.length === 0) return;

    ctx.save();
    ctx.translate(W / 2, this.yPosition);

    ctx.font = `800 ${this.fontSize}px ${this.fontFamily}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';

    const spaceW = ctx.measureText(' ').width;
    let totalW = 0;
    const measuredWords = chunk.map(w => {
      const mw = ctx.measureText(w.word).width;
      totalW += mw;
      return { ...w, width: mw };
    });
    totalW += spaceW * (chunk.length - 1);

    // Pill backdrop
    const cardW = Math.min(W - 80, totalW + this.padX * 2);
    const cardH = this.fontSize + this.padY * 2;

    this._drawPill(ctx, -cardW / 2, -cardH / 2, cardW, cardH, this.pillRadius);

    // Render words
    let curX = -totalW / 2;
    measuredWords.forEach((item) => {
      const isActive = t >= item.start && t < item.end;
      const isPast = t >= item.end;
      const isKeyword = this.keywords.has(item.word.toLowerCase().replace(/[.,!?:;।]/g, ''));

      ctx.save();
      if (isActive) {
        // Active bounce pop
        const progress = (t - item.start) / Math.max(0.01, item.end - item.start);
        const popScale = 1.0 + Math.sin(Math.min(Math.PI, progress * Math.PI)) * 0.14;
        
        ctx.translate(curX + item.width / 2, 0);
        ctx.scale(popScale, popScale);
        ctx.translate(-(curX + item.width / 2), 0);

        ctx.fillStyle = this.activeColor;
        ctx.shadowColor = this.activeColor;
        ctx.shadowBlur = 18;
      } else if (isKeyword) {
        ctx.fillStyle = '#67E8F9'; // Neon Cyan for keywords
        ctx.shadowBlur = 8;
        ctx.shadowColor = 'rgba(103, 232, 249, 0.4)';
      } else if (isPast) {
        ctx.fillStyle = this.passedColor;
        ctx.shadowBlur = 0;
      } else {
        ctx.fillStyle = this.upcomingColor;
        ctx.shadowBlur = 0;
      }

      ctx.fillText(item.word, curX, 2);
      ctx.restore();

      curX += item.width + spaceW;
    });

    ctx.restore();
  }

  _renderSegments(ctx, t, segments, W, H) {
    const seg = segments.find(s => t >= s.start && t < s.end);
    if (!seg) return;

    ctx.save();
    ctx.translate(W / 2, this.yPosition);

    ctx.font = `800 ${this.fontSize}px ${this.fontFamily}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';

    const words = seg.text.split(' ');
    const spaceW = ctx.measureText(' ').width;
    let totalW = 0;
    const measured = words.map(w => {
      const wWidth = ctx.measureText(w).width;
      totalW += wWidth;
      return { text: w, width: wWidth };
    });
    totalW += spaceW * (words.length - 1);

    const cardW = Math.min(W - 80, totalW + this.padX * 2);
    const cardH = this.fontSize + this.padY * 2;

    this._drawPill(ctx, -cardW / 2, -cardH / 2, cardW, cardH, this.pillRadius);

    let curX = -totalW / 2;
    measured.forEach(m => {
      const isKeyword = this.keywords.has(m.text.toLowerCase().replace(/[.,!?:;।]/g, ''));
      if (isKeyword) {
        ctx.fillStyle = this.activeColor;
        ctx.shadowColor = this.activeColor;
        ctx.shadowBlur = 14;
      } else {
        ctx.fillStyle = '#FFFFFF';
        ctx.shadowBlur = 0;
      }
      ctx.fillText(m.text, curX, 2);
      curX += m.width + spaceW;
    });

    ctx.restore();
  }

  _drawPill(ctx, x, y, w, h, r) {
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();

    ctx.fillStyle = this.pillBg;
    ctx.shadowColor = 'rgba(0, 0, 0, 0.7)';
    ctx.shadowBlur = 24;
    ctx.shadowOffsetY = 4;
    ctx.fill();

    ctx.lineWidth = 1.5;
    ctx.strokeStyle = this.pillBorder;
    ctx.stroke();
    ctx.restore();
  }
}
