// 禁止华为云。独立离线测试场景，所有时间均按前台模拟帧计算。
'use strict';
const fps=60, radius=12, wallWidth=8, clearance=radius+wallWidth/2;
const levels=[
  {id:'L01',name:'沙发边的诱惑',duration:25,ink:520,wallLifetime:3,speed:90,targets:[{x:280.8,y:179.2,attraction:1}],obstacles:[{x:129.6,y:275.2,w:100.8,h:76.8}]},
  {id:'L02',name:'左右为难',duration:22,ink:390,wallLifetime:3,speed:92,targets:[{x:64.8,y:166.4,attraction:1},{x:295.2,y:192,attraction:1.25}],obstacles:[{x:169.2,y:217.6,w:28.8,h:153.6},{x:86.4,y:396.8,w:79.2,h:64}]},
  {id:'L03',name:'三面包围',duration:20,ink:270,wallLifetime:3,speed:94,targets:[{x:54,y:140.8,attraction:1},{x:302.4,y:153.6,attraction:1.15},{x:259.2,y:460.8,attraction:.9}],obstacles:[{x:154.8,y:140.8,w:28.8,h:115.2},{x:64.8,y:332.8,w:100.8,h:76.8},{x:205.2,y:307.2,w:79.2,h:64}]},
  {id:'L04',name:'偏左诱惑',duration:18,ink:500,wallLifetime:2.8,speed:92,targets:[{x:105,y:110,role:'beautiful',attraction:1},{x:270,y:165,role:'handsome',attraction:1.15}],obstacles:[{x:138,y:280,w:84,h:58,type:'sofa'}]},
  {id:'L05',name:'偏右心跳',duration:18,ink:480,wallLifetime:2.8,speed:94,targets:[{x:260,y:120,role:'handsome',attraction:1},{x:85,y:200,role:'distractor',attraction:.85}],obstacles:[{x:170,y:250,w:24,h:130,type:'column'}]},
  {id:'L06',name:'短暂分心',duration:20,ink:470,wallLifetime:2.7,speed:96,targets:[{x:125,y:190,role:'beautiful',attraction:1},{x:280,y:115,role:'handsome',attraction:1.2}],obstacles:[{x:65,y:330,w:100,h:65,type:'sofa'},{x:220,y:340,w:70,h:55,type:'table'}]},
  {id:'L07',name:'危险距离',duration:20,ink:450,wallLifetime:2.6,speed:98,targets:[{x:245,y:180,role:'handsome',attraction:1},{x:80,y:120,role:'beautiful',attraction:1.1}],obstacles:[{x:165,y:200,w:28,h:150,type:'column'},{x:95,y:390,w:85,h:60,type:'sofa'}]},
  {id:'L08',name:'心动加速',duration:22,ink:430,wallLifetime:2.5,speed:102,targets:[{x:180,y:135,role:'beautiful',attraction:1},{x:65,y:170,role:'handsome',attraction:1.1},{x:295,y:200,role:'distractor',attraction:.9}],obstacles:[{x:130,y:300,w:100,h:60,type:'table'},{x:40,y:340,w:25,h:100,type:'column'},{x:295,y:350,w:25,h:100,type:'column'}]},
  {id:'L09',name:'墨水紧张',duration:22,ink:380,wallLifetime:2.4,speed:104,targets:[{x:95,y:155,role:'handsome',attraction:1},{x:270,y:130,role:'beautiful',attraction:1.2},{x:180,y:240,role:'distractor',attraction:.8}],obstacles:[{x:135,y:300,w:90,h:65,type:'sofa'},{x:55,y:250,w:25,h:120,type:'column'}]},
  {id:'L10',name:'最后防线',duration:24,ink:350,wallLifetime:2.3,speed:108,targets:[{x:270,y:145,role:'beautiful',attraction:1},{x:80,y:120,role:'handsome',attraction:1.15},{x:180,y:170,role:'distractor',attraction:.9}],obstacles:[{x:165,y:220,w:30,h:140,type:'column'},{x:50,y:360,w:75,h:55,type:'table'},{x:235,y:370,w:80,h:50,type:'table'}]},
  {id:'L11',name:'意志考验',duration:25,ink:320,wallLifetime:2.2,speed:112,targets:[{x:125,y:115,role:'handsome',attraction:1},{x:280,y:170,role:'beautiful',attraction:1.2},{x:60,y:250,role:'distractor',attraction:.85}],obstacles:[{x:125,y:290,w:110,h:60,type:'sofa'},{x:45,y:350,w:25,h:100,type:'column'},{x:260,y:360,w:70,h:55,type:'table'}]},
  {id:'L12',name:'终极诱惑',duration:28,ink:300,wallLifetime:2,speed:116,targets:[{x:240,y:110,role:'beautiful',attraction:1},{x:70,y:145,role:'handsome',attraction:1.15},{x:180,y:165,role:'distractor',attraction:.95}],obstacles:[{x:165,y:190,w:30,h:155,type:'column'},{x:55,y:330,w:95,h:60,type:'sofa'},{x:210,y:350,w:100,h:55,type:'table'},{x:170,y:440,w:25,h:60,type:'column'}]}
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
const button=document.querySelector('#actionButton');
const dailyButton=document.querySelector('#dailyButton');
const shareButton=document.querySelector('#shareButton');
let dailyChallenge=false,dailyChallengeDate='';
const menuPanel=document.querySelector('#menuPanel');
const achievementPanel=document.querySelector('#achievementPanel');
const achievementList=document.querySelector('#achievementList');
const achievementButton=document.querySelector('#achievementButton');
const startButton=document.querySelector('#startButton');
const closeAchievements=document.querySelector('#closeAchievements');
const menuButton=document.querySelector('#menuButton');
let screen='MENU';
const achievementDefs=[
  {id:'first_win',name:'初次守住',desc:'成功通关一次',test:s=>s.wins>=1},
  {id:'three_wins',name:'钢铁意志',desc:'累计通关 3 次',test:s=>s.wins>=3},
  {id:'all_levels',name:'十二关守护者',desc:'完成全部 12 关',test:s=>s.bestLevel>=12},
  {id:'first_kiss',name:'亲亲受害者',desc:'第一次被亲到',test:s=>s.kisses>=1},
  {id:'close_call',name:'最后一秒',desc:'剩余墨水不足 30 时通关',test:s=>s.lowInkWins>=1},
  {id:'no_wall',name:'徒手守护',desc:'不画墙成功通关',test:s=>s.cleanWins>=1}
];
const defaultProgress={wins:0,kisses:0,bestLevel:0,lowInkWins:0,cleanWins:0,unlocked:1,dailyWins:0,lastDailyDate:'',achievements:[]};
function normalizeProgress(raw){
  const p={...defaultProgress,...(raw&&typeof raw==='object'?raw:{})};
  const validIds=new Set(achievementDefs.map(a=>a.id));
  p.wins=Number.isFinite(Number(p.wins))?Math.max(0,Math.floor(Number(p.wins))):0;
  p.kisses=Number.isFinite(Number(p.kisses))?Math.max(0,Math.floor(Number(p.kisses))):0;
  p.bestLevel=Number.isFinite(Number(p.bestLevel))?clamp(Math.floor(Number(p.bestLevel)),0,levels.length):0;
  p.unlocked=Number.isFinite(Number(p.unlocked))?clamp(Math.floor(Number(p.unlocked)),1,levels.length):1;
  p.lowInkWins=Number.isFinite(Number(p.lowInkWins))?Math.max(0,Math.floor(Number(p.lowInkWins))):0;
  p.cleanWins=Number.isFinite(Number(p.cleanWins))?Math.max(0,Math.floor(Number(p.cleanWins))):0;
  p.dailyWins=Number.isFinite(Number(p.dailyWins))?Math.max(0,Math.floor(Number(p.dailyWins))):0;
  p.lastDailyDate=typeof p.lastDailyDate==='string'?p.lastDailyDate:'';
  p.achievements=Array.isArray(p.achievements)?[...new Set(p.achievements.filter(id=>validIds.has(id)))]:[];
  return p;
}
function loadProgress(){
  try{return normalizeProgress(JSON.parse(localStorage.getItem('dontKissProgress')||'{}'));}
  catch(e){return normalizeProgress({});}
}
let progress=loadProgress();
function saveProgress(){
  try{localStorage.setItem('dontKissProgress',JSON.stringify(progress));}catch(e){}
  renderAchievements();
}
function renderAchievements(){
  if(!achievementList)return;
  achievementList.innerHTML=achievementDefs.map(a=>{
    const unlocked=progress.achievements.includes(a.id);
    return '<article class="achievement '+(unlocked?'unlocked':'locked')+'"><span class="medal">'+(unlocked?'★':'?')+'</span><div><strong>'+a.name+'</strong><small>'+a.desc+'</small></div><b>'+(unlocked?'已获得':'未解锁')+'</b></article>';
  }).join('');
  const count=progress.achievements.length;
  const summary=document.querySelector('#achievementSummary');
  if(summary)summary.textContent=count+' / '+achievementDefs.length+' 已解锁';
}
function checkAchievements(){
  const unlocked=[];
  for(const a of achievementDefs)if(!progress.achievements.includes(a.id)&&a.test(progress)){
    progress.achievements.push(a.id);unlocked.push(a.name);
  }
  saveProgress();
  return unlocked;
}
function todayKey(){
  const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
}
function dailyLevelIndex(date=new Date()){
  const day=Math.floor(Date.UTC(date.getFullYear(),date.getMonth(),date.getDate())/86400000);
  return ((day%levels.length)+levels.length)%levels.length;
}
function updateDailyLabel(){
  if(dailyButton)dailyButton.textContent=progress.lastDailyDate===todayKey()?'每日挑战 · 今日已完成':'每日挑战';
}
function recordDailyWin(){
  if(!dailyChallenge||!dailyChallengeDate||dailyChallengeDate===progress.lastDailyDate)return false;
  progress.dailyWins++;progress.lastDailyDate=dailyChallengeDate;return true;
}
function showMenu(){
  cancelAnimationFrame(raf);pen=null;last=null;acc=0;dailyChallenge=false;
  screen='MENU';menuPanel.hidden=false;achievementPanel.hidden=true;
  button.hidden=true;shareButton.hidden=true;menuButton.hidden=true;updateDailyLabel();render();
}
function startLevel(index,options={}){
  setLevel(index);game=fresh();game.state='ATTRACTED';
  dailyChallenge=!!options.daily;dailyChallengeDate=dailyChallenge?todayKey():'';
  screen='GAME';menuPanel.hidden=true;achievementPanel.hidden=true;
  pen=last=null;acc=0;soundPlayed=false;button.hidden=true;shareButton.hidden=true;menuButton.hidden=false;
  raf=requestAnimationFrame(frame);
}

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
  const c=isTarget?(p.role==='handsome'?blue:p.role==='distractor'?yellow:pink):(screen==='GAME'?'#fff4d8':black), swing=isTarget?0:Math.sin(phase)*6;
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
function drawArenaBackdrop(){
  const g=ctx.createLinearGradient?ctx.createLinearGradient(0,0,0,640):null;
  if(g){g.addColorStop(0,'#171b3c');g.addColorStop(.52,'#34345c');g.addColorStop(1,'#f0b66e');ctx.fillStyle=g;}
  else ctx.fillStyle='#252849';
  ctx.fillRect(0,0,360,640);
  // 宏伟竞技场：远山、环形看台、拱门与聚光灯。
  for(let i=0;i<7;i++){
    const x=i*65-15;
    ctx.fillStyle=i%2?'#242849':'#303052';
    ctx.beginPath();ctx.moveTo(x,330);ctx.lineTo(x+32,230+(i%3)*18);ctx.lineTo(x+72,330);ctx.fill();
  }
  ctx.fillStyle='#55506b';ctx.beginPath();ctx.ellipse(180,365,210,105,0,Math.PI,Math.PI*2);ctx.fill();
  ctx.strokeStyle='#f8d89a';ctx.lineWidth=5;ctx.beginPath();ctx.ellipse(180,365,185,84,0,Math.PI,Math.PI*2);ctx.stroke();
  for(let i=0;i<9;i++){
    const x=20+i*40;
    ctx.fillStyle=i%2?'#e7b56f':'#b77967';ctx.fillRect(x,300+(i%3)*9,25,58);
    ctx.fillStyle='#292943';ctx.fillRect(x+5,313+(i%3)*9,15,45);
  }
  const glow=ctx.createRadialGradient?ctx.createRadialGradient(180,270,10,180,270,245):null;
  if(glow){glow.addColorStop(0,'#fff4c777');glow.addColorStop(1,'#fff4c700');ctx.fillStyle=glow;}
  else ctx.fillStyle='#ffffff10';
  ctx.fillRect(0,0,360,560);
  for(let i=0;i<18;i++){
    const x=(i*79+23)%360,y=(i*137+41)%420;
    heart(x,y,.18+(i%3)*.08,'#ffe6ad');
  }
}
function drawTitleScene(){
  ctx.save();
  // 标题大字与主角剪影。
  ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.shadowColor='#130f2c';ctx.shadowBlur=18;ctx.shadowOffsetY=5;
  ctx.fillStyle='#ffdb65';ctx.beginPath();ctx.arc(180,255,49,0,Math.PI*2);ctx.fill();
  ctx.shadowBlur=0;ctx.shadowOffsetY=0;
  figure({x:180,y:280},false,0);
  figure({x:94,y:263},true,0);figure({x:266,y:263},true,0);
  line('#fff0c8',3,[115,350],[245,350]);
  ctx.font='bold 13px system-ui';ctx.fillStyle='#fff4d3';
  ctx.fillText('画出防线，守住理智！',180,386);
  ctx.fillText('已解锁 '+progress.unlocked+' / '+levels.length+' 关',180,414);
  ctx.fillText('累计通关 '+progress.wins+' 次',180,435);
  ctx.restore();
}
function render(burst=1){
  const s=game,t=s.tick/fps,idle=s.state==='IDLE';
  ctx.clearRect(0,0,360,640);
  drawArenaBackdrop();
  if(screen==='MENU'){drawTitleScene();return;}
  box(14,14,88,38,19,paper,2.5);
  box(26,24,18,18,9,paper,2);
  line(black,2,[35,28],[35,33],[39,35]);
  label('第 '+(levelIndex+1)+' 关 · '+Math.ceil(duration-t)+'s',69,33,15);
  box(116,14,230,38,19,paper,2.5);
  label('墨水 '+Math.ceil(s.ink),167,33,15);
  box(211,27,119,12,6,'#e3e4eb');
  if(s.ink) box(211,27,119*s.ink/current.ink,12,6,blue);
  for(const o of obstacles){
    const fill=o.type==='column'?'#b7b2c9':o.type==='sofa'?'#a86f77':'#b49a73';
    box(o.x,o.y,o.w,o.h,o.type==='column'?5:9,fill,2);
    if(o.type==='sofa') line('#f2c2a5',3,[o.x+8,o.y+10],[o.x+o.w-8,o.y+10]);
    else if(o.type==='table') line('#f4dfb9',3,[o.x+7,o.y+8],[o.x+o.w-7,o.y+8]);
    else line('#e4dff0',2,[o.x+o.w/2,o.y+7],[o.x+o.w/2,o.y+o.h-7]);
  }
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
    pen=null;button.textContent=game.state==='CLEARED'?(levelIndex===levels.length-1?'重新挑战第一关':'下一关'):'再来一局';button.hidden=false;shareButton.hidden=false;
    if(game.state==='CLEARED'){
      progress.wins++;progress.bestLevel=Math.max(progress.bestLevel,levelIndex+1);
      progress.unlocked=Math.max(progress.unlocked,Math.min(levels.length,levelIndex+2));
      if(game.ink<30)progress.lowInkWins++;
      if(game.walls.length===0&&game.ink===current.ink)progress.cleanWins++;
      recordDailyWin();
      const newAchievements=checkAchievements();
      if(newAchievements.length)label('成就解锁：'+newAchievements.join('、'),180,390,13,pink);
      else saveProgress();
    }else if(game.state==='FAILED'){
      progress.kisses++;checkAchievements();
    }
    menuButton.hidden=false;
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
function shareResult(){
  const result=game.state==='CLEARED'?'防守成功！':'被亲到了！';
  const shareCanvas=document.createElement('canvas');
  shareCanvas.width=900;shareCanvas.height=1600;
  const g=shareCanvas.getContext('2d');
  const bg=g.createLinearGradient(0,0,900,1600);bg.addColorStop(0,'#171b3c');bg.addColorStop(.58,'#49415f');bg.addColorStop(1,'#e7ad69');
  g.fillStyle=bg;g.fillRect(0,0,900,1600);
  g.fillStyle='#ffe7a3';g.beginPath();g.ellipse(450,760,390,210,0,Math.PI,Math.PI*2);g.fill();
  g.textAlign='center';g.textBaseline='middle';
  g.font='900 104px system-ui';g.fillStyle='#fff4d3';g.fillText('别亲！火柴人防守',450,230);
  g.font='900 76px system-ui';g.fillStyle=game.state==='CLEARED'?'#ffe16c':'#ff7895';g.fillText(result,450,560);
  g.font='700 54px system-ui';g.fillStyle='#fff4d3';
  g.fillText((dailyChallenge?'每日挑战 · ':'第 '+(levelIndex+1)+' 关 · ')+(game.state==='CLEARED'?'守住了':'没守住'),450,1040);
  g.fillText('剩余墨水：'+Math.floor(game.ink),450,1140);
  g.font='600 38px system-ui';g.fillStyle='#fff4d3';g.fillText('画出防线，守住理智！',450,1400);
  const save=data=>{
    let file=null;
    try{if(typeof File!=='undefined')file=new File([data],'别亲火柴人防守-战绩.png',{type:'image/png'});}catch(e){}
    try{
      if(file&&navigator.share&&navigator.canShare&&navigator.canShare({files:[file]})){
        navigator.share({files:[file],title:'别亲！火柴人防守',text:result}).catch(()=>download(data));
        return;
      }
    }catch(e){}
    download(data);
  };
  const download=data=>{
    const url=URL.createObjectURL(data),a=document.createElement('a');
    a.href=url;a.download='别亲火柴人防守-战绩.png';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
  };
  if(shareCanvas.toBlob)shareCanvas.toBlob(blob=>{if(blob)save(blob);},'image/png');
  else if(shareCanvas.toDataURL){
    const data=shareCanvas.toDataURL('image/png'),a=document.createElement('a');
    a.href=data;a.download='别亲火柴人防守-战绩.png';a.click();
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
startButton.onclick=()=>{
  try{audio=audio||new (window.AudioContext||window.webkitAudioContext)();if(audio.state==='suspended')audio.resume();}catch(e){}
  startLevel(Math.max(0,Math.min(levels.length-1,progress.unlocked-1)));
};
dailyButton.onclick=()=>{
  try{audio=audio||new (window.AudioContext||window.webkitAudioContext)();if(audio.state==='suspended')audio.resume();}catch(e){}
  startLevel(dailyLevelIndex(),{daily:true});
};
button.onclick=()=>{
  try{audio=audio||new (window.AudioContext||window.webkitAudioContext)();if(audio.state==='suspended')audio.resume();}catch(e){}
  const next=game.state==='CLEARED'?(levelIndex<levels.length-1?levelIndex+1:0):levelIndex;
  startLevel(next);
};
menuButton.onclick=()=>showMenu();
shareButton.onclick=shareResult;
achievementButton.onclick=()=>{achievementPanel.hidden=false;menuPanel.hidden=true;renderAchievements();};
closeAchievements.onclick=()=>{achievementPanel.hidden=true;menuPanel.hidden=false;};
let raf;
document.addEventListener('visibilitychange',()=>{
  pen=last=null;
  cancelAnimationFrame(raf);
  if(!document.hidden&&active(game)) raf=requestAnimationFrame(frame);
});
window.addEventListener('resize',resize);
renderAchievements();
showMenu();
resize();
