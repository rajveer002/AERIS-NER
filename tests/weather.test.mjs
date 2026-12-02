import test from "node:test";import assert from "node:assert/strict";import {summarize} from "../docs/weather.mjs";
const end=3600*100;
function fixture(){return {hourly_units:{time:"unixtime",rain:"mm",temperature_2m:"°C",soil_moisture_0_to_1cm:"m³/m³"},hourly:{time:Array.from({length:73},(_,i)=>end+(i-71)*3600),rain:Array(73).fill(1),temperature_2m:Array(73).fill(20),soil_moisture_0_to_1cm:Array(73).fill(.3)}}}
test("completed hour only; no future rain",()=>{const f=fixture();f.hourly.rain[72]=500;const v=summarize(f,end+100);assert.equal(v.rain24,24);assert.equal(v.rain72,72);assert.equal(v.soil,.3)});
test("missing rain is not zero",()=>{const f=fixture();f.hourly.rain[70]=null;assert.equal(summarize(f,end).rain24,null)});
test("missing timestamp breaks accumulation",()=>{const f=fixture();f.hourly.time[60]++;assert.equal(summarize(f,end).rain72,null)});
test("bad units rejected",()=>{const f=fixture();f.hourly_units.rain="inch";assert.throws(()=>summarize(f,end))});
test("no current hour rejected",()=>assert.throws(()=>summarize(fixture(),end+7200)));
