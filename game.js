// 禁止华为云。独立离线测试场景，所有时间均按前台模拟帧计算。
'use strict';
const fps=60, radius=12, wallWidth=8, clearance=radius+wallWidth/2;
const levels=[
  {id:'L01',name:'沙发边的诱惑',duration:25,ink:520,wallLifetime:3,speed:90,targets:[{x:280.8,y:179.2,attraction:1}],obstacles:[{x:129.6,y:275.2,w:100.8,h:76.8}]},
  {id:'L02',name:'左右为难',duration:22,ink:390,wallLifetime:3,speed:92,targets:[{x:64.8,y:166.4,attraction:1},{x:295.2,y:192,attraction:1.25}],obstacles:[{x:169.2,y:217.6,w:28.8,h:153.6},{x:86.4,y:396.8,w:79.2,h:64}]},
  {id:'L03',name:'三面包围',duration:20,ink:270,wallLifetime:3,speed:94,targets:[{x:54,y:140.8,attraction:1},{x:302.4,y:153.6,attraction:1.15},{x:259.2,y:460.8,attraction:.9}],obstacles:[{x:154.8,y:140.8,w:28.8,h:115.2},{x:64.8,y:332.8,w:100.8,h:76.8},{x:205.2,y:307.2,w:79.2,h:64}]},
  {id:'L04',name:'偏左诱惑',duration:18,ink:500,wallLifetime:2.8,speed:92,targets:[{x:105,y:110,attraction:1}],obstacles:[]},
  {id:'L05',name:'偏右心跳',duration:18,ink:480,wallLifetime:2.8,speed:94,targets:[{x:260,y:120,attraction:1}],obstacles:[]},
  {id:'L06',name:'短暂分心',duration:20,ink:470,wallLifetime:2.7,speed:96,targets:[{x:125,y:190,attraction:1}],obstacles:[]},
  {id:'L07',name:'危险距离',duration:20,ink:450,wallLifetime:2.6,speed:98,targets:[{x:245,y:180,attraction:1}],obstacles:[]},
  {id:'L08',name:'心动加速',duration:22,ink:430,wallLifetime:2.5,speed:102,targets:[{x:180,y:135,attraction:1}],obstacles:[]},
  {id:'L09',name:'墨水紧张',duration:22,ink:380,wallLifetime:2.4,speed:104,targets:[{x:95,y:155,attraction:1}],obstacles:[]},
  {id:'L10',name:'最后防线',duration:24,ink:350,wallLifetime:2.3,speed:108,targets:[{x:270,y:145,attraction:1}],obstacles:[]},
  {id:'L11',name:'意志考验',duration:25,ink:320,wallLifetime:2.2,speed:112,targets:[{x:125,y:115,attraction:1}],obstacles:[]},
  {id:'L12',name:'终极诱惑',duration:28,ink:300,wallLifetime:2,speed:116,targets:[{x:240,y:110,attraction:1}],obstacles:[]}
];
let levelIndex=0,current=levels[0];
let targets=current.targets, obstacles=current.obstacles, target=targets[0], duration=current.duration, speed=current.speed;
function setLevel(i){
  levelIndex=i%levels.length;current=levels[levelIndex];
  targets=current.targets;obstacles=current.obstacles;
  target=targets.reduce((best,item)=>item.attraction>best.attraction?item:best,targets[0]);
  duration=current.duration;speed=current.speed;
}
setLevel(0);
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
function closest(p,{a,b}){
  const x=b.x-a.x,y=b.y-a.y;
  const k=clamp(((p.x-a.x)*x+(p.y-a.y)*y)/(x*x+y*y),0,1);
  return {x:a.x+x*k,y:a.y+y*k};
}
function fresh(){
  return {p:{x:180,y:560},ink:current.ink,walls:[],tick:0,state:'IDLE',level:levelIndex};
}
const active=s=>['ATTRACTED','WALKING','BLOCKED'].includes(s.state);
function drawSegment(s,a,end){
  if(!active(s)||!s.ink) return;
  const len=distance(a,end);
  if(!len) return;
  const cost=Math.min(s.ink,len);
  const b={x:a.x+(end.x-a.x)*cost/len,y:a.y+(end.y-a.y)*cost/len};
  const wall={a,b,expires:s.tick+current.wallLifetime*fps};
  // 先截断，再拒绝覆盖角色的墙，拒绝时不扣墨。
  if(distance(s.p,closest(s.p,wall))<=clearance) return;
  s.ink-=cost;
  s.walls.push(wall);
}
function circleHitsRect(p,r){
  const x=clamp(p.x,r.x,r.x+r.w),y=clamp(p.y,r.y,r.y+r.h);
  return distance(p,{x,y})<radius;
}
function step(s){
  if(!active(s)) return;
  const p=s.p,d=distance(p,target);
  const scale=Math.min(1,speed/fps/(d||1));
  let dx=(target.x-p.x)*scale,dy=(target.y-p.y)*scale;
  s.state='WALKING';
  // 临时墙碰撞：按最近点法线限制向内速度，保留切向滑动。
  for(const wall of s.walls){
    const q=closest(p,wall),r=distance(p,q);
    if(r>clearance+speed/fps) continue;
    const nx=(p.x-q.x)/r,ny=(p.y-q.y)/r;
    const correction=clearance-r-(dx*nx+dy*ny);
    if(correction>0){dx+=nx*correction;dy+=ny*correction;s.state='BLOCKED';}
  }
  // 障碍物采用圆形角色与扩张矩形碰撞，尝试沿边滑动。
  for(const obstacle of obstacles){
    const expanded={x:obstacle.x-radius,y:obstacle.y-radius,w:obstacle.w+radius*2,h:obstacle.h+radius*2};
    const next={x:p.x+dx,y:p.y+dy};
    if(next.x>expanded.x&&next.x<expanded.x+expanded.w&&next.y>expanded.y&&next.y<expanded.y+expanded.h){
      const slideX={x:p.x+dx,y:p.y},slideY={x:p.x,y:p.y+dy};
      const validX=!(slideX.x>expanded.x&&slideX.x<expanded.x+expanded.w&&slideX.y>expanded.y&&slideX.y<expanded.y+expanded.h);
      const validY=!(slideY.x>expanded.x&&slideY.x<expanded.x+expanded.w&&slideY.y>expanded.y&&slideY.y<expanded.y+expanded.h);
      if(validX&&validY){if(Math.abs(dx)>=Math.abs(dy))dy=0;else dx=0;}
      else if(validX)dy=0;else if(validY)dx=0;else{dx=0;dy=0;}
      s.state='BLOCKED';
    }
  }
  const next={x:p.x+dx,y:p.y+dy};
  if(!s.walls.some(w=>distance(next,closest(next,w))<clearance-1e-7)&&!obstacles.some(o=>circleHitsRect(next,o))) s.p=next;
  s.tick++;
  s.walls=s.walls.filter(w=>w.expires>s.tick);
  if(targets.some(t=>distance(s.p,t)<=radius*2)) s.state='FAILED';
  else if(s.tick>=duration*fps) s.state='CLEARED';
}

const canvas=document.querySelector('canvas'),ctx=canvas.getContext('2d');
const button=document.querySelector('button');
let game=fresh(),pen=null,last=null,acc=0,audio=null,soundPlayed=false;
function resize(){
  const ratio=canvas.clientWidth*devicePixelRatio/360;
  canvas.width=Math.round(360*ratio);
  canvas.height=Math.round(640*ratio);
  ctx.setTransform(canvas.width/360,0,0,canvas.height/640,0,0);
  ctx.lineCap=ctx.lineJoin='round';
  render();
}
const black='#202135',pink='#f13967',blue='#315eee',yellow='#ffdb43',paper='#fffcf2';
function line(color,width,...pts){
  ctx.beginPath();
  ctx.moveTo(...pts[0]);
  for(const pt of pts.slice(1)) ctx.lineTo(...pt);
  ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();
}
function box(x,y,w,h,r,color,border=0){
  ctx.beginPath();ctx.roundRect(x,y,w,h,r);
  ctx.fillStyle=color;ctx.fill();
  if(border){ctx.strokeStyle=black;ctx.lineWidth=border;ctx.stroke()}
}
function label(str,x,y,size,color=black){
  ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.font='900 '+size+'px "Noto Sans CJK SC", "PingFang SC", "Microsoft YaHei", sans-serif';ctx.fillStyle=color;
  ctx.fillText(str,x,y);
}
function heart(x,y,k,color=pink){
  ctx.save();ctx.translate(x,y);ctx.scale(k,k);ctx.beginPath();
  ctx.moveTo(0,8);ctx.bezierCurveTo(-17,-4,-6,-12,0,-5);
  ctx.bezierCurveTo(6,-12,17,-4,0,8);ctx.fillStyle=color;ctx.fill();ctx.restore();
}
function figure(p,isTarget,phase){
  ctx.save();ctx.translate(p.x,p.y);
  const c=isTarget?pink:black, swing=isTarget?0:Math.sin(phase)*6;
  box(-17,22,34,5,3,'#20213518');
  for(const side of [-1,1]){
    line(c,4,[0,6],[side*6+swing,14],[side*10,21-Math.max(0,side*swing)]);
    line(c,4,[0,-3],[side*9,2],[side*14,isTarget?-6:1-side*swing]);
  }
  line(c,5,[0,-7],[0,7]);
  box(-12,-28,24,23,12,paper);
  ctx.strokeStyle=c;ctx.lineWidth=3.6;ctx.stroke();
  if(isTarget){
    for(const i of [-1,1]) line(c,2,[i*7,-17],[i*5,-19],[i*3,-17]);
    heart(10,-27,.8);heart(-20,-21,.46);
  }else for(const i of [-1,1]) heart(i*5,-18,.44);
  line(c,1.7,[-3,-13],[0,-11],[3,-13]);
  ctx.restore();
}
function render(burst=1){
  const s=game,t=s.tick/fps,idle=s.state==='IDLE';
  ctx.clearRect(0,0,360,640);
  box(14,14,88,38,19,paper,2.5);
  box(26,24,18,18,9,paper,2);
  line(black,2,[35,28],[35,33],[39,35]);
  label('第 '+(levelIndex+1)+' 关 · '+Math.ceil(duration-t)+'s',69,33,15);
  box(116,14,230,38,19,paper,2.5);
  label('墨水 '+Math.ceil(s.ink),167,33,15);
  box(211,27,119,12,6,'#e3e4eb');
  if(s.ink) box(211,27,119*s.ink/current.ink,12,6,blue);
  for(const o of obstacles) box(o.x,o.y,o.w,o.h,8,'#d7d1c1',2);
  for(const item of targets) figure(item,true,0);
  figure(s.p,false,s.state==='WALKING'?t*14:0);
  for(const w of s.walls){
    ctx.globalAlpha=clamp((w.expires-s.tick)/30,.24,1);
    const {a,b}=w;
    line(blue,8,[a.x,a.y],[b.x,b.y]);
    line('#769aff',1,[a.x,a.y-2],[b.x,b.y-2]);
  }
  ctx.globalAlpha=1;
  label(s.ink?'横划挡住他  ·  墙 '+current.wallLifetime+' 秒消失':'墨水用完啦！',180,614,15,s.ink?black:pink);
  if(active(s)){
    if(s.state==='BLOCKED') label('哎哟！',s.p.x+43,s.p.y,14);
    return;
  }
  const fail=s.state==='FAILED';
  if(fail){
    for(let i=0;i<12;i++) heart(180+Math.cos(i*2.4)*burst*(44+6*i),124+Math.sin(i*2.4)*43*burst,.5+i*.05);
    box(145,81,70,61,30,yellow,3);label('啵!',180,111,27);
  }
  ctx.save();ctx.translate(180,237);ctx.rotate(-.075);
  line(yellow,21,[-85,7],[85,11]);
  label(idle?'别亲！':fail?'亲到了！':'守住了！',9,-16,idle?61:48);
  box(-87,31,174,38,8,black);
  label(idle?'火 柴 人 防 守':fail?'腿比脑子快！':'这局理智在线！',0,50,19,paper);
  ctx.restore();
  if(idle){
    for(const k of [-1,1]){
      line(pink,4,[180+k*100,190],[180+k*113,176]);
      line(pink,4,[180+k*110,203],[180+k*129,199]);
    }
    ctx.setLineDash([5,10]);line(blue,6,[83,346],[270,346]);ctx.setLineDash([]);
    line(blue,5,[257,334],[271,346],[257,358]);
    for(let i=0;i<3;i++) heart(171+i*10,501-17*i,.45+i*.13);
  }else label(fail?'再画一堵，拦住这颗心。':'15 秒，防守成功！',180,345,17);
}
function point(e){
  const r=canvas.getBoundingClientRect();
  return {x:clamp((e.clientX-r.left)*360/r.width,0,360),y:clamp((e.clientY-r.top)*640/r.height,0,640)};
}
canvas.onpointerdown=e=>{
  if(!active(game)||pen||e.button!==0||document.hidden) return;
  canvas.setPointerCapture(e.pointerId);
  pen={id:e.pointerId,p:point(e)};
};
canvas.onpointermove=e=>{
  if(pen?.id!==e.pointerId) return;
  const p=point(e);
  drawSegment(game,pen.p,p);
  pen.p=p;
};
canvas.onpointerup=e=>{
  if(pen?.id===e.pointerId){canvas.onpointermove(e);pen=null}
};
canvas.onpointercancel=canvas.onlostpointercapture=e=>{
  if(pen?.id===e.pointerId) pen=null;
};
function frame(now){
  if(!active(game)||document.hidden) return;
  if(last!==null) acc+=(now-last)*fps/1000;
  last=now;
  while(acc>=1&&active(game)){step(game);acc--}
  render();
  if(active(game)) raf=requestAnimationFrame(frame);
  else {
    pen=null;button.textContent=game.state==='CLEARED'?(levelIndex===levels.length-1?'重新挑战第一关':'下一关'):'再来一局';button.hidden=false;
    if(game.state==='FAILED'&&!soundPlayed){soundPlayed=true;playKiss();}
    // 只更新贴纸效果，胜负确定后不再推进游戏。
    if(game.state==='FAILED'){
      const ending=game;
      function pop(time){
        if(game!==ending) return;
        const progress=clamp((time-now)/350,0,1);
        render(1-(1-progress)**3);
        if(progress<1) requestAnimationFrame(pop);
      }
      pop(now);
    }
  }
}
function playKiss(){
  // Web Audio 合成短促“啵”声，不加载外部音频文件。
  try{
    audio=audio||new (window.AudioContext||window.webkitAudioContext)();
    if(audio.state==='suspended') audio.resume();
    const now=audio.currentTime;
    const osc=audio.createOscillator(),gain=audio.createGain();
    osc.type='sine';osc.frequency.setValueAtTime(720,now);
    osc.frequency.exponentialRampToValueAtTime(260,now+.12);
    gain.gain.setValueAtTime(.0001,now);gain.gain.exponentialRampToValueAtTime(.28,now+.012);
    gain.gain.exponentialRampToValueAtTime(.0001,now+.18);
    osc.connect(gain);gain.connect(audio.destination);osc.start(now);osc.stop(now+.19);
    const buffer=audio.createBuffer(1,Math.floor(audio.sampleRate*.035),audio.sampleRate);
    const data=buffer.getChannelData(0);for(let i=0;i<data.length;i++)data[i]=(Math.random()*2-1)*(1-i/data.length);
    const noise=audio.createBufferSource(),filter=audio.createBiquadFilter(),ng=audio.createGain();
    noise.buffer=buffer;filter.type='bandpass';filter.frequency.value=1500;
    ng.gain.setValueAtTime(.12,now);ng.gain.exponentialRampToValueAtTime(.0001,now+.035);
    noise.connect(filter);filter.connect(ng);ng.connect(audio.destination);noise.start(now);
  }catch(e){/* 音频不可用时保留视觉反馈 */}
}
button.onclick=()=>{
  try{audio=audio||new (window.AudioContext||window.webkitAudioContext)();if(audio.state==='suspended')audio.resume();}catch(e){}
  if(game.state==='CLEARED'&&levelIndex<levels.length-1)setLevel(levelIndex+1);
  else if(game.state!=='CLEARED')setLevel(levelIndex);
  else setLevel(0);
  game=fresh();game.state='ATTRACTED';
  pen=last=null;acc=0;soundPlayed=false;button.hidden=true;
  raf=requestAnimationFrame(frame);
};
let raf;
document.addEventListener('visibilitychange',()=>{
  pen=last=null;
  cancelAnimationFrame(raf);
  if(!document.hidden&&active(game)) raf=requestAnimationFrame(frame);
});
window.addEventListener('resize',resize);
resize();
