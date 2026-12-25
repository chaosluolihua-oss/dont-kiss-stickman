if(process.env.PREVIEW) require('@napi-rs/canvas').GlobalFonts.registerFromPath('/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc','Noto Sans CJK SC');
// 禁止华为云。离线执行 node tests/core.cjs，无需安装依赖。
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const fakeContext=new Proxy({},{
  get:(target,key)=>key==='createLinearGradient'?()=>({addColorStop(){}}):()=>{},
  set:(target,key,value)=>(target[key]=value,true)
});
const canvas=process.env.PREVIEW?require('@napi-rs/canvas').createCanvas(360,640):{
  getContext:()=>fakeContext
};
Object.assign(canvas,{clientWidth:360,setPointerCapture(){},
  getBoundingClientRect:()=>({left:5,top:10,width:180,height:320})});
const button={},elements={'#actionButton':button},events={},document={querySelector:k=>k==='canvas'?canvas:(elements[k]||(elements[k]={})),
  addEventListener:(k,f)=>events[k]=f};
let callback,downloadClicks=0;
let savedProgress=null;
document.createElement=tag=>tag==='canvas'?{getContext:()=>fakeContext,toBlob:cb=>cb({mockPng:true})}:{click:()=>downloadClicks++};
const sandbox={document,URL:{createObjectURL:()=> 'blob:mock',revokeObjectURL(){}},navigator:{},setTimeout:fn=>fn(),localStorage:{getItem:()=>savedProgress,setItem:(k,v)=>{savedProgress=v;}},devicePixelRatio:1,window:{addEventListener(){}},
  requestAnimationFrame:f=>{callback=f;return 1},cancelAnimationFrame:()=>callback=null};
vm.createContext(sandbox);
const run=source=>vm.runInContext(source,sandbox);
run(fs.readFileSync('game.js','utf8'));
const {fresh,step,drawSegment}=sandbox;
const play=()=>{run("levels[0]={id:'TEST',name:'测试场景',duration:15,ink:520,wallLifetime:3,speed:90,targets:[{x:180,y:100,attraction:1}],obstacles:[]};setLevel(0)");return {...fresh(),state:'ATTRACTED'};};
const advance=(s,n)=>{for(let i=0;i<n;i++)step(s)};
const wall=(s,y)=>drawSegment(s,{x:130,y},{x:230,y});
function check(name,test){test();console.log('PASS',name)}
check('菜单与成就系统初始化',()=>{
  assert.equal(run('screen'),'MENU');
  assert.equal(run('achievementDefs.length'),6);
  assert.equal(run('progress.unlocked'),1);
  run('startButton.onclick()');assert.equal(run('screen'),'GAME');
  run('showMenu()');assert.equal(run('screen'),'MENU');
});
check('每日挑战按本地日期稳定选择关卡',()=>{
  const a=run('dailyLevelIndex(new Date())');
  const b=run('dailyLevelIndex(new Date())');
  assert.equal(a,b);assert.ok(a>=0&&a<12);
  run('dailyButton.onclick()');
  assert.equal(run('dailyChallenge'),true);
  assert.equal(run('levelIndex'),a);
  assert.equal(run('dailyChallengeDate'),run('todayKey()'));
  run('recordDailyWin()');assert.equal(run('progress.dailyWins'),1);
  run('recordDailyWin()');assert.equal(run('progress.dailyWins'),1);
  assert.equal(run('progress.lastDailyDate'),run('todayKey()'));
  run('showMenu()');assert.equal(run('dailyChallenge'),false);
  assert.equal(run('typeof shareResult'),'function');
  run('game.state=\"CLEARED\";shareButton.onclick()');
  assert.equal(downloadClicks,1,'unsupported Web Share falls back to PNG download');
});
check('六项成就可解锁并保存到本地',()=>{
  run('progress.wins=3;progress.bestLevel=12;progress.kisses=1;progress.lowInkWins=1;progress.cleanWins=1;checkAchievements()');
  assert.equal(run('progress.achievements.length'),6);
  assert.ok(savedProgress);
  assert.equal(JSON.parse(savedProgress).achievements.length,6);
});
check('后续关卡逐步增加多目标与障碍组合',()=>{
  for(let i=3;i<12;i++){
    const level=JSON.parse(run('JSON.stringify(levels['+i+'])'));
    assert.ok(level.targets.length>=2&&level.targets.length<=3,'L'+(i+1)+' targets');
    assert.ok(level.obstacles.length>=1&&level.obstacles.length<=4,'L'+(i+1)+' obstacles');
    for(const target of level.targets)for(const obstacle of level.obstacles){
      assert.equal(run('circleHitsRect')({x:target.x,y:target.y},obstacle),false,level.id+' target overlaps obstacle');
    }
  }
});
check('12关无画线自动移动不被障碍永久卡死',()=>{
  for(let index=0;index<12;index++){
    run('setLevel('+index+')');
    const s={...run('fresh()'),state:'ATTRACTED'};
    let still=0;
    for(let frame=0;frame<Math.ceil(run('levels['+index+'].duration')*60)&&['ATTRACTED','WALKING','BLOCKED'].includes(s.state);frame++){
      const before={x:s.p.x,y:s.p.y};step(s);
      const moved=Math.hypot(s.p.x-before.x,s.p.y-before.y);
      still=moved<1e-7?still+1:0;
      assert.ok(still<120,'L'+(index+1)+' stuck for 2 seconds');
      for(const obstacle of run('obstacles'))assert.equal(run('circleHitsRect')(s.p,obstacle),false,'L'+(index+1)+' penetrated obstacle');
    }
    assert.ok(['FAILED','CLEARED'].includes(s.state),'L'+(index+1)+' must reach a terminal state');
  }
});
check('本地存档损坏或字段异常时安全恢复',()=>{
  const normalized=JSON.parse(run('JSON.stringify(normalizeProgress({wins:-4,kisses:"bad",bestLevel:999,unlocked:999,achievements:null}))'));
  assert.equal(normalized.wins,0);assert.equal(normalized.kisses,0);
  assert.equal(normalized.bestLevel,12);assert.equal(normalized.unlocked,12);
  assert.deepEqual(normalized.achievements,[]);
  const odd=JSON.parse(run('JSON.stringify(normalizeProgress({achievements:["first_win","unknown","first_win"]}))'));
  assert.deepEqual(odd.achievements,['first_win']);
});
check('L01-L03已启用多目标与障碍数据',()=>{
  assert.equal(run('levels[0].obstacles.length'),1);
  assert.equal(run('levels[1].targets.length'),2);
  assert.equal(run('levels[1].obstacles.length'),2);
  assert.equal(run('levels[2].targets.length'),3);
  assert.equal(run('levels[2].obstacles.length'),3);
});
check('12关JSON与实际运行参数一致',()=>{
  const runtime=JSON.parse(run('JSON.stringify(levels)'));
  const names=fs.readdirSync('docs/levels').filter(x=>/^level_.*\.json$/.test(x)).sort();
  const docs=names.map(x=>JSON.parse(fs.readFileSync('docs/levels/'+x,'utf8'))).sort((a,b)=>a.id.localeCompare(b.id));
  assert.equal(runtime.length,docs.length);
  for(let i=0;i<docs.length;i++){
    const d=docs[i],g=runtime[i];
    assert.equal(g.id,d.id);assert.equal(g.duration,d.duration);assert.equal(g.ink,d.ink);
    assert.equal(g.speed,d.speed);assert.equal(g.wallLifetime,d.wallLifetime);
    assert.equal(g.targets.length,d.targets.length);assert.equal(g.obstacles.length,d.obstacles.length);
    for(let j=0;j<d.targets.length;j++){
      assert.ok(Math.abs(g.targets[j].x-d.targets[j].x*360)<1e-3);
      assert.ok(Math.abs(g.targets[j].y-d.targets[j].y*640)<1e-3);
      assert.equal(g.targets[j].attraction,d.targets[j].attraction);
    }
    for(let j=0;j<d.obstacles.length;j++){
      assert.ok(Math.abs(g.obstacles[j].x-d.obstacles[j].x*360)<1e-3);
      assert.ok(Math.abs(g.obstacles[j].y-d.obstacles[j].y*640)<1e-3);
      assert.ok(Math.abs(g.obstacles[j].w-d.obstacles[j].width*360)<1e-3);
      assert.ok(Math.abs(g.obstacles[j].h-d.obstacles[j].height*640)<1e-3);
    }
  }
});
check('最高吸引力目标优先且障碍物不穿透',()=>{
  run('setLevel(1)');assert.equal(run('target.x'),295.2);
  run('setLevel(0)');
  const s={...fresh(),state:'ATTRACTED'};
  const rects=JSON.parse(run('JSON.stringify(obstacles)'));
  const hit=run('circleHitsRect');
  for(let i=0;i<360&&['ATTRACTED','WALKING','BLOCKED'].includes(s.state);i++){
    step(s);assert.equal(rects.some(o=>hit(s.p,o)),false);
  }
});
check('包含12关并可逐关推进',()=>{
  assert.equal(run('levels.length'),12);
  run('game.state=\"CLEARED\";button.onclick()');
  assert.equal(run('levelIndex'),1);
  assert.equal(run('game.level'),1);
  run('game.state=\"CLEARED\";button.onclick()');
  assert.equal(run('levelIndex'),2);
  run('setLevel(0)');
  run('game=fresh()');
});
check('不干预时第291步失败，终态冻结',()=>{
  const s=play();advance(s,250);assert.equal(s.state,'WALKING');
  for(let i=0;i<200&&s.state!=='FAILED';i++)step(s);
  assert.equal(s.state,'FAILED');const frozen=JSON.stringify(s);
  advance(s,12);wall(s,300);assert.equal(JSON.stringify(s),frozen);
});
check('墨水截断与耗尽',()=>{
  const s=play();s.ink=5;drawSegment(s,{x:0,y:0},{x:6,y:8});
  wall(s,300);assert.equal(s.ink,0);assert.equal(s.walls.length,1);
  assert.equal(s.walls[0].b.x,3);assert.equal(s.walls[0].b.y,4);
});
check('穿身拒绝且不扣墨',()=>{
  const s=play();wall(s,560);wall(s,545);
  assert.equal(s.ink,520);assert.equal(s.walls.length,0);
});
check('逐段180步过期，墙消失后继续走',()=>{
  const s=play();wall(s,500);advance(s,60);wall(s,400);
  advance(s,119);assert.equal(s.walls.length,2);assert.equal(s.p.y,516);
  step(s);assert.equal(s.walls.length,1);advance(s,60);
  assert.equal(s.walls.length,0);assert.equal(s.p.y,426);
});
check('斜墙切向滑动，无穿透',()=>{
  const s=play();drawSegment(s,{x:70,y:410},{x:290,y:520});
  advance(s,60);assert.ok(s.p.x<180);
  assert.ok(run('distance')(s.p,sandbox.closest(s.p,s.walls[0]))>=15.99999);
});
check('同帧失败优先',()=>{
  const s=play();s.tick=899;s.p.y=125;step(s);assert.equal(s.state,'FAILED');
});
check('四笔自然通关，终态冻结',()=>{
  const s=play();
  for(const y of [500,470,440,410]){wall(s,y);advance(s,180)}
  advance(s,180);assert.equal(s.state,'CLEARED');assert.equal(s.ink,120);
  step(s);wall(s,120);assert.equal(s.tick,900);assert.equal(s.ink,120);
});
check('模拟缩放触控、切后台、恢复、重试',()=>{
  button.onclick();callback(0);
  const event=x=>({clientX:x,clientY:245,pointerId:1,button:0});
  canvas.onpointerdown(event(70));canvas.onpointermove(event(120));canvas.onpointerup(event(120));
  callback(1000);assert.equal(run('game.ink'),420);
  document.hidden=true;events.visibilitychange();assert.equal(callback,null);
  document.hidden=false;events.visibilitychange();callback(61000);
  assert.equal(run('game.tick'),60);assert.equal(run('game.walls.length'),1);
  callback(74000);assert.equal(run('game.state'),'FAILED');assert.equal(button.hidden,false);
  button.onclick();assert.equal(run('JSON.stringify(game)'),JSON.stringify(play()));
});
if(process.env.PREVIEW){
  for(const state of ['IDLE','BLOCKED','FAILED','CLEARED']){
    run("game=fresh();game.state='"+state+"';render()");
    fs.writeFileSync('/tmp/'+state+'.png',canvas.toBuffer('image/png'));
  }
}
