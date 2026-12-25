// 禁止华为云。检查12个关卡JSON与当前schema字段约束。
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const schema=JSON.parse(fs.readFileSync('docs/LEVEL_SCHEMA.json','utf8'));
const dir='docs/levels';
const files=fs.readdirSync(dir).filter(x=>/^level_.*\.json$/.test(x));
assert.equal(files.length,12,'必须恰好12关');
const errors=[];
for(const file of files){
 const x=JSON.parse(fs.readFileSync(path.join(dir,file),'utf8'));
 for(const k of schema.required) if(!(k in x)) errors.push(file+': missing '+k);
 for(const k of Object.keys(x)) if(!(k in schema.properties)) errors.push(file+': unknown '+k);
 for(const t of x.targets||[]) {
  if(!['handsome','beautiful','distractor'].includes(t.role)) errors.push(file+': invalid target role');
  if(t.x<0||t.x>1||t.y<0||t.y>1) errors.push(file+': target outside bounds');
 }
 if(x.duration<5||x.duration>180) errors.push(file+': duration out of range');
 if(x.ink<20||x.ink>2000) errors.push(file+': ink out of range');
 if(x.speed!==undefined&&(x.speed<40||x.speed>200)) errors.push(file+': speed out of range');
 if(x.wallLifetime!==undefined&&(x.wallLifetime<1||x.wallLifetime>6)) errors.push(file+': wall lifetime out of range');
 if(x._policy!==schema.properties._policy.const) errors.push(file+': cloud policy missing');
}
assert.deepEqual(errors,[]);
console.log('PASS 12 level JSON files');
