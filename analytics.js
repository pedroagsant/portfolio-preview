(() => {
  const websiteId = "5e034a60-d40b-488d-be09-c9f0954e3128"; // ID público do site no Umami Cloud
  const preview = false; // true apenas para validar a prévia
  const allowed = preview
    ? location.hostname === "pedroagsant.github.io" && location.pathname.startsWith("/portfolio-preview/")
    : ["pedroagsantos.com", "www.pedroagsantos.com"].includes(location.hostname);
  if (!allowed || !websiteId || navigator.doNotTrack === "1" || navigator.globalPrivacyControl) return;

  const isCase = !!document.querySelector("#case-main");
  window.portfolioFilter = (type, payload) => {
    if (type !== "event") return false;
    payload.url = isCase ? "/pesquisa-de-mercado/" : "/";
    try { payload.referrer = new URL(document.referrer).origin; }
    catch { payload.referrer = ""; }
    delete payload.data;
    return payload;
  };
  const script = document.createElement("script");
  script.src = "https://cloud.umami.is/script.js";
  script.referrerPolicy = "no-referrer";
  Object.assign(script.dataset, {
    websiteId, beforeSend: "portfolioFilter", excludeSearch: "true",
    excludeHash: "true", autoTrack: "false", tag: preview ? "previa" : "producao"
  });
  const queue = [];
  let ready = false;
  function track(name) {
    if (!ready) { queue.push(name); return; }
    window.umami.track(name);
  }
  script.onload = () => {
    if (!window.umami?.track) return;
    ready = true;
    window.umami.track();
    queue.forEach(track);
  };
  document.head.append(script);
  const links = [
    [".case-feature", "abrir_case"], ["a[href^='mailto:']", "clicar_email"],
    ["a[href^='https://drive.google.com/']", "clicar_curriculo"],
    ["a[href^='https://www.linkedin.com/']", "clicar_linkedin"],
    ["a[href$='#contato']", "ir_para_contato"],
    [".case-todos-os-estudos-p-a", "voltar_rodape"]
  ];
  for (const [selector, name] of links) {
    document.querySelectorAll(selector).forEach(a => {
      a.addEventListener("click", () => track(name));
      a.addEventListener("auxclick", e => { if (e.button === 1) track(name); });
    });
  }
  if (!("IntersectionObserver" in window)) return;
  function seen(selector, name) {
    const node = document.querySelector(selector);
    if (!node) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting && entry.intersectionRatio >= 0.5) {
        observer.disconnect();
        track(name);
      }
    }, {threshold: 0.5});
    observer.observe(node);
  }
  seen(".case-feature", "ver_card_case");
  seen(".case-achados-e-oportunidades h2", "ver_achados");
  seen(".case-todos-os-estudos-p-a", "chegar_fim_case");
  seen(".contact-links", "ver_canais_contato");
})();
