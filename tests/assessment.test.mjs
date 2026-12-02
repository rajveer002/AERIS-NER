import test from "node:test";
import assert from "node:assert/strict";
import {assessScenario,scenarioAt} from "../docs/assessment.mjs";
test("explicit simulation only",()=>{for(const mode of ["REAL","OFFLINE",undefined])assert.throws(()=>assessScenario({mode,rain:180,soil:90,move:10}))});
test("bounded and monotonic",()=>{let previous=-1;for(let p=0;p<=100;p++){const v=assessScenario(scenarioAt(p));assert.ok(v.index>=previous&&v.index<=100);previous=v.index;assert.ok(Math.abs(v.index-v.contributions.reduce((n,f)=>n+f.points,0))<1e-10)}});
test("weights and caps",()=>{const r=assessScenario({mode:"SIMULATION",rain:1000,soil:100,move:100});assert.equal(r.index,100);assert.deepEqual(r.contributions.map(x=>x.points),[40,35,25])});
test("invalid inputs rejected",()=>{for(const rain of [NaN,Infinity,null,-1,"1"])assert.throws(()=>assessScenario({mode:"SIMULATION",rain,soil:40,move:0}));assert.throws(()=>assessScenario({mode:"SIMULATION",rain:1,soil:101,move:0}));assert.throws(()=>scenarioAt(NaN))});
test("scenario baseline and peak",()=>{assert.equal(scenarioAt(0).rain,24);assert.equal(scenarioAt(100).rain,180);assert.equal(scenarioAt(100).hours,12);assert.equal(scenarioAt(200).soil,94)});
