import test from "node:test";
import assert from "node:assert/strict";
import { demoProblem, buildExportFiles, makeZip } from "../server.mjs";

function releaseBatch(){
  const topics=["constant_velocity","newton_second","horizontal_launch","inelastic_collision"];
  return Array.from({length:25},(_,i)=>{
    const p=demoProblem(topics[i%4],i);
    p.prompt=p.prompt.replace(/Figure\s+1/i,`Figure ${i+1}`);
    return p;
  });
}

test("builds a verified 25-question Brightspace bundle",()=>{
  const problems=releaseBatch();
  const figures=problems.map(()=>'<svg viewBox="0 0 10 10" aria-label="test figure"></svg>');
  const files=buildExportFiles(problems,figures);
  const csv=files.find(f=>f.name==="Brightspace_Questions.csv").data.toString("utf8");
  assert.equal((csv.match(/NewQuestion,MC/g)||[]).length,25);
  assert.equal((csv.match(/Option,100/g)||[]).length,25);
  assert.match(csv,/Figure 25/);
  const zip=makeZip(files);
  assert.equal(zip.readUInt32LE(0),0x04034b50);
  assert.equal(zip.readUInt32LE(zip.length-22),0x06054b50);
});

test("export is blocked when a question fails verification",()=>{
  const problems=releaseBatch();
  problems[3].correctIndex=(problems[3].correctIndex+1)%4;
  assert.throws(()=>buildExportFiles(problems,problems.map(()=>"<svg></svg>")),/failed release verification/);
});

test("export requires one synchronized figure per problem",()=>{
  const problems=releaseBatch();
  assert.throws(()=>buildExportFiles(problems,[]),/one synchronized figure/);
});
