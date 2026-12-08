/* Original dependency-free feedback. No hero or scroll entrance animations. */
(() => {
  const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
  const running = new Set();
  const enabled = () => !preference.matches && typeof Element.prototype.animate === 'function';
  function fade(element, duration = 150) {
    if (!element || !enabled()) return;
    element.getAnimations().forEach(animation => animation.cancel());
    const animation = element.animate([{opacity:.65},{opacity:1}], {duration,easing:'ease-out'});
    running.add(animation);
    const cleanup = () => running.delete(animation);
    animation.addEventListener('finish', cleanup, {once:true});
    animation.addEventListener('cancel', cleanup, {once:true});
  }
  function showMedia(image) {
    if (!image) return;
    const expected = image.src;
    const reveal = () => { if (image.src === expected && image.naturalWidth) fade(image); };
    if (image.complete) reveal();
    else image.addEventListener('load', reveal, {once:true});
  }
  window.siteditMotion = {
    changeCase(baselineOnly = false) {
      if (!enabled()) return;
      const ids = baselineOnly ? ['baseline-case'] : ['input-case','ours-case','baseline-case','baseline-ours'];
      ids.forEach(id => showMedia(document.getElementById(id)));
    },
    openViewer() { fade(document.getElementById('viewer'), 140); }
  };
  const cancel = () => { running.forEach(animation => animation.cancel()); running.clear(); };
  preference.addEventListener('change', () => { if (preference.matches) cancel(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) cancel(); });
})();
