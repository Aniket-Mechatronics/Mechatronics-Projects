(() => {
"use strict";
const canvas=document.getElementById("show"),ctx=canvas.getContext("2d",{alpha:false});
const welcome=document.getElementById("welcome"),fileInput=document.getElementById("fileInput");
const welcomeName=document.getElementById("welcomeName"),controls=document.getElementById("controls");
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),rand=(a,b)=>a+Math.random()*(b-a);
const smooth=x=>{x=clamp(x,0,1);return x*x*x*(x*(x*6-15)+10)};
let W=0,H=0,DPR=1, skyline=null, photo=null, portrait=[], launch=[], globe=[], fireworks=[];
let nameText=localStorage.getItem("droneName")||new URLSearchParams(location.search).get("name")||"";
let start=performance.now(),soundOn=localStorage.getItem("droneSound")==="on",audio=null,lastMove=performance.now(),showControls=true;
welcomeName.value=nameText;
function resize(){W=innerWidth;H=innerHeight;DPR=Math.min(devicePixelRatio||1,2);canvas.width=Math.round(W*DPR);canvas.height=Math.round(H*DPR);ctx.setTransform(DPR,0,0,DPR,0,0);buildSkyline();if(photo)buildPortrait();}
addEventListener("resize",resize);
function buildSkyline(){
  skyline=document.createElement("canvas");skyline.width=Math.ceil(W);skyline.height=Math.ceil(H);
  const c=skyline.getContext("2d"),horizon=H*.965,scale=clamp(W/1100,.45,1);
  const glow=c.createLinearGradient(0,H*.8,0,horizon);glow.addColorStop(0,"rgba(70,35,90,0)");glow.addColorStop(1,"rgba(90,45,80,.45)");c.fillStyle=glow;c.fillRect(0,H*.8,W,H*.165);
  let x=0;while(x<W){const bw=(18+Math.random()*55)*scale,bh=H*(.03+Math.random()**2*(W>H?.10:.07));c.fillStyle="#030306";c.fillRect(x,horizon-bh,bw,bh);
    if(Math.random()<.12){c.fillRect(x+bw*.5-1,horizon-bh-H*.025,2,H*.025);}
    for(let wx=x+4;wx<x+bw-2;wx+=6)for(let wy=horizon-bh+4;wy<horizon-3;wy+=7)if(Math.random()<.06){c.fillStyle=`rgba(255,${Math.round(rand(190,240))},120,${rand(.25,.6)})`;c.fillRect(wx,wy,2,2);}
    x+=bw+1;
  }c.fillStyle="#000";c.fillRect(0,horizon,W,H-horizon);
}
function addFirework(){
  if(!photo)return;
  const target={x:rand(W*.04,W*.96),y:rand(H*.08,H*.78)};
  const p=photo.layout;if(p){for(let i=0;i<30;i++){if(!(target.x>p.x-p.w*.65&&target.x<p.x+p.w*1.65&&target.y>p.y-p.h*.2&&target.y<p.y+p.h*1.1))break;target.x=rand(W*.04,W*.96);target.y=rand(H*.08,H*.78);}}
  fireworks.push({x:rand(W*.05,W*.95),y:H*.97,tx:target.x,ty:target.y,t:0,flight:rand(.9,1.5),sparks:null});
}
function drawFireworks(dt){
  if(Math.random()<dt*(.55+(showTime()>6&&showTime()<20?1.7:0)))addFirework();
  const t=showTime();
  for(let i=fireworks.length-1;i>=0;i--){let f=fireworks[i];f.t+=dt;
    if(!f.sparks){let q=clamp(f.t/f.flight,0,1);let x=f.x+(f.tx-f.x)*(1-(1-q)**2),y=f.y+(f.ty-f.y)*(1-(1-q)**2);
      ctx.strokeStyle="rgba(255,220,180,.8)";ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(x,y+10);ctx.lineTo(x,y);ctx.stroke();
      if(f.t>=f.flight){f.sparks=[];let n=Math.round(rand(110,190));for(let j=0;j<n;j++){let a=Math.random()*Math.PI*2,s=rand(.2,.32)*Math.min(W,H),life=rand(1.3,2.2),willow=Math.random()<.18;f.sparks.push({x:f.tx,y:f.ty,vx:Math.cos(a)*s,vy:Math.sin(a)*s,life,max:willow?rand(2.6,3.6):life,willow,h:rand(0,360)});}f.burst=0;}
    }else{f.burst+=dt;for(const s of f.sparks){s.life-=dt;s.vy+=H*.09*dt;s.vx*=Math.exp(-1.1*dt);s.vy*=Math.exp(-1.1*dt);s.x+=s.vx*dt;s.y+=s.vy*dt;if(s.life>0){ctx.globalAlpha=Math.pow(clamp(s.life/s.max,0,1),1.5);ctx.strokeStyle=s.willow?"rgb(255,200,120)":`hsl(${s.h},100%,64%)`;ctx.lineWidth=1.8;ctx.beginPath();ctx.moveTo(s.x-s.vx*.07,s.y-s.vy*.07);ctx.lineTo(s.x,s.y);ctx.stroke();}}ctx.globalAlpha=1;if(f.burst<.6){let g=ctx.createRadialGradient(f.tx,f.ty,0,f.tx,f.ty,Math.min(W,H)*.32);g.addColorStop(0,`rgba(255,220,180,${.22*(1-f.burst/.6)})`);g.addColorStop(1,"rgba(255,220,180,0)");ctx.fillStyle=g;ctx.fillRect(f.tx-Math.min(W,H)*.32,f.ty-Math.min(W,H)*.32,Math.min(W,H)*.64,Math.min(W,H)*.64);}}
    if(f.sparks&&f.sparks.every(s=>s.life<=0))fireworks.splice(i,1);
  }ctx.globalAlpha=1;
}
function showTime(){return ((performance.now()-start)/1000)%27;}
function buildPortrait(){
  if(!photo)return;const sw=360,sh=Math.round(sw*photo.height/photo.width);
  const small=document.createElement("canvas");small.width=sw;small.height=sh;const sc=small.getContext("2d",{willReadFrequently:true});sc.drawImage(photo,0,0,sw,sh);
  const data=sc.getImageData(0,0,sw,sh),px=data.data;
  // A practical foreground mask: compare pixels with the average colour sampled around the image edges.
  let samples=[];for(let x=0;x<sw;x+=3){for(let y=0;y<Math.min(sh*.62,Math.max(3,sh));y+=Math.max(1,Math.floor(sh*.02)))samples.push((y*sw+x)*4);}
  for(let y=0;y<sh*.62;y+=3)for(const x of [0,1,2,sw-3,sw-2,sw-1])samples.push((Math.floor(y)*sw+x)*4);
  let avg=[0,0,0];for(const i of samples){avg[0]+=px[i];avg[1]+=px[i+1];avg[2]+=px[i+2];}avg=avg.map(v=>v/Math.max(1,samples.length));
  const dist=(i)=>Math.hypot(px[i]-avg[0],px[i+1]-avg[1],px[i+2]-avg[2]);
  let mask=new Uint8Array(sw*sh),kept=0;for(let p=0;p<mask.length;p++){let i=p*4;let d=dist(i);mask[p]=(px[i+3]>127&&d>34)?1:0;kept+=mask[p];}
  // If the edge-colour estimate cannot isolate a subject, use a soft oval rather than erasing the person.
  if(kept<mask.length*.05||kept>mask.length*.92){for(let y=0;y<sh;y++)for(let x=0;x<sw;x++){let nx=(x-sw*.5)/(sw*.48),ny=(y-sh*.48)/(sh*.52);mask[y*sw+x]=(nx*nx+ny*ny<1)?1:0;}}
  // Find the subject bounds and use a head-and-shoulders crop.
  let minX=sw,minY=sh,maxX=0,maxY=0;for(let y=0;y<sh;y++)for(let x=0;x<sw;x++)if(mask[y*sw+x]){minX=Math.min(minX,x);maxX=Math.max(maxX,x);minY=Math.min(minY,y);maxY=Math.max(maxY,y);}
  if(maxX<=minX||maxY<=minY){minX=sw*.15;maxX=sw*.85;minY=sh*.05;maxY=sh*.95;}
  let faceX=(minX+maxX)/2,faceY=minY+(maxY-minY)*.28,faceW=(maxX-minX)*.48,faceH=faceW*1.32;
  const area=document.createElement("canvas");area.width=sw;area.height=sh;const ac=area.getContext("2d");ac.putImageData(data,0,0);
  let points=[],sp=Math.max(5,Math.sqrt(((maxX-minX)*(maxY-minY))*.42*1.0/1900));
  // Sample a hexagonal field. Dots are real vector circles, never a scaled portrait bitmap.
  for(let y=Math.max(0,minY);y<Math.min(sh,maxY);y+=sp*.866){let row=Math.round(y/(sp*.866));for(let x=Math.max(0,minX)+(row%2)*sp/2;x<Math.min(sw,maxX);x+=sp){
    let ix=Math.round(x),iy=Math.round(y),i=(iy*sw+ix)*4;if(!mask[iy*sw+ix])continue;
    const r=px[i],g=px[i+1],b=px[i+2],L=(.299*r+.587*g+.114*b)/255;
    let inFace=((x-faceX)/(faceW*.62))**2+((y-faceY)/(faceH*.62))**2<1;
    let skin=Math.hypot(r-avg[0],g-avg[1],b-avg[2])>0; // foreground points retain their sampled colour.
    let bright=clamp((L-.08)/.82,0,1);let tint=[r*1.25+35,g*1.25+25,b*1.25+30];let m=Math.max(...tint,1);tint=tint.map(v=>Math.round(clamp(v/m*255*(.55+.45*bright),0,255)));
    points.push({x,y,c:`rgb(${tint.join(",")})`,face:inFace,bright});
  }}
  const horizon=H*.965,textH=nameText?Math.min(H*.06,W*.1):0,gap=nameText?H*.02:0,room=horizon-H*(W>H?.14:.11);
  const bw=maxX-minX,bh=maxY-minY,scale=Math.min(W*.9/bw,(room-textH-gap)/bh),pw=bw*scale,ph=bh*scale;
  const top=Math.max(H*.025,W>H?room-ph-H*.04:(room-ph-gap-textH)*.45);
  const ox=(W-pw)/2-minX*scale,oy=top-minY*scale;
  photo.points=points;photo.scale=scale;photo.layout={x:(W-pw)/2,y:top,w:pw,h:ph};photo.nameY=top+ph+gap+textH*.8;photo.sp=sp*scale;
  portrait=points.map(p=>({...p,tx:ox+p.x*scale,ty:oy+p.y*scale}));
  // Create a simple rotating globe target for the same drones.
  globe=portrait.map((p,i)=>{let n=portrait.length,y=1-2*(i+.5)/n,r=Math.sqrt(1-y*y),a=i*Math.PI*(3-Math.sqrt(5));return {x:Math.cos(a)*r,y,z:Math.sin(a)*r};});
  launch=portrait.map((p,i)=>({x:W*.06+(i%Math.max(1,Math.ceil(portrait.length/10)))/Math.max(1,Math.ceil(portrait.length/10))*.88*W,y:H*.975+Math.floor(i/Math.max(1,Math.ceil(portrait.length/10)))*H*.0016,d:Math.random()*.22}));
}
function drawName(){
  if(!nameText||!photo)return;ctx.save();ctx.textAlign="center";ctx.font=`600 ${Math.min(H*.045,W*.065)}px ui-monospace,monospace`;ctx.letterSpacing="0.18em";ctx.fillStyle="#ffc48c";ctx.shadowColor="#ffc48c";ctx.shadowBlur=0;ctx.fillText(nameText.toUpperCase().slice(0,24),W/2,photo.nameY);ctx.restore();
}
function frame(now){
  let dt=Math.min(.04,(now-(frame.last||now))/1000);frame.last=now;
  const t=showTime();ctx.fillStyle=ctx.createLinearGradient(0,0,0,H*.965);let sky=ctx.createLinearGradient(0,0,0,H*.965);sky.addColorStop(0,"#010207");sky.addColorStop(1,"#0a0b1a");ctx.fillStyle=sky;ctx.fillRect(0,0,W,H);
  drawFireworks(dt);
  if(photo&&portrait.length){
    const phase=t<1.2?0:t<4?1:t<4.8?2:t<8.3?3:t<19.3?4:t<22.8?5:6;
    let q=phase===0?0:phase===1?smooth((t-1.2)/2.8):phase===2?1:phase===3?1-smooth((t-4.8)/3.5):phase===4?0:phase===5?smooth((t-19.3)/3.5):1;
    const toFace=phase<=2?0:phase<=4?1:phase===5?1:0;
    const globeRot=2*Math.PI*(smooth((t-1.5)/6.5)+smooth((t-19.6)/6.5));
    const layout=photo.layout,blockH=layout.h+(nameText?H*.08:0),cx=W/2,cy=layout.y+blockH*.47,rad=.4*Math.min(layout.w,blockH);
    for(let i=0;i<portrait.length;i++){const p=portrait[i],g=globe[i],l=launch[i];let gx=Math.cos(globeRot)*g.x+Math.sin(globeRot)*g.z,gz=-Math.sin(globeRot)*g.x+Math.cos(globeRot)*g.z;let persp=1/(1.6-gz*.5);let tx=cx+gx*rad*1.25*persp,ty=cy+g.y*rad*1.25*persp;
      let x,y,a=1;if(t<1.2){x=l.x;y=l.y;a=.5*smooth((t-l.d*2.5)/.5);}else if(t<4){let u=smooth((t-1.2-l.d*.35)/(2.8*(1-l.d)));x=l.x+(tx-l.x)*u;y=l.y+(ty-l.y)*u;}else if(t<4.8){x=tx;y=ty;}else if(t<8.3){let u=smooth((t-4.8-l.d*.35)/(3.5*(1-l.d)));x=tx+(p.tx-tx)*u;y=ty+(p.ty-ty)*u;}else if(t<19.3){x=p.tx;y=p.ty;}else if(t<22.8){let u=smooth((t-19.3-l.d*.35)/(3.5*(1-l.d)));x=p.tx+(tx-p.tx)*u;y=p.ty+(ty-p.ty)*u;}else{let u=smooth((t-22.8-l.d*.35)/(3.4*(1-l.d)));x=tx+(l.x-tx)*u;y=ty+(l.y-ty)*u;a=1-smooth((t-26)/1);}
      if(t>=8.3&&t<19.3){let breath=1+.007*Math.sin(2*Math.PI*t/4.8);x=cx+(x-cx)*breath;y=cy+(y-cy)*breath-layout.h*.003;}
      if(phase===2||phase===1||phase===5||phase===6)a*=.35+.65*(gz+1)/2;
      if(a>.015){let r=Math.max(1.4,photo.sp*.2);ctx.globalAlpha=a;ctx.fillStyle=p.c;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();ctx.fillStyle="rgba(255,255,255,.7)";ctx.beginPath();ctx.arc(x,y,r*.58,0,Math.PI*2);ctx.fill();}
    }ctx.globalAlpha=1;if(t>=8.3&&t<19.3||t>=4.8&&t<19.3)drawName();
    if(t>=4.8&&t<19.3)welcome.style.display="none";else if(t<8.3)welcome.style.display="none";
  }
  ctx.drawImage(skyline,0,0);requestAnimationFrame(frame);
}
function loadPhoto(src){
  const img=new Image();img.onload=()=>{photo=img;buildPortrait();welcome.style.display="none";start=performance.now()-4800;};img.onerror=()=>alert("That image could not be opened. Please choose another photo.");img.src=src;
}
function choose(){fileInput.click();}
fileInput.addEventListener("change",e=>{const f=e.target.files[0];if(f){const r=new FileReader();r.onload=()=>loadPhoto(r.result);r.readAsDataURL(f);}});
document.getElementById("choosePhoto").addEventListener("click",()=>{nameText=welcomeName.value.trim();localStorage.setItem("droneName",nameText);choose();});
controls.addEventListener("click",e=>{const b=e.target.closest("button");if(!b)return;const a=b.dataset.action;if(a==="photo")choose();if(a==="replay")start=performance.now();if(a==="name"){nameText=prompt("Name to write in drones (leave empty for none):",nameText)||"";nameText=nameText.toUpperCase().slice(0,24);localStorage.setItem("droneName",nameText);if(photo)buildPortrait();}if(a==="sound")toggleSound();if(a==="save")saveFrame();});
function toggleSound(){soundOn=!soundOn;localStorage.setItem("droneSound",soundOn?"on":"off");if(soundOn){audio=audio||new (window.AudioContext||window.webkitAudioContext)();audio.resume();}controls.querySelector('[data-action="sound"]').title=`Sound ${soundOn?"on":"off"} (M)`;}
function saveFrame(){if(!photo){alert("Choose a photo first.");return;}const old=start;start=performance.now()-14000;setTimeout(()=>{const a=document.createElement("a");a.download=`${(nameText||"portrait").toLowerCase().replace(/[^a-z0-9-]+/g,"-")}-drone-show.png`;a.href=canvas.toDataURL("image/png");a.click();start=old;},80);}
addEventListener("keydown",e=>{if(e.target.matches("input"))return;const k=e.key.toLowerCase();if(k==="u")choose();if(k==="n")controls.querySelector('[data-action="name"]').click();if(k==="r")start=performance.now();if(k==="s")saveFrame();if(k==="m")toggleSound();});
addEventListener("pointermove",()=>{lastMove=performance.now();controls.classList.remove("hidden");});
setInterval(()=>{if(performance.now()-lastMove>2800)controls.classList.add("hidden");},500);
addEventListener("dragover",e=>{e.preventDefault();document.body.classList.add("dragging");});addEventListener("dragleave",()=>document.body.classList.remove("dragging"));addEventListener("drop",e=>{e.preventDefault();document.body.classList.remove("dragging");const f=e.dataTransfer.files[0];if(f&&f.type.startsWith("image/")){const r=new FileReader();r.onload=()=>loadPhoto(r.result);r.readAsDataURL(f);}});
const params=new URLSearchParams(location.search);if(params.has("photo"))loadPhoto(params.get("photo"));else if(window.PHOTO_SRC)loadPhoto(window.PHOTO_SRC);
resize();requestAnimationFrame(frame);
})();