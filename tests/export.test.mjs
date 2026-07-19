import test from 'node:test';
import assert from 'node:assert/strict';
import { demoProblem, buildExportFiles, makeZip } from '../server.mjs';

test('builds a 25-question Brightspace CSV and valid ZIP signatures',()=>{
  const topics=['constant_velocity','newton_second','horizontal_launch','inelastic_collision'];
  const problems=Array.from({length:25},(_,i)=>{const p=demoProblem(topics[i%4],i);p.prompt=p.prompt.replace(/Figure\s+1/i,`Figure ${i+1}`);return p;});
  for(const p of problems){
    assert.ok(p.correctIndex>=0,`${p.id} has a correct answer`);
    assert.equal(new Set(p.choices).size,4,`${p.id} has four unique choices`);
    assert.match(p.solution,/\b(?:m|s|kg|N)\b/,`${p.id} solution preserves units`);
  }
  const files=buildExportFiles(problems,problems.map(()=>'<svg viewBox="0 0 10 10"></svg>'));
  const csv=files.find(f=>f.name==='Brightspace_Questions.csv').data.toString('utf8');
  assert.equal((csv.match(/NewQuestion,MC/g)||[]).length,25);
  assert.equal((csv.match(/Option,100/g)||[]).length,25);
  assert.match(csv,/Figure 25/);
  const zip=makeZip(files);
  assert.equal(zip.readUInt32LE(0),0x04034b50);
  assert.equal(zip.readUInt32LE(zip.length-22),0x06054b50);
});
