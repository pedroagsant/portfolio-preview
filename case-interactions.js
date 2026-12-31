// Shared case template. Keep data, charts, controls and navigation stationary.
(() => {
  const main = document.querySelector('#case-main, main');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  if (!main || reduce.matches || !window.IntersectionObserver || !Element.prototype.animate) return;

  const active = new Set();
  function show(el, delay, duration, y, opacity) {
    const a = el.animate([
      {opacity, transform: 'translateY(' + y + 'px)'},
      {opacity: 1, transform: 'none'}
    ], {duration, delay, easing: 'cubic-bezier(.24,.64,.26,1)', fill: 'backwards'});
    active.add(a);
    a.onfinish = a.oncancel = () => active.delete(a);
    return a;
  }

  function opening(el) {
    const text = el.firstChild;
    if (!text || text.nodeType !== 3 || el.childNodes.length !== 1) {
      show(el, 0, 480, 0, .24);
      return;
    }
    // Measure actual wraps at this viewport. Leave no forced breaks after entrance.
    const range = document.createRange();
    let top;
    const offsets = [0];
    for (const word of text.data.matchAll(/\S+/g)) {
      range.setStart(text, word.index);
      range.setEnd(text, word.index + word[0].length);
      const next = range.getBoundingClientRect().top;
      if (top !== undefined && Math.abs(next - top) > 2) offsets.push(word.index);
      top = next;
    }
    const lines = offsets.map((start, i) => {
      const span = document.createElement('span');
      span.textContent = text.data.slice(start, offsets[i+1]);
      return span;
    });
    el.replaceChildren(...lines);
    Promise.allSettled(lines.map((line, i) => show(line, i * 85, 480, 0, .24).finished))
      .then(() => { if (el.textContent === text.data && !el.matches(':focus-within')) el.replaceChildren(text); });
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
      if (play && !reduce.matches) item.run(el);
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
    reduce.addEventListener('change', () => {
      if (reduce.matches) for (const el of waiting.keys()) release(el, false);
    });

  const intro = new IntersectionObserver(entries => {
    for (const {target, isIntersecting} of entries) {
      if (!isIntersecting || !target.getClientRects().length) continue;
      intro.unobserve(target);
      if (reduce.matches) continue;
      if (target.matches('h1')) opening(target);
      else show(target, 230, 420, 3, .22);
    }
  });
  function start() {
    if (reduce.matches) return;
    main.querySelectorAll('h1,h2,h3,[class$="-titulo"] + [class$="-texto"] > p,section > [class$="-texto-2"] > p,[data-case-intro]').forEach(el => {
      if (el.matches('h1')) intro.observe(el);
      else if (el.matches('p') && el.closest('section') === main.querySelector('section')) intro.observe(el);
      else queue(el, node => show(node, 0, 600, 7, .55), .55);
    });
    observeReading();
  }
  reduce.addEventListener('change', () => {
    if (reduce.matches) {
      
      active.forEach(a => a.cancel());
    }
  });
  if (document.fonts) document.fonts.ready.then(start);
  else start();
})();
