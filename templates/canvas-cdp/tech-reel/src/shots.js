// Visual shots definition for the Antigravity Faceless Reel
import {
  W, H, C, ctx, clamp, lerp, seg, eo, eio, eob, rr, circle, line,
  drawBackground, drawTagChip, drawCard, drawRedCross, drawGreenCheck
} from './core/lib.js';

export function buildShots() {
  const shots = [
    // -------------------------------------------------------------
    // SHOT 1: The Problem (0.00s - 3.80s)
    // -------------------------------------------------------------
    {
      id: 'S01',
      at: 0.00,
      note: 'Claude Code ₹2000 vs Free',
      draw: (lt, d, t) => {
        drawBackground(t);
        drawTagChip('CLAUDE CODE vs ANTIGRAVITY', 170, C.red, C.redGlow);

        // Center Comparison Card
        const cardW = 760, cardH = 700, cardX = (W - cardW) / 2, cardY = 480;
        const pop = eob(clamp(lt / 0.5));
        ctx.save();
        ctx.translate(W / 2, cardY + cardH / 2);
        ctx.scale(pop, pop);
        ctx.translate(-W / 2, -(cardY + cardH / 2));

        drawCard(cardX, cardY, cardW, cardH, 32, 'rgba(239, 68, 68, 0.2)');

        // Claude Code Header Pill
        rr(cardX + 60, cardY + 60, 260, 56, 28);
        ctx.fillStyle = 'rgba(139, 92, 246, 0.2)';
        ctx.fill();
        ctx.strokeStyle = C.purple;
        ctx.lineWidth = 2;
        ctx.stroke();

        ctx.font = '900 28px Inter, sans-serif';
        ctx.fillStyle = '#C4B5FD';
        ctx.textAlign = 'center';
        ctx.fillText('CLAUDE CODE', cardX + 190, cardY + 98);

        // Title
        ctx.font = '800 46px "Kohinoor Devanagari", sans-serif';
        ctx.fillStyle = C.white;
        ctx.fillText('रील्स एडिट करने के लिए', W / 2, cardY + 200);

        // Giant Price
        ctx.font = '900 84px Inter, sans-serif';
        ctx.fillStyle = '#F87171';
        ctx.fillText('₹2,000 / mo', W / 2, cardY + 340);

        ctx.font = '600 32px "Kohinoor Devanagari", sans-serif';
        ctx.fillStyle = C.textMuted;
        ctx.fillText('हर महीने भारी सब्सक्रिप्शन चार्ज', W / 2, cardY + 430);

        // Big Red X Slam on "दो-दो हजार रुपए" (around t=1.8s)
        const crossT = seg(t, 1.6, 2.3);
        if (crossT > 0) {
          drawRedCross(W / 2, cardY + 340, 360, crossT);
        }

        ctx.restore();
      }
    },

    // -------------------------------------------------------------
    // SHOT 2: The Solution (3.80s - 7.20s)
    // -------------------------------------------------------------
    {
      id: 'S02',
      at: 3.80,
      note: 'Google Antigravity 100% Free',
      draw: (lt, d, t) => {
        drawBackground(t);
        drawTagChip('GOOGLE ANTIGRAVITY', 170, C.green, C.greenGlow);

        const cardW = 820, cardH = 760, cardX = (W - cardW) / 2, cardY = 460;
        const pop = eob(clamp(lt / 0.45));
        ctx.save();
        ctx.translate(W / 2, cardY + cardH / 2);
        ctx.scale(pop, pop);
        ctx.translate(-W / 2, -(cardY + cardH / 2));

        drawCard(cardX, cardY, cardW, cardH, 36, C.greenGlow);

        // Google Antigravity Badge
        rr(cardX + 60, cardY + 60, 380, 64, 32);
        ctx.fillStyle = 'rgba(16, 185, 129, 0.2)';
        ctx.fill();
        ctx.strokeStyle = C.green;
        ctx.lineWidth = 2.5;
        ctx.stroke();

        ctx.font = '900 30px Inter, sans-serif';
        ctx.fillStyle = '#6EE7B7';
        ctx.textAlign = 'center';
        ctx.fillText('⚡ GOOGLE ANTIGRAVITY', cardX + 250, cardY + 104);

        // Main Feature
        ctx.font = '900 52px "Kohinoor Devanagari", sans-serif';
        ctx.fillStyle = C.white;
        ctx.fillText('ऑटोमेटेड वीडियो एडिटिंग', W / 2, cardY + 220);

        // Giant 100% FREE Banner
        const pulse = 1 + 0.05 * Math.sin(lt * 6);
        ctx.save();
        ctx.translate(W / 2, cardY + 390);
        ctx.scale(pulse, pulse);

        rr(-260, -70, 520, 140, 32);
        ctx.fillStyle = 'rgba(16, 185, 129, 0.25)';
        ctx.fill();
        ctx.strokeStyle = C.green;
        ctx.lineWidth = 4;
        ctx.stroke();

        ctx.font = '900 82px Inter, sans-serif';
        ctx.fillStyle = '#34D399';
        ctx.fillText('100% FREE', 0, 12);
        ctx.restore();

        // Subtitle
        ctx.font = '700 36px "Kohinoor Devanagari", sans-serif';
        ctx.fillStyle = '#A7F3D0';
        ctx.fillText('₹0 / महीना • नो क्रेडिट्स नीडेड', W / 2, cardY + 540);

        // Success Checkmark
        drawGreenCheck(W / 2, cardY + 630, 48, seg(lt, 0.4, 0.9));

        ctx.restore();
      }
    },

    // -------------------------------------------------------------
    // SHOT 3: Step 1 Folder Setup (7.20s - 11.00s)
    // -------------------------------------------------------------
    {
      id: 'S03',
      at: 7.20,
      note: 'Step 1: Viral Reels Studio Folders',
      draw: (lt, d, t) => {
        drawBackground(t);
        drawTagChip('STEP 1: FOLDER SETUP', 170, C.yellow);

        // Step 1 Badge
        const pop = eob(clamp(lt / 0.4));
        ctx.save();
        ctx.translate(W / 2, 420);
        ctx.scale(pop, pop);
        rr(-180, -32, 360, 64, 32);
        ctx.fillStyle = 'rgba(251, 191, 36, 0.18)';
        ctx.fill();
        ctx.strokeStyle = C.yellow;
        ctx.lineWidth = 2.5;
        ctx.stroke();
        ctx.font = '900 28px Inter, sans-serif';
        ctx.fillStyle = C.yellow;
        ctx.textAlign = 'center';
        ctx.fillText('STEP 1 OF 4', 0, 9);
        ctx.restore();

        // Main Studio Folder Box
        const cardW = 840, cardH = 680, cardX = (W - cardW) / 2, cardY = 500;
        drawCard(cardX, cardY, cardW, cardH, 32);

        // Parent Folder Header
        rr(cardX + 50, cardY + 50, cardW - 100, 100, 20);
        ctx.fillStyle = 'rgba(59, 130, 246, 0.25)';
        ctx.fill();
        ctx.strokeStyle = C.blue;
        ctx.lineWidth = 2;
        ctx.stroke();

        ctx.font = '900 38px Inter, sans-serif';
        ctx.fillStyle = '#93C5FD';
        ctx.textAlign = 'left';
        ctx.fillText('📁 Viral Reels Studio', cardX + 90, cardY + 112);

        // 3 Nested Folders with spring stagger
        const subfolders = [
          { name: '🎬 raw_footage', desc: 'अपनी रिकॉर्डिंग यहां डालो', delay: 0.3 },
          { name: '🎨 style_reference', desc: 'फेवरेट रील्स यहां डालो', delay: 0.6 },
          { name: '🚀 export', desc: 'फाइनल फुल एचडी रेंडर', delay: 0.9 },
        ];

        subfolders.forEach((f, idx) => {
          const sT = seg(lt, f.delay, f.delay + 0.4);
          if (sT <= 0) return;
          const sPop = eob(sT);
          const fY = cardY + 190 + idx * 140;

          ctx.save();
          ctx.translate(cardX + 110, fY + 50);
          ctx.scale(sPop, sPop);
          ctx.translate(-(cardX + 110), -(fY + 50));

          // Branch line from parent
          line([[cardX + 80, cardY + 150], [cardX + 80, fY + 50], [cardX + 105, fY + 50]], C.blue, 3);

          rr(cardX + 110, fY, cardW - 180, 100, 20);
          ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
          ctx.fill();
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.15)';
          ctx.lineWidth = 2;
          ctx.stroke();

          ctx.font = '800 32px Inter, sans-serif';
          ctx.fillStyle = C.white;
          ctx.fillText(f.name, cardX + 140, fY + 45);

          ctx.font = '600 24px "Kohinoor Devanagari", sans-serif';
          ctx.fillStyle = C.textMuted;
          ctx.fillText(f.desc, cardX + 140, fY + 78);

          ctx.restore();
        });
      }
    },

    // -------------------------------------------------------------
    // SHOT 4: Step 1 Drag to Workspace (11.00s - 16.30s)
    // -------------------------------------------------------------
    {
      id: 'S04',
      at: 11.00,
      note: 'Drag Folder to Antigravity Workspace',
      draw: (lt, d, t) => {
        drawBackground(t);
        drawTagChip('STEP 1: WORKSPACE IMPORT', 170, C.blue);

        // Antigravity Workspace Dropzone
        const dropW = 860, dropH = 680, dropX = (W - dropW) / 2, dropY = 480;
        ctx.save();
        rr(dropX, dropY, dropW, dropH, 32);
        ctx.fillStyle = 'rgba(15, 23, 42, 0.7)';
        ctx.fill();
        ctx.strokeStyle = C.blue;
        ctx.lineWidth = 4;
        ctx.setLineDash([16, 12]);
        ctx.stroke();
        ctx.restore();

        // Workspace header
        ctx.font = '900 34px Inter, sans-serif';
        ctx.fillStyle = '#60A5FA';
        ctx.textAlign = 'center';
        ctx.fillText('ANTIGRAVITY WORKSPACE', W / 2, dropY + 90);

        ctx.font = '700 28px "Kohinoor Devanagari", sans-serif';
        ctx.fillStyle = C.textMuted;
        ctx.fillText('पूरा फोल्डर वर्कस्पेस में ड्रैग करो', W / 2, dropY + 140);

        // Animated Folder being dragged
        const dragProgress = eo(clamp(lt / 1.8));
        const startX = W / 2 + 180, startY = 320;
        const targetX = W / 2, targetY = dropY + 360;
        const curX = lerp(startX, targetX, dragProgress);
        const curY = lerp(startY, targetY, dragProgress);

        ctx.save();
        ctx.translate(curX, curY);
        rr(-220, -70, 440, 140, 24);
        ctx.fillStyle = 'rgba(30, 58, 138, 0.92)';
        ctx.shadowColor = 'rgba(59, 130, 246, 0.5)';
        ctx.shadowBlur = 30;
        ctx.fill();
        ctx.strokeStyle = '#93C5FD';
        ctx.lineWidth = 3;
        ctx.stroke();

        ctx.font = '900 36px Inter, sans-serif';
        ctx.fillStyle = C.white;
        ctx.textAlign = 'center';
        ctx.fillText('📁 Viral Reels Studio', 0, 12);
        ctx.restore();

        // Cursor Pointer Hand
        const handX = curX + 160, handY = curY + 60;
        ctx.save();
        ctx.translate(handX, handY);
        ctx.font = '48px sans-serif';
        ctx.fillText('👆', 0, 0);
        ctx.restore();

        // Once dropped (after t > 13.5s), show loaded state
        if (t > 13.5) {
          const dropSuccess = eob(seg(t, 13.5, 14.2));
          ctx.save();
          ctx.translate(W / 2, dropY + 540);
          ctx.scale(dropSuccess, dropSuccess);
          rr(-260, -32, 520, 64, 32);
          ctx.fillStyle = 'rgba(16, 185, 129, 0.25)';
          ctx.fill();
          ctx.strokeStyle = C.green;
          ctx.lineWidth = 2.5;
          ctx.stroke();

          ctx.font = '800 28px Inter, sans-serif';
          ctx.fillStyle = '#6EE7B7';
          ctx.textAlign = 'center';
          ctx.fillText('✓ WORKSPACE LOADED (3 FOLDERS READY)', 0, 9);
          ctx.restore();
        }
      }
    },

    // -------------------------------------------------------------
    // SHOT 5: Step 2 4 Open Source Tools (16.30s - 22.00s)
    // -------------------------------------------------------------
    {
      id: 'S05',
      at: 16.30,
      note: 'Step 2: 4 Free Tools Stack',
      draw: (lt, d, t) => {
        drawBackground(t);
        drawTagChip('STEP 2: 4 OPEN SOURCE TOOLS', 170, C.yellow);

        // Header
        ctx.font = '800 42px "Kohinoor Devanagari", sans-serif';
        ctx.fillStyle = C.white;
        ctx.textAlign = 'center';
        ctx.fillText('चार फ्री ओपन-सोर्स टूल्स', W / 2, 380);

        // 4 Tools Cards in 2x2 grid
        const tools = [
          { name: 'HyperFrames', role: 'मोशन ग्राफिक्स', icon: '⚡', color: '#F59E0B', delay: 0.2 },
          { name: 'FFmpeg', role: 'कटिंग & एन्कोडिंग', icon: '✂️', color: '#EF4444', delay: 1.2 },
          { name: 'Whisper', role: 'वर्ड-लेवल कैप्शंस', icon: '🎙️', color: '#10B981', delay: 2.4 },
          { name: 'Edge-TTS', role: 'नेचुरल वॉइसओवर', icon: '🔊', color: '#06B6D4', delay: 3.6 },
        ];

        const cardW = 400, cardH = 220;
        const positions = [
          [W / 2 - cardW - 20, 460],
          [W / 2 + 20, 460],
          [W / 2 - cardW - 20, 720],
          [W / 2 + 20, 720],
        ];

        tools.forEach((tl, idx) => {
          const [cx, cy] = positions[idx];
          const sT = seg(lt, tl.delay, tl.delay + 0.4);
          if (sT <= 0) return;
          const sPop = eob(sT);

          ctx.save();
          ctx.translate(cx + cardW / 2, cy + cardH / 2);
          ctx.scale(sPop, sPop);
          ctx.translate(-(cx + cardW / 2), -(cy + cardH / 2));

          rr(cx, cy, cardW, cardH, 24);
          ctx.fillStyle = 'rgba(18, 24, 38, 0.92)';
          ctx.fill();
          ctx.strokeStyle = tl.color;
          ctx.lineWidth = 2.5;
          ctx.stroke();

          // Icon + Name
          ctx.font = '900 36px Inter, sans-serif';
          ctx.fillStyle = C.white;
          ctx.textAlign = 'left';
          ctx.fillText(`${tl.icon} ${tl.name}`, cx + 32, cy + 80);

          // Role
          ctx.font = '700 28px "Kohinoor Devanagari", sans-serif';
          ctx.fillStyle = tl.color;
          ctx.fillText(tl.role, cx + 32, cy + 130);

          // Free Tag
          rr(cx + 32, cy + 155, 120, 36, 18);
          ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
          ctx.fill();
          ctx.font = '800 18px Inter, sans-serif';
          ctx.fillStyle = '#CBD5E1';
          ctx.fillText('100% FREE', cx + 50, cy + 179);

          ctx.restore();
        });
      }
    },

    // -------------------------------------------------------------
    // SHOT 6: Step 2 Auto Install (22.00s - 27.10s)
    // -------------------------------------------------------------
    {
      id: 'S06',
      at: 22.00,
      note: 'One command auto setup',
      draw: (lt, d, t) => {
        drawBackground(t);
        drawTagChip('STEP 2: ZERO MANUAL SETUP', 170, C.green, C.greenGlow);

        const cardW = 840, cardH = 680, cardX = (W - cardW) / 2, cardY = 460;
        drawCard(cardX, cardY, cardW, cardH, 32);

        // Terminal Top Bar
        rr(cardX, cardY, cardW, 64, 32);
        ctx.fillStyle = 'rgba(30, 41, 59, 0.9)';
        ctx.fill();

        circle(cardX + 40, cardY + 32, 8, '#EF4444');
        circle(cardX + 66, cardY + 32, 8, '#F59E0B');
        circle(cardX + 92, cardY + 32, 8, '#10B981');

        ctx.font = '700 22px Inter, sans-serif';
        ctx.fillStyle = C.textMuted;
        ctx.textAlign = 'center';
        ctx.fillText('antigravity terminal', W / 2, cardY + 40);

        // Terminal Prompt
        ctx.font = '700 32px "Courier New", monospace';
        ctx.fillStyle = '#6EE7B7';
        ctx.textAlign = 'left';
        ctx.fillText('user@antigravity ~ %', cardX + 50, cardY + 140);

        // Typing "setup video engine"
        const fullCmd = 'setup video engine';
        const typeProgress = clamp((lt - 0.4) / 1.4);
        const chars = Math.floor(typeProgress * fullCmd.length);
        const typedStr = fullCmd.slice(0, chars);

        ctx.font = '900 38px "Courier New", monospace';
        ctx.fillStyle = C.white;
        ctx.fillText(typedStr, cardX + 50, cardY + 200);

        // Blinking cursor
        if (Math.floor(lt * 3) % 2 === 0) {
          const tw = ctx.measureText(typedStr).width;
          ctx.fillStyle = C.green;
          ctx.fillRect(cardX + 56 + tw, cardY + 165, 16, 42);
        }

        // Auto Install Progress
        if (lt > 1.8) {
          const pT = clamp((lt - 1.8) / 1.5);
          ctx.font = '800 28px "Kohinoor Devanagari", sans-serif';
          ctx.fillStyle = '#38BDF8';
          ctx.fillText('एजेंट खुद सब कुछ इंस्टॉल कर रहा है...', cardX + 50, cardY + 300);

          // Progress Bar
          const barW = cardW - 100, barH = 28;
          rr(cardX + 50, cardY + 330, barW, barH, 14);
          ctx.fillStyle = 'rgba(255, 255, 255, 0.1)';
          ctx.fill();

          rr(cardX + 50, cardY + 330, barW * pT, barH, 14);
          ctx.fillStyle = C.green;
          ctx.fill();

          // Percentage
          ctx.font = '900 28px Inter, sans-serif';
          ctx.fillStyle = C.white;
          ctx.textAlign = 'right';
          ctx.fillText(`${Math.round(pT * 100)}%`, cardX + cardW - 50, cardY + 395);

          if (pT >= 1) {
            ctx.textAlign = 'left';
            ctx.font = '800 30px Inter, sans-serif';
            ctx.fillStyle = '#34D399';
            ctx.fillText('✓ All 4 Engines Ready & Verified!', cardX + 50, cardY + 470);
            ctx.fillText('✓ Zero manual configuration needed.', cardX + 50, cardY + 520);
          }
        }
      }
    },

    // -------------------------------------------------------------
    // SHOT 7: Step 3 Style Cloning (27.10s - 32.30s)
    // -------------------------------------------------------------
    {
      id: 'S07',
      at: 27.10,
      note: 'Step 3: Reference Reels Scan',
      draw: (lt, d, t) => {
        drawBackground(t);
        drawTagChip('STEP 3: STYLE CLONING', 170, C.yellow);

        // Header
        ctx.font = '800 42px "Kohinoor Devanagari", sans-serif';
        ctx.fillStyle = C.white;
        ctx.textAlign = 'center';
        ctx.fillText('फेवरेट क्रिएटर की रील्स डालो', W / 2, 380);

        // 3 Vertical Reels Phones
        const phoneW = 230, phoneH = 440;
        const phoneColors = ['#EC4899', '#8B5CF6', '#3B82F6'];
        const phoneTitles = ['REEL 01', 'REEL 02', 'REEL 03'];

        const startX = (W - (phoneW * 3 + 60)) / 2;

        for (let i = 0; i < 3; i++) {
          const px = startX + i * (phoneW + 30), py = 460;
          const pop = eob(clamp((lt - i * 0.25) / 0.4));
          if (pop <= 0) continue;

          ctx.save();
          ctx.translate(px + phoneW / 2, py + phoneH / 2);
          ctx.scale(pop, pop);
          ctx.translate(-(px + phoneW / 2), -(py + phoneH / 2));

          rr(px, py, phoneW, phoneH, 24);
          ctx.fillStyle = 'rgba(15, 23, 42, 0.95)';
          ctx.fill();
          ctx.strokeStyle = phoneColors[i];
          ctx.lineWidth = 3;
          ctx.stroke();

          // Phone screen simulation
          rr(px + 16, py + 36, phoneW - 32, phoneH - 72, 16);
          ctx.fillStyle = phoneColors[i] + '22';
          ctx.fill();

          ctx.font = '900 24px Inter, sans-serif';
          ctx.fillStyle = phoneColors[i];
          ctx.textAlign = 'center';
          ctx.fillText(phoneTitles[i], px + phoneW / 2, py + 120);

          ctx.font = '700 20px "Kohinoor Devanagari", sans-serif';
          ctx.fillStyle = C.white;
          ctx.fillText('रेफरेंस वीडियो', px + phoneW / 2, py + 180);

          ctx.restore();
        }

        // Glowing Laser Scanline
        if (lt > 1.2) {
          const scanY = 460 + ((lt * 350) % phoneH);
          ctx.save();
          ctx.shadowColor = C.cyan;
          ctx.shadowBlur = 24;
          line([[startX - 20, scanY], [startX + phoneW * 3 + 80, scanY]], C.cyan, 6);
          ctx.restore();

          ctx.font = '800 28px Inter, sans-serif';
          ctx.fillStyle = C.cyan;
          ctx.textAlign = 'center';
          ctx.fillText('⚡ AI SCANNING PACING, CUTS & FONTS...', W / 2, 960);
        }
      }
    },

    // -------------------------------------------------------------
    // SHOT 8: Step 3 Master Style Sheet (32.30s - 36.10s)
    // -------------------------------------------------------------
    {
      id: 'S08',
      at: 32.30,
      note: 'Master Style Sheet Extracted',
      draw: (lt, d, t) => {
        drawBackground(t);
        drawTagChip('STEP 3: MASTER STYLE SHEET', 170, C.gold);

        const cardW = 820, cardH = 680, cardX = (W - cardW) / 2, cardY = 440;
        const pop = eob(clamp(lt / 0.45));
        ctx.save();
        ctx.translate(W / 2, cardY + cardH / 2);
        ctx.scale(pop, pop);
        ctx.translate(-W / 2, -(cardY + cardH / 2));

        drawCard(cardX, cardY, cardW, cardH, 32, 'rgba(245, 158, 11, 0.25)');

        // Header
        ctx.font = '900 46px Inter, sans-serif';
        ctx.fillStyle = '#FCD34D';
        ctx.textAlign = 'center';
        ctx.fillText('MASTER STYLE SHEET', W / 2, cardY + 90);

        ctx.font = '700 28px "Kohinoor Devanagari", sans-serif';
        ctx.fillStyle = C.textMuted;
        ctx.fillText('हर रील पे ऑटोमैटिकली अप्लाई होगी', W / 2, cardY + 140);

        // 3 Extracted Rules
        const rules = [
          { icon: '🔤', title: 'टाइपोग्राफी (Typography)', val: 'Bold Inter & Clean Hindi Concurrency' },
          { icon: '⚡', title: 'ट्रांजिशंस (Transitions)', val: 'Punch-in Cuts & 0.12s Flash Blooms' },
          { icon: '⏱️', title: 'पेसिंग (Pacing)', val: 'Cuts synced on vocal pauses (1.5s–3s)' },
        ];

        rules.forEach((r, idx) => {
          const rY = cardY + 200 + idx * 130;
          rr(cardX + 50, rY, cardW - 100, 100, 20);
          ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
          ctx.fill();
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
          ctx.lineWidth = 2;
          ctx.stroke();

          ctx.font = '800 30px "Kohinoor Devanagari", sans-serif';
          ctx.fillStyle = C.white;
          ctx.textAlign = 'left';
          ctx.fillText(`${r.icon} ${r.title}`, cardX + 80, rY + 45);

          ctx.font = '600 24px Inter, sans-serif';
          ctx.fillStyle = '#94A3B8';
          ctx.fillText(r.val, cardX + 80, rY + 80);
        });

        // Stamp at t > 1.5s
        if (lt > 1.5) {
          const stampProgress = seg(lt, 1.5, 1.9);
          ctx.save();
          ctx.translate(W / 2 + 180, cardY + 490);
          ctx.rotate(-0.15);
          const sc = eob(clamp(stampProgress));
          ctx.scale(sc, sc);

          rr(-140, -40, 280, 80, 18);
          ctx.fillStyle = 'rgba(16, 185, 129, 0.2)';
          ctx.fill();
          ctx.strokeStyle = C.green;
          ctx.lineWidth = 5;
          ctx.stroke();

          ctx.font = '900 32px Inter, sans-serif';
          ctx.fillStyle = '#34D399';
          ctx.textAlign = 'center';
          ctx.fillText('STYLE LOCKED ✓', 0, 12);
          ctx.restore();
        }

        ctx.restore();
      }
    },

    // -------------------------------------------------------------
    // SHOT 9: Step 4 Prompt & Preview (36.10s - 41.30s)
    // -------------------------------------------------------------
    {
      id: 'S09',
      at: 36.10,
      note: 'Step 4: Prompt and Preview',
      draw: (lt, d, t) => {
        drawBackground(t);
        drawTagChip('STEP 4: PROMPT & PREVIEW', 170, C.yellow);

        // Center Phone Preview Window
        const phoneW = 380, phoneH = 580, phoneX = (W - phoneW) / 2, phoneY = 380;
        rr(phoneX, phoneY, phoneW, phoneH, 32);
        ctx.fillStyle = 'rgba(15, 23, 42, 0.95)';
        ctx.fill();
        ctx.strokeStyle = C.cyan;
        ctx.lineWidth = 3;
        ctx.stroke();

        // Header on preview
        ctx.font = '800 24px Inter, sans-serif';
        ctx.fillStyle = C.cyan;
        ctx.textAlign = 'center';
        ctx.fillText('LIVE PREVIEW', W / 2, phoneY + 50);

        // Text inside preview switching from normal to ultra-bold
        const isBold = lt > 2.5;
        ctx.font = isBold
          ? '900 48px "Kohinoor Devanagari", sans-serif'
          : '400 36px "Kohinoor Devanagari", sans-serif';
        ctx.fillStyle = isBold ? '#FDE047' : '#FFFFFF';
        ctx.fillText('वायरल रील टेक्स्ट', W / 2, phoneY + 280);

        // User Chat Prompt Bubble popping in
        const pop = eob(clamp(lt / 0.4));
        ctx.save();
        ctx.translate(W / 2, 1040);
        ctx.scale(pop, pop);

        rr(-320, -50, 640, 100, 28);
        ctx.fillStyle = 'rgba(30, 58, 138, 0.92)';
        ctx.fill();
        ctx.strokeStyle = '#60A5FA';
        ctx.lineWidth = 2.5;
        ctx.stroke();

        ctx.font = '800 34px "Kohinoor Devanagari", sans-serif';
        ctx.fillStyle = C.white;
        ctx.textAlign = 'center';
        ctx.fillText('💬 "बोलो फोंट थोड़ा बोल्ड करो और एंटर"', 0, 12);
        ctx.restore();
      }
    },

    // -------------------------------------------------------------
    // SHOT 10: Reel Ready (41.30s - 44.90s)
    // -------------------------------------------------------------
    {
      id: 'S10',
      at: 41.30,
      note: 'Full HD Reel Ready',
      draw: (lt, d, t) => {
        drawBackground(t);
        drawTagChip('1080×1920 FULL HD', 170, C.green, C.greenGlow);

        const cardW = 820, cardH = 680, cardX = (W - cardW) / 2, cardY = 460;
        const pop = eob(clamp(lt / 0.45));
        ctx.save();
        ctx.translate(W / 2, cardY + cardH / 2);
        ctx.scale(pop, pop);
        ctx.translate(-W / 2, -(cardY + cardH / 2));

        drawCard(cardX, cardY, cardW, cardH, 36, C.greenGlow);

        // Glowing Star/Badge
        circle(W / 2, cardY + 160, 70, 'rgba(16, 185, 129, 0.25)');
        ctx.font = '68px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('🎬', W / 2, cardY + 185);

        ctx.font = '900 64px Inter, sans-serif';
        ctx.fillStyle = '#34D399';
        ctx.fillText('FULL HD REEL READY', W / 2, cardY + 310);

        ctx.font = '800 38px "Kohinoor Devanagari", sans-serif';
        ctx.fillStyle = C.white;
        ctx.fillText('पूरा सेटअप प्रॉम्प्ट और मास्टर किट', W / 2, cardY + 410);

        rr(cardX + 80, cardY + 480, cardW - 160, 90, 24);
        ctx.fillStyle = 'rgba(251, 191, 36, 0.18)';
        ctx.fill();
        ctx.strokeStyle = C.yellow;
        ctx.lineWidth = 2.5;
        ctx.stroke();

        ctx.font = '900 38px "Kohinoor Devanagari", sans-serif';
        ctx.fillStyle = '#FDE047';
        ctx.fillText('कमेंट करो "GRAVITY"', W / 2, cardY + 540);

        ctx.restore();
      }
    },

    // -------------------------------------------------------------
    // SHOT 11: Outro CTA (44.90s - 48.32s)
    // -------------------------------------------------------------
    {
      id: 'S11',
      at: 44.90,
      note: 'Comment GRAVITY and Follow',
      draw: (lt, d, t) => {
        drawBackground(t);
        drawTagChip("COMMENT 'GRAVITY'", 170, C.yellow);

        const cardW = 840, cardH = 740, cardX = (W - cardW) / 2, cardY = 440;
        const pop = eob(clamp(lt / 0.45));
        ctx.save();
        ctx.translate(W / 2, cardY + cardH / 2);
        ctx.scale(pop, pop);
        ctx.translate(-W / 2, -(cardY + cardH / 2));

        drawCard(cardX, cardY, cardW, cardH, 36, 'rgba(251, 191, 36, 0.3)');

        // Glowing DM Envelope
        const pulse = 1 + 0.06 * Math.sin(lt * 8);
        ctx.save();
        ctx.translate(W / 2, cardY + 140);
        ctx.scale(pulse, pulse);
        ctx.font = '84px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('✉️', 0, 28);
        ctx.restore();

        ctx.font = '900 52px "Kohinoor Devanagari", sans-serif';
        ctx.fillStyle = C.white;
        ctx.textAlign = 'center';
        ctx.fillText('सीधा आपके डीएम (DM) में!', W / 2, cardY + 270);

        // Big Comment Button
        rr(cardX + 60, cardY + 340, cardW - 120, 120, 32);
        ctx.fillStyle = '#F59E0B';
        ctx.shadowColor = 'rgba(245, 158, 11, 0.5)';
        ctx.shadowBlur = 30;
        ctx.fill();
        ctx.shadowBlur = 0;

        ctx.font = '900 48px Inter, sans-serif';
        ctx.fillStyle = C.ink;
        ctx.fillText('COMMENT "GRAVITY"', W / 2, cardY + 416);

        // Follow & Bell Box
        rr(cardX + 60, cardY + 510, cardW - 120, 140, 28);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.18)';
        ctx.lineWidth = 2;
        ctx.stroke();

        ctx.font = '900 36px "Kohinoor Devanagari", sans-serif';
        ctx.fillStyle = '#6EE7B7';
        ctx.fillText('🔔 फॉलो करो रोज ऐसे AI टूल्स के लिए!', W / 2, cardY + 595);

        ctx.restore();
      }
    }
  ];

  return { shots, cues: [] };
}
