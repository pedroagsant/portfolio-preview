(() => {
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  // Reveal each group once. Keep the existing line breaks and accent markup.
  if (!motion.matches && "IntersectionObserver" in window && "animate" in Element.prototype) {
    const active = new Set();
    const soft = "cubic-bezier(.24,.64,.26,1)";
    const original = "cubic-bezier(.2,.7,.15,1)";
    function reveal(el, y, opacity, delay=0, duration=480, easing=soft) {
      const animation = el.animate([
        { opacity, transform: "translateY(" + y + "px)" },
        { opacity: 1, transform: "none" }
      ], { duration, delay, easing, fill: "backwards" });
      active.add(animation);
      animation.onfinish = animation.oncancel = () => active.delete(animation);
    }

    function titleLines(title) {
      let line;
      let index = 0;
      for (const node of [...title.childNodes]) {
        if (node.nodeName === "BR") {
          line = null;
          continue;
        }
        if (!line) {
          line = document.createElement("span");
          title.insertBefore(line, node);
          reveal(line, 0, .24, index++ * 85);
        }
        line.append(node);
      }
    }

    // Only reading progress can start these entrances. No idle or load timer.
    const waiting = new Map();
    function queue(el, run, opacity) {
      waiting.set(el, {run, opacity: el.style.opacity});
      el.style.opacity = opacity;
    }
    function release(el, play) {
      const item = waiting.get(el);
      if (!item) return;
      waiting.delete(el);
      el.style.opacity = item.opacity;
      if (play && !motion.matches) item.run(el);
    }
    let tick = 0;
    function measure() {
      tick = 0;
      if (!waiting.size || document.hidden || !innerHeight) return;
      const max = document.documentElement.scrollHeight - innerHeight;
      const bottom = scrollY >= max - 2;
      if (max > 2 && !bottom && scrollY < 48 && !location.hash) return;
      const ready = [];
      for (const el of waiting.keys()) {
        const r = el.getBoundingClientRect();
        if (!r.height) continue;
        if (bottom || r.top <= innerHeight * .66) ready.push([el, r.bottom > 0]);
      }
      ready.forEach(([el, play]) => release(el, play));
    }
    function observeReading() {
      if (!tick && waiting.size) tick = requestAnimationFrame(measure);
    }
    for (const event of ['scroll','resize','pageshow','hashchange'])
      window.addEventListener(event, observeReading, {passive:true});
    document.addEventListener('visibilitychange', observeReading);
    document.addEventListener('focusin', e => {
      for (const el of waiting.keys()) if (e.target.contains(el) || el.contains(e.target)) release(el, false);
    });
    motion.addEventListener('change', () => {
      if (motion.matches) for (const el of waiting.keys()) release(el, false);
    });

    for (const selector of ['#cases-title', '.case-cover', '.case-copy', '#trajectory-title', '.trajectory-copy > p']) {
      document.querySelectorAll(selector).forEach(el => {
        const cover = el.matches('.case-cover');
        const opacity = cover ? .66 : .55;
        queue(el, target => reveal(target, cover ? 5 : 8, opacity, 0, 640), opacity);
      });
    }
    observeReading();
    const groups = [
      [".role", el => reveal(el, 0, .64, 0, 320)],
      ["#hero-title", titleLines],
      [".hero-copy .description", el => reveal(el, 3, .22, 230, 420)],
      [".contact-intro, .contact-channels", el => reveal(el, el.matches(".contact-intro") ? 3 : 0, .4, el.matches(".contact-intro") ? 0 : 115, 360)],
      [".avatar", el => reveal(el, 22, .001, 0, 480, original)],

      ["#experience-title", el => reveal(el, 3, .3, 0, 520)],
      [".experience-row", el => reveal(el, 3, .35, 0, 400)]
    ];
    const entrance = new IntersectionObserver(entries => {
      for (const {target, isIntersecting} of entries) {
        if (!isIntersecting) continue;
        entrance.unobserve(target);
        if (!motion.matches) groups.find(([selector]) => target.matches(selector))?.[1](target);
      }
    }, {threshold: .12});
    for (const [selector] of groups) {
      document.querySelectorAll(selector).forEach(el => entrance.observe(el));
    }
    motion.addEventListener("change", () => {
      if (motion.matches) {
        entrance.disconnect();
        active.forEach(animation => animation.cancel());
      }
    });
  }

  const metrics=[...document.querySelectorAll(".metric[data-count]")];
  if(!motion.matches&&"IntersectionObserver" in window){
    const io=new IntersectionObserver((entries)=>{
      for(const entry of entries){
        if(!entry.isIntersecting)continue;
        const el=entry.target, value=el.querySelector(".metric-value");
        io.unobserve(el);
        const goal=Number(el.dataset.count),suffix=el.dataset.suffix||"";
        let start=null;
        const animate=t=>{
          if(start===null)start=t;
          const p=motion.matches?1:Math.min(1,(t-start)/480);
          value.textContent=Math.round(goal*(1-Math.pow(1-p,3)))+suffix;
          if(p<1)requestAnimationFrame(animate);
        };
        requestAnimationFrame(animate);
      }
    },{threshold:.01});
    metrics.forEach(el=>{
      el.querySelector(".metric-value").textContent="0"+(el.dataset.suffix||"");io.observe(el)
    });
    motion.addEventListener("change",e=>{
      if(e.matches){io.disconnect();metrics.forEach(el=>el.querySelector(".metric-value").textContent=el.dataset.count+(el.dataset.suffix||""))}
    });
  }
})();

(()=>{
const $=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)],names=all('.legend button'),spans=all('.trajectory-copy p span'),tones=['#6391a9','#9383b4','#c18b57'],wash=['#ddecf4','#ece6f6','#f6e7d9'],ink=['#466b82','#655d7e','#875f41'],red=matchMedia('(prefers-reduced-motion: reduce)');
names.forEach((b,i)=>{for(const el of [b,spans[i]]){el.style.setProperty('--tone',tones[i]);el.style.setProperty('--wash',wash[i])}})
const slabs=all('.slab'),hits=all('.target');
let pin=-1,sel=-1,raf,pose=[0,0,0,0,0,0],origin,goal,started,delays,duration,curve;
function draw(v){
 const dy=v.slice(0,3).map(x=>x*1264/640);
 slabs.forEach((g,i)=>{g.setAttribute('transform','translate(0 '+dy[i]+')');g.style.opacity=1+Math.min(0,v[i+3])*.20});
 $('#links').setAttribute('d',[18,743].map(x=>'M'+x+' '+(211+dy[2])+'V'+(679+dy[0])).join(''));
 $('#axis').setAttribute('d','M380 '+(29+dy[2])+'V'+(870+dy[0]));
}
const colors=["#265f80","#745299","#985722"];
const fx=[[],[],[]], NS='http://www.w3.org/2000/svg';
function make(parent,tag,attrs){
 let e=document.createElementNS(NS,tag);for(let k in attrs)e.setAttribute(k,attrs[k]);parent.append(e);return e;
}
function trace(i,parent,path,delay,span,width){
 let e=make(parent,'path',{d:path,fill:'none',stroke:colors[i],'stroke-width':width,'stroke-linecap':'round','stroke-linejoin':'round',pathLength:1,'stroke-dasharray':'1 1',opacity:0});
 fx[i].push({e,delay,span,v:1,line:true});
}
function mark(i,parent,node,delay,span,attrs){
 let e=node.cloneNode(false);e.removeAttribute('id');parent.append(e);
 for(let k in attrs)e.setAttribute(k,attrs[k]);e.setAttribute('opacity',0);
 fx[i].push({e,delay,span,v:2});
}
const net=$('#Rede'),people=$('#Vinculos');
trace(0,net,'M105 672H218V701H327V706H443V656',0,.8,5);
trace(1,people,'M190 462C222 533 300 407 352 441S465 345 535 417',0,.65,4.2);
trace(1,people,'M505 469Q460 442 418 497',.51,.29,4.2);
const desk=$('#Desktop'),tiles=Array.from(desk.querySelectorAll('rect'));
let photo=make(desk,'rect',{x:19,y:36,width:196,height:84,opacity:0,fill:colors[2],'fill-opacity':.22,stroke:colors[2],'stroke-width':4});
fx[2].push({e:photo,v:2,delay:0,span:.40});
[1,2,3,4].forEach((idx,j)=>mark(2,desk,tiles[idx],.19+j*.10,.35,{fill:colors[2],stroke:colors[2],'stroke-width':2}));
const sat=n=>Math.max(0,Math.min(n,1)),smooth=n=>sat(n)**2*(3-2*sat(n));
function internal(ms,which=sel===2?2:1,layer=sel){
 let t=(ms-325)/1150;
 fx.forEach((list,i)=>list.forEach(({e,v,delay,span,line})=>{
  const u=(t-delay)/span;
  let a=i===layer&&which===v&&!red.matches?smooth(u*4)*(line?1-smooth((t-.8)/.2):1-smooth((u-.52)/.48)):0;
  if(line&&a>0)e.setAttribute('stroke-dashoffset',1-smooth(u));
  e.setAttribute('opacity',a*.91)
 }))
}
function frame(t){
 let done=true;
 pose=origin.map((x,i)=>{let u=Math.max(0,Math.min(1,(t-started-delays[i])/duration));if(u<1)done=false;let f=[u,u*u*(3-2*u),1-(1-u)**3][curve];return x+(goal[i]-x)*f});
 draw(pose);internal(t-started);if(!done||(sel>=0&&t-started<1475))raf=requestAnimationFrame(frame);
}
function activate(i){
 if(i===sel)return;
 sel=i;
 const distance=i>=0&&!red.matches?20:0;
 const shifts=i===0?[.7,-.3,-.3]:i===1?[1,0,-1]:[.3,.3,-.7];
 goal=[...shifts.map(s=>s*distance),...names.map((_,j)=>i<0?0:i===j?1:-1.9)];
 cancelAnimationFrame(raf);origin=pose.slice();started=performance.now();duration=580;curve=2;
 delays=goal.map(()=>0);
 if(red.matches){pose=goal;draw(goal);internal(0)}else frame(started);
 names.forEach((b,j)=>{b.classList.toggle('on',i===j);spans[j].classList.toggle('on',i===j)});
}
function lock(j){
 pin=j;names.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===j)));activate(j)
}
function clear(){lock(-1)}
names.forEach((b,i)=>{
 for(const t of [b,hits[i]]){
 t.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse'&&pin<0)activate(i)});
 t.addEventListener('pointerleave',e=>{if(e.pointerType==='mouse'&&pin<0&&sel===i&&!hits.includes(e.relatedTarget))activate(-1)});
 t.addEventListener('click',()=>lock(pin===i?-1:i))
 }
 b.addEventListener('focus',()=>{if(pin<0&&b.matches(':focus-visible'))activate(i)});
 b.addEventListener('blur',()=>{if(pin<0&&sel===i)activate(-1)});
});
document.addEventListener('keydown',e=>{if(e.key==='Escape')clear()});
document.addEventListener('pointerdown',e=>{if(pin>=0&&!e.target.closest('#systems-layers'))clear()});
red.addEventListener('change',()=>{cancelAnimationFrame(raf);sel=-2;clear()});
draw(pose);clear();
const art=$('#systems-layers'),legend=art.querySelector('.legend'),play=$('#cycle-control');
let seen=false,showing=false,cueFrame=0,delayID=0;
const line=make(art.querySelector('svg'),'path',{fill:'none',stroke:'#426b78','stroke-width':4,'stroke-linecap':'round',opacity:0,'pointer-events':'none'});
const dot=make(art.querySelector('svg'),'circle',{cx:380,r:6,fill:'#366371',stroke:'#fff','stroke-width':1.8,opacity:0,'pointer-events':'none'});
function inReadingArea(){
 const r=art.getBoundingClientRect(),l=legend.getBoundingClientRect(),p=spans[0].getBoundingClientRect();
 return !document.hidden&&!document.body.classList.contains('case-open')&&r.height>0&&r.top+.48*r.height>50&&l.top+12<innerHeight-5&&p.bottom>40
}
function label(){
 play.textContent=showing?'■  Parar sequência':seen?'↻  Repetir sequência':'▷  Ver sequência';
 play.hidden=red.matches;
}
function fadeLine(){line.setAttribute('opacity',0);dot.setAttribute('opacity',0)}
function cancelCue(){
 clearTimeout(delayID);cancelAnimationFrame(cueFrame);fadeLine();
 if(showing){showing=false;activate(-1)}
 label()
}
function interacted(){seen=true;cancelCue()}
function bridge(i,t){
 const f=smooth(t),ys=[706,509,301].map((y,n)=>y+pose[n]*1264/640);
 const from=ys[i],to=ys[i+1],y=from+(to-from)*f;
 line.setAttribute('d','M380 '+from+'V'+y);
 const alpha=smooth(t*6)*smooth((1-t)*5);
 line.setAttribute('opacity',alpha*.64);
 dot.setAttribute('cy',y);dot.setAttribute('opacity',alpha);
}
function intro(manual=false){
 if(seen||(!manual&&!inReadingArea())||sel!==-1||red.matches)return;
 seen=true;showing=true;label();activate(0);
 const start=performance.now();
 function tick(t){
  if(!showing)return;
  const elapsed=t-start;
  if(elapsed>=8000){cancelCue();return}
  {
   const i=elapsed<2450?0:elapsed<5350?1:2;
   if(sel!==i)activate(i);
   const left=[2450,5350,8000][i]-elapsed;
   if(i<2&&left<=850)bridge(i,1-left/850);else fadeLine()
  }
  cueFrame=requestAnimationFrame(tick)
 }
 cueFrame=requestAnimationFrame(tick)
}
function check(){
 if(!inReadingArea()){cancelCue();return}
 if(!seen&&!showing){clearTimeout(delayID);delayID=setTimeout(intro,370)}
}
art.addEventListener('pointerover',e=>{if(e.pointerType==='mouse'&&e.target.closest('.legend button,.target'))interacted()},true);
art.addEventListener('pointerdown',e=>{if(e.target!==play)interacted()},true);
art.addEventListener('focusin',e=>{if(e.target!==play)interacted()},true);
document.addEventListener('keydown',e=>{if(e.key==='Escape')interacted()},true);
document.addEventListener('visibilitychange',check);
red.addEventListener('change',interacted);
for(const event of ['scroll','resize','hashchange'])window.addEventListener(event,check,{passive:true});
play.onclick=()=>{
 if(showing){interacted();return}
 clear();seen=false;
 if(!inReadingArea())document.querySelector('.trajectory-composition').scrollIntoView({block:'center',behavior:'instant'});
 intro(true);
};
label();check();

})();
