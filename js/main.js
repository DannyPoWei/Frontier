"use strict";
/* ===== main.js：啟動與主迴圈 ===== */
applyMode();showLocalSave();
let last=0,lastHud=0;
function frame(ts){
  const dt=Math.min(.05,(ts-last)/1000||0);last=ts;
  if(me){if(bt&&bt.ph!="wait")push();else{update(dt);draw(ts)}if(ts-lastHud>150){lastHud=ts;hud()}}
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
