(() => {
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const layers = [
    {id:"engineering",label:"Engenharia",meaning:"Observar interdependências",color:"#7495A5",polygon:[[333,781],[567,661],[704,742],[839,661],[1073,781],[1073,799],[704,988],[333,799]],legend:[84,1048,249,79]},
    {id:"research",label:"UX Research",meaning:"Compreender as pessoas",color:"#9D90B0",polygon:[[333,543],[566,430],[704,503],[841,430],[1073,543],[1073,561],[704,747],[333,561]],legend:[502,1048,286,79]},
    {id:"design",label:"Product Design",meaning:"Materializar e testar soluções",color:"#BC9875",polygon:[[704,124],[1073,309],[1073,325],[704,508],[333,325],[333,309]],legend:[934,1048,330,79]}
  ];
  const systems = document.querySelector("#systems-layers");
  if (systems) {
    const img = systems.querySelector("img");
    const clip = points => "polygon("+points.map(([x,y])=>`${100*x/1360}% ${100*y/1157}%`).join(",")+")";
    systems.style.setProperty("--systems-art",`url("${img.getAttribute("src")}")`);
    let pinned=null, hover=null, focus=null, revealed=false, revealTimers=[];
    const elements=new Map();
    const button=(cls,layer) => {
      const b=document.createElement("button");
      b.type="button";b.className=cls;
      b.dataset.layer=layer.id;
      b.setAttribute("aria-label",`${layer.label}: ${layer.meaning}`);
      b.setAttribute("aria-pressed","false");
      return b;
    };
    const finish=()=>{
      revealTimers.forEach(clearTimeout);revealTimers=[];
      revealed=true;systems.classList.remove("is-waiting");
    };
    const update=()=>{
      const active=hover||focus||pinned;
      if(active&&!revealed) finish();
      systems.classList.toggle("is-active",Boolean(active));
      for(const [id,els] of elements){
        els.overlay.classList.toggle("active-layer",id===active);
        els.legend.classList.toggle("is-active",id===active);
        for(const b of [els.hit,els.legend]) b.setAttribute("aria-pressed",String(id===pinned));
      }
    };
    for(const layer of layers){
      const overlay=document.createElement("div");
      overlay.className="systems-overlay";overlay.style.clipPath=clip(layer.polygon);overlay.setAttribute("aria-hidden","true");
      systems.append(overlay);
      elements.set(layer.id,{overlay});
    }
    for(const layer of layers){
      const hit=button("systems-hit",layer);hit.style.clipPath=clip(layer.polygon);hit.tabIndex=-1;hit.setAttribute("aria-hidden","true");
      const legend=button("systems-legend",layer);
      const [x,y,w,h]=layer.legend;
      Object.assign(legend.style,{left:(x/1360*100)+"%",top:(y/1157*100)+"%",width:(w/1360*100)+"%",height:(h/1157*100)+"%"});
      legend.style.setProperty("--layer-color",layer.color);
      for(const b of [hit,legend]){
        b.addEventListener("pointerenter",e=>{if(e.pointerType==="mouse"){hover=layer.id;update()}});
        b.addEventListener("pointerleave",e=>{if(e.pointerType==="mouse"&&hover===layer.id){hover=null;update()}});
        b.addEventListener("click",e=>{pinned=pinned===layer.id?null:layer.id;if(e.detail&&document.activeElement===b)b.blur();update()});
      }
      legend.addEventListener("focus",()=>{focus=layer.id;update()});
      legend.addEventListener("blur",()=>{if(focus===layer.id)focus=null;update()});
      systems.append(hit,legend);
      Object.assign(elements.get(layer.id),{hit,legend});
    }
    systems.addEventListener("keydown",e=>{
      if(e.key==="Escape"){pinned=hover=focus=null;document.activeElement?.blur();update()}
    });
    if(!motion.matches&&"IntersectionObserver" in window){
      systems.classList.add("is-waiting");
      const io=new IntersectionObserver(([entry])=>{
        if(!entry.isIntersecting)return;
        io.disconnect();
        if(revealed)return;
        [...elements.values()].forEach((e,i)=>revealTimers.push(setTimeout(()=>e.overlay.classList.add("is-revealed"),i*145)));
        revealTimers.push(setTimeout(finish,1010));
      },{threshold:.18});
      io.observe(systems);
      motion.addEventListener("change",e=>{if(e.matches){io.disconnect();finish()}});
    }else finish();
  }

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
      [".systems", el => reveal(el, 16, 0, 0, 480, original)],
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
