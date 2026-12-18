import {test} from "node:test";
import { deepStrictEqual,equal,ok } from "node:assert/strict";
import {spawn,step,type Input} from "./game";
import {Dodge,Fire,Strike,newRun,weak,required} from "./arena";
function start(){return {...spawn(),z:16,fight:newRun()}}
test("standing still and holding fire loses, death freezes the body",()=>{
 const p=start();for(let i=0;i<1000;i++)step(p,[0,0,Fire]);
 equal(p.fight.health,0);const end=structuredClone(p);step(p,[100,0,1]);deepStrictEqual(p,end);
});
test("sweep can be jumped, missed shots consume energy",()=>{
 const p=start();Object.assign(p.fight,{tick:10,charge:8,attack:1});
 for(let i=0;i<9;i++)step(p,[0,0,i?0:Fire|1,100,100]);
 equal(p.fight.health,100);equal(p.fight.hits,0);equal(p.fight.shots,1);ok(p.y>.6);
});
test("evading a hit opens a ranged counter window",()=>{
 const p=start();Object.assign(p.fight,{tick:10,charge:3,attack:0});
 for(let i=0;i<13;i++)step(p,[0,0,i?Strike:Dodge]);
 equal(p.fight.evades,1);equal(p.fight.hits,64);equal(p.fight.health,100);
});
test("all phases, victory and replay agree through the death sequence",()=>{
 const p=start(), replay=start(),moves:Input[]=[];
 const phases=new Set<number>();
 for(let i=0;i<1500&&p.fight.death<95;i++){
  const f=p.fight,w=weak(f);phases.add(f.phase);
  const input:Input=[0,0,f.charge===5?Dodge:f.counter?Strike:Fire,Math.round(w.x/.042),Math.round(w.y/.042)];
  moves.push(input);step(p,input)
 }
 moves.forEach(m=>step(replay,m));
 deepStrictEqual(p,replay);equal(phases.size,3);equal(p.fight.death,95);equal(p.fight.hits,required(1));
});
