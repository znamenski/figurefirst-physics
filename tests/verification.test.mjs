import test from "node:test";
import assert from "node:assert/strict";
import { demoProblem, validateProblem } from "../server.mjs";

const topics=["constant_velocity","newton_second","horizontal_launch","inelastic_collision"];

for(const type of topics){
  test(`${type}: 25 deterministic variants pass release verification`,()=>{
    for(let variant=0;variant<25;variant++){
      const p=demoProblem(type,variant);
      p.prompt=p.prompt.replace(/Figure\s+1/i,`Figure ${variant+1}`);
      const report=validateProblem(p);
      assert.equal(report.ok,true,`${p.id}: ${report.issues.join(" ")}`);
    }
  });
}

test("validator rejects an incorrect answer key",()=>{
  const p=demoProblem("horizontal_launch",4);
  p.correctIndex=(p.correctIndex+1)%4;
  const report=validateProblem(p);
  assert.equal(report.ok,false);
  assert.match(report.issues.join(" "),/correctIndex/);
});

test("validator rejects unsupported friction in the current diagram",()=>{
  const p=demoProblem("newton_second",2);
  p.parameters.c=2;
  const report=validateProblem(p);
  assert.equal(report.ok,false);
  assert.match(report.issues.join(" "),/friction/);
});
