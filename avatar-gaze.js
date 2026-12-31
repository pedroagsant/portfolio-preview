/* AvatarGaze: adaptação do componente autoral do portfólio, sem React/Framer.
 * O PNG original é a única fonte de pixels; somente as duas aberturas dos
 * olhos recebem a camada de canvas. A imagem estática permanece como fallback.
 */
(() => {
  "use strict";
  const image = document.getElementById("avatar-image");
  const canvas = document.getElementById("avatar-eyes");
  if (!image || !canvas) return;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const W = 1334, H = 1179;
  const eyes = [
    {x:597,y:367,w:70,h:25,polygon:[[599,379],[608,374],[617,370],[628,369],[641,369],[653,372],[661,378],[666,385],[653,389],[638,390],[623,389],[610,386],[602,382]]},
    {x:722,y:375,w:62,h:29,polygon:[[724,390],[733,383],[741,379],[754,378],[767,380],[775,385],[781,391],[778,397],[770,401],[758,402],[743,402],[732,399],[725,394]]}
  ];
  const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));
  function eyeBand(eye,x) {
    const hits=[];
    for(let i=0;i<eye.polygon.length;i++){
      const a=eye.polygon[i],b=eye.polygon[(i+1)%eye.polygon.length];
      if((a[0]<=x&&x<b[0])||(b[0]<=x&&x<a[0])) hits.push(a[1]+(b[1]-a[1])*(x-a[0])/(b[0]-a[0]));
    }
    return hits.length>=2 ? [Math.min(...hits), Math.max(...hits)] : null;
  }
  const fine = window.matchMedia("(any-hover: hover) and (any-pointer: fine)");
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  const wide = window.matchMedia("(min-width: 768px)");
  let ready=false, raf=0, dx=0,dy=0,tx=0,ty=0;
  let visible=false, blinkStart=-1, blinkCount=0, blinkTimer;
  ctx.imageSmoothingEnabled=false;
  const allowed=()=>ready&&visible&&fine.matches&&wide.matches&&!reduced.matches&&!document.hidden;
  function clear() {
    for(const eye of eyes) ctx.clearRect(eye.x-2,eye.y-2,eye.w+4,eye.h+4);
  }
  function render(lid) {
    clear();
    if(!ready || (lid<.01&&Math.abs(dx)<.08&&Math.abs(dy)<.08)) return;
    for(const eye of eyes) {
      ctx.save();
      ctx.beginPath();
      eye.polygon.forEach((p,i)=>i?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]));
      ctx.closePath();ctx.clip();
      ctx.drawImage(image,eye.x,eye.y,eye.w,eye.h,eye.x,eye.y,eye.w,eye.h);
      const y=eye.y-3,h=eye.h+6;
      const weight=i=>Math.sin(Math.PI*clamp(i/eye.w,0,1));
      for(let i=0;i<eye.w;i++){
        const a=weight(i),b=weight(i+1);
        const dest=eye.x+i+dx*a,destEnd=eye.x+i+1+dx*b;
        ctx.drawImage(image,eye.x+i,y,1,h,dest,y+dy*a,Math.max(.7,destEnd-dest+.35),h);
      }
      if(lid>.01){
        for(let i=0;i<eye.w;i++){
          const x=eye.x+i,band=eyeBand(eye,x+.5);
          if(!band)continue;
          const top=Math.floor(band[0]),bottom=Math.ceil(band[1]),height=bottom-top;
          if(height<2)continue;
          const upper=Math.round(height*.69*lid),lower=Math.round(height*.31*lid);
          if(upper>0)ctx.drawImage(image,x,Math.max(0,top-5),1,4,x,top,1,upper);
          if(lower>0)ctx.drawImage(image,x,bottom+1,1,3,x,bottom-lower,1,lower);
          const remaining=Math.max(1,height-upper-lower);
          ctx.drawImage(image,x,top,1,height,x,top+upper,1,remaining);
        }
      }
      ctx.restore();
    }
  }
  function cancelBlink(){
    if(blinkTimer!==undefined){clearTimeout(blinkTimer);blinkTimer=undefined;}
    blinkStart=-1;
  }
  function scheduleBlink(){
    if(!allowed()||blinkCount>=2||blinkTimer!==undefined||blinkStart>=0)return;
    blinkTimer=setTimeout(()=>{
      blinkTimer=undefined;
      if(!allowed())return;
      blinkStart=performance.now();blinkCount++;queue();
    },blinkCount===0?2800:8800);
  }
  function tick(now){
    raf=0;
    if(!allowed()){pause();return;}
    dx+=(tx-dx)*.18;dy+=(ty-dy)*.18;
    if(Math.abs(tx-dx)+Math.abs(ty-dy)<.08){dx=tx;dy=ty;}
    let lid=0;
    if(blinkStart>=0){
      const elapsed=now-blinkStart;
      if(elapsed>=176){blinkStart=-1;scheduleBlink();}
      else if(elapsed<72)lid=Math.sin((elapsed/72)*Math.PI/2);
      else lid=Math.cos(((elapsed-72)/104)*Math.PI/2);
    }
    render(lid);
    if(blinkStart>=0||Math.abs(tx-dx)+Math.abs(ty-dy)>.01)raf=requestAnimationFrame(tick);
  }
  function queue(){if(!raf)raf=requestAnimationFrame(tick);}
  function reset(){tx=0;ty=0;if(allowed())queue();else pause();}
  function pause(){
    cancelBlink();
    if(raf)cancelAnimationFrame(raf);
    raf=0;dx=dy=tx=ty=0;clear();
  }
  function move(ev){
    if(!allowed()||ev.pointerType!=="mouse")return;
    const r=canvas.getBoundingClientRect();
    if(r.bottom<0||r.top>innerHeight||r.width<20){reset();return;}
    const px=r.left+r.width*(690/W),py=r.top+r.height*(385/H);
    tx=9*Math.tanh((ev.clientX-px)/Math.max(72,r.width*.48));
    ty=2.5*Math.tanh((ev.clientY-py)/Math.max(65,r.height*.45));
    queue();
  }
  function update(){if(!allowed())pause();else scheduleBlink();}
  if("IntersectionObserver" in window){
    new IntersectionObserver(entries=>{
      visible=entries.some(e=>e.isIntersecting&&e.intersectionRatio>.12);update();
    },{threshold:[0,.15,.4]}).observe(canvas);
  }else visible=true;
  function imageReady(){ready=image.naturalWidth===W&&image.naturalHeight===H;update();}
  if(image.complete)imageReady();
  else {
    image.addEventListener("load",imageReady,{once:true});
    image.addEventListener("error",()=>{ready=false;pause();},{once:true});
  }
  window.addEventListener("pointermove",move,{passive:true});
  window.addEventListener("blur",pause);
  window.addEventListener("focus",update);
  document.addEventListener("visibilitychange",update);
  document.documentElement.addEventListener("pointerleave",reset);
  for(const query of [fine,reduced,wide])query.addEventListener("change",update);
})();
