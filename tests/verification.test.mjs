import test from 'node:test';
import assert from 'node:assert/strict';
import { demoProblem } from '../server.mjs';

function expected(p){const x=p.parameters;switch(p.template){case'constant_velocity':return(x.b-x.c)/x.a;case'newton_second':return(x.b-x.c)/x.a;case'horizontal_launch':return x.a*Math.sqrt(2*x.b/x.c);case'inelastic_collision':return x.a*x.b/(x.a+x.c)}}
function selected(p){return Number(p.choices[p.correctIndex].match(/-?\d+(?:\.\d+)?/)[0])}

for(const type of ['constant_velocity','newton_second','horizontal_launch','inelastic_collision']){
  test(`${type} has a correct unique answer`,()=>{const p=demoProblem(type);assert.equal(expected(p),selected(p));assert.equal(new Set(p.choices).size,4);assert.equal(p.choices.filter(x=>Number(x.match(/-?\d+(?:\.\d+)?/)[0])===expected(p)).length,1);});
}
