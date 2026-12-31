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

  // Editorial entrance: only animate once upon entering the viewport.
  // Content stays visible when scripts are disabled or motion is reduced.
  if(!motion.matches&&"IntersectionObserver" in window&&"animate" in Element.prototype){
    const targets=[
      [".role",8,.001],[".hero-copy h1",7,.001],[".hero-copy .description",7,.001],[".avatar",22,.001],
      ["#cases-title",7,0],[".case-feature",10,.15],[".trajectory-copy",12,0],[".systems",16,0],
      ["#experience-title",6,0],[".experience-row",5,.15]
    ];
    const entrance=new IntersectionObserver(entries=>{
      entries.forEach(entry=>{
        if(!entry.isIntersecting)return;
        entrance.unobserve(entry.target);
        if(motion.matches)return;
        const {enterY,enterOpacity}=entry.target.dataset;
        entry.target.animate([{opacity:Number(enterOpacity),transform:`translateY(${enterY}px)`},{opacity:1,transform:"none"}],{duration:480,easing:"cubic-bezier(.2,.7,.15,1)"});
      });
    },{threshold:.12});
    for(const [selector,y,opacity] of targets) for(const el of document.querySelectorAll(selector)){
      el.dataset.enterY=y;el.dataset.enterOpacity=opacity;entrance.observe(el);
    }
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
