
// Quiet foley only: no music, bells, chants or fabricated recitation.
function scoreSound(k){const from=window.SOUND_FROM||0;for(const s of BEATS){if(s.start+.2>=from)k.play('paper',s.start+.2,{dur:.3,gain:.12});if(s.action==='carry')for(let t=s.start+1;t<s.end-1;t+=.8)if(t>=from)k.play('tock',t,{f:180,gain:.06});}}
