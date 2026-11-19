
const DURATION=CONFIG.duration;
const BEATS=CONFIG.scenes;
function line(c,x,y,X,Y,w=6){c.lineWidth=w;c.lineCap='round';c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.stroke();}
function person(st,x,y,s,role,t,action){
 pup(st,{},(p,g,rods)=>{
  p.save();p.translate(x,y);p.scale(s,s);p.fillStyle=INK;p.strokeStyle=INK;
  const sway=Math.sin(t*1.6)*2;p.translate(sway,0);
  // Modest garments, simple anonymous cutout features; not a sacred person.
  if(role==='mother'){p.beginPath();p.moveTo(-26,-160);p.quadraticCurveTo(-57,-120,-70,-30);p.lineTo(65,-30);p.quadraticCurveTo(40,-120,24,-160);p.fill();}
  else {p.beginPath();p.moveTo(-31,-154);p.lineTo(30,-154);p.lineTo(44,-30);p.lineTo(-42,-30);p.fill();}
  dot(p,0,-183,29);
  if(role==='mother'){p.beginPath();p.ellipse(-1,-174,39,50,0,0,TAU);p.fill();cut(p,()=>{p.lineWidth=2;p.beginPath();p.arc(0,-182,28,-1.5,1);p.stroke();});}
  else {p.beginPath();p.roundRect(-28,-212,56,15,5);p.fill();cut(p,()=>{for(let i=-20;i<=20;i+=10)dot(p,i,-205,1.7);});}
  line(p,-18,-30,-20,0,13);line(p,20,-30,23,0,13);
  const reach=action==='water'||action==='call'; const handX=reach?72:42,handY=reach?-120:-72+Math.sin(t*2)*3;
  line(p,24,-145,handX,handY,13);line(p,-25,-144,-45,-85,12);
  pin(p,24,-145,5);pin(p,-25,-144,5);
  cut(p,()=>{line(p,-18,-145,-26,-44,1.5);for(let i=0;i<6;i++)dot(p,0,-140+i*14,2);});
  if(action==='water'){p.fillStyle=INK;p.beginPath();p.moveTo(handX-9,handY);p.lineTo(handX-14,handY-28);p.lineTo(handX+14,handY-28);p.lineTo(handX+10,handY);p.fill();cut(p,()=>p.fillRect(handX-7,handY-22,14,3));}
  if(action==='carry'){p.fillRect(handX-19,handY+10,42,48);p.lineWidth=5;p.beginPath();p.arc(handX+2,handY+10,12,Math.PI,0);p.stroke();}
  p.restore();rods.push([x,y-50*s,2]);
 });
}
function setting(st,t,scene){
 pup(st,{alpha:.65},(p,g)=>{
 p.fillStyle=INK;p.strokeStyle=INK;
 // Recessed arches and a courtyard wall, without religious text or symbols.
 for(const x of [50,1030]){p.fillRect(x,130,190,400);cut(p,()=>{p.beginPath();p.moveTo(x+30,490);p.lineTo(x+30,260);p.quadraticCurveTo(x+95,110,x+160,260);p.lineTo(x+160,490);p.fill();});}
 if(scene.setting==='street'||scene.setting==='courtyard'){
 for(let i=0;i<7;i++){let x=240+i*120;p.fillRect(x,375-(i%3)*25,95,150);}
 }else{p.fillRect(260,480,130,12);line(p,270,490,270,550);line(p,375,490,375,550);}
 });
 pup(st,{},(p,g)=>{p.fillStyle=INK;p.fillRect(0,565,1280,155);cut(p,()=>{for(let x=20;x<1280;x+=32)dot(p,x,580,2);});});
}
function explainerFrame(ctx,W,Hh,t){
 const scene=BEATS.find(s=>t>=s.start&&t<s.end)||BEATS[BEATS.length-1];
 const local=t-scene.start;
 const st=begin(W,Hh);lamp(ctx,W,Hh,t,.9,0);setting(st,t,scene);
 const entry=H.ease.out(cl(local/1.1));
 if(scene.action==='carry'){
  person(st,520+entry*90,563,1.5,'father',t,'idle');person(st,790+entry*50,563,1.08,'son',t,'carry');
 }else if(scene.action==='meal'||scene.action==='together'){
  person(st,430,563,1.35,'mother',t,'idle');person(st,680,563,1.02,'son',t,'idle');person(st,900,563,1.45,'father',t,'idle');
  if(scene.action==='meal')pup(st,{},(p)=>{p.fillStyle=INK;p.fillRect(410,485,530,17);p.fillRect(430,500,12,65);p.fillRect(910,500,12,65);for(let x=500;x<900;x+=120){p.beginPath();p.ellipse(x,482,35,7,0,0,TAU);p.fill();}});
 }else{
  person(st,790,563,1.45,'mother',t,scene.action==='call'?'call':'idle');
  person(st,350+entry*230,563,1.08,'son',t,scene.action==='water'?'water':'idle');
 }
 end(ctx,st,t);
 const fade=Math.min(cl(local/.5),cl((scene.end-t)/.5));ctx.fillStyle=`rgba(8,22,18,${(1-fade)*.6})`;ctx.fillRect(0,0,W,Hh);
}
function wrap(ctx,text,width){const words=text.split(/\s+/),out=[];let s='';for(const w of words){const n=s?s+' '+w:w;if(ctx.measureText(n).width>width&&s){out.push(s);s=w;}else s=n;}if(s)out.push(s);return out;}
function frame(ctx,w,h,t){
 const vertical=h>w,scene=BEATS.find(s=>t>=s.start&&t<s.end)||BEATS.at(-1);
 const stage=lay('master',1280,720);explainerFrame(stage.getContext('2d'),1280,720,t);
 ctx.fillStyle='#071c17';ctx.fillRect(0,0,w,h);
 if(vertical){ctx.drawImage(stage,0,440,w,Math.round(w*720/1280));}else{ctx.drawImage(stage,0,0,w,h);}
 ctx.textAlign='center';ctx.textBaseline='middle';
 const font='"Noto Sans Bengali","Nirmala UI",sans-serif';
 const size=vertical?60:36;ctx.font=`600 ${size}px ${font}`;
 const titleLines=wrap(ctx,scene.title,w*.83);ctx.fillStyle='#ffe0a1';
 titleLines.forEach((x,i)=>ctx.fillText(x,w/2,(vertical?250:75)+i*size*1.4));
 if(CONFIG.captions){
 ctx.font=`400 ${vertical?44:27}px ${font}`;
 const caption=CONFIG.cues?.find(c=>t>=c.start&&t<c.end)?.text || (!CONFIG.cues?scene.narration:'');
 const lines=wrap(ctx,caption,w*.82),step=vertical?66:39;
 const y=vertical?1220:h-120;
 ctx.fillStyle='rgba(4,17,14,.92)';ctx.fillRect(w*.06,y-36,w*.88,Math.max(70,lines.length*step+30));
 ctx.fillStyle='#fff3db';lines.forEach((x,i)=>ctx.fillText(x,w/2,y+i*step));
 }
 ctx.font=`500 ${vertical?26:18}px sans-serif`;ctx.fillStyle='#b7c3ab';ctx.fillText(CONFIG.brand,w/2,vertical?h-220:h-24);
}
