/* Scale each reference artboard to its own responsive stage. */
(() => {
  const stages = document.querySelectorAll('.stage');
  function fit() {
    for (const stage of stages) {
      const artboard = stage.querySelector('.artboard');
      const width = stage.clientWidth;
      if (!width) continue;
      const scale = width / Number(artboard.dataset.width);
      artboard.style.transform = `scale(${scale})`;
      stage.style.height = `${Number(artboard.dataset.height) * scale}px`;
    }
  }
  fit();
  window.addEventListener('resize', fit, {passive:true});
  if ('ResizeObserver' in window) {
    const observer = new ResizeObserver(fit);
    stages.forEach(stage => observer.observe(stage));
  }
})();

const backButton = document.querySelector('.magazine-back');
function updateBackButton() {
  backButton.disabled = window.history.length <= 1;
}
updateBackButton();
window.addEventListener('pageshow', updateBackButton);
backButton.addEventListener('click', () => window.history.back());

/* Editorial motion: CSS animations, triggered once by IntersectionObserver.
   Target Figma node IDs to keep the original HTML and layout untouched. */
(() => {
  const root = document.documentElement;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  if (!('IntersectionObserver' in window) || reduced.matches) return;

  const node = id => document.querySelector(`[data-node-id="25:${id}"]`);
  const groups = new Map();
  const assigned = new Set();

  function add(anchorId, ids, kind, delay = 0, stagger = 0) {
    const anchor = node(anchorId);
    if (!anchor) return;
    const members = groups.get(anchor) || [];
    ids.forEach((id, i) => {
      const el = node(id);
      if (!el || assigned.has(el)) return;
      assigned.add(el);
      el.classList.add('motion-target', 'motion-' + kind, 'motion-pending');
      el.style.setProperty('--motion-delay', (delay + i * stagger) + 'ms');
      members.push(el);
    });
    if (members.length) groups.set(anchor, members);
  }
  const each = (ids, kind, delay = 0) => ids.forEach(id => add(id, [id], kind, delay));

  // Cover: move the portrait and its composited details together.
  // Titles are staggered, while the full-width background stays in place.
  add(318, [351, 352, 353, 354, 355, 356], 'portrait', 30);
  add(318, [330], 'title', 250);
  add(318, [340, 341, 342, 343], 'text', 370, 85);
  add(318, [344, 346], 'ornament', 500);
  add(318, [348, 349], 'ornament', 220, 140);
  add(479, [494, 495, 496, 497, 498, 499], 'portrait', 30);
  add(479, [492], 'ornament', 230);
  add(502, [504], 'title', 80);
  add(502, [523, 524, 525], 'ornament', 220, 100);

  // Mastheads and chapter headings (including their background ornament).
  each([10, 528], 'title');
  add(21, [8, 21], 'chapter');
  each([256, 278, 555, 628, 640], 'chapter');
  each([241, 242], 'ornament');

  // Reading text and Q&A. The question marker and question rise together.
  each([34, 35, 36, 243, 251, 255, 268, 269, 277, 290, 291, 301, 303,
        541, 567, 580, 581, 585, 627, 652, 653, 657, 683, 684, 688, 692], 'text');
  each([244, 270, 292, 568, 572, 576], 'text');
  [[248,250],[252,254],[274,276],[296,298],[299,302],
   [582,584],[624,626],[654,656],[685,687],[689,691]].forEach(([q, text]) =>
    add(q, [q, text], 'text'));

  // Independent photographs and assembled editorial panels.
  each([32, 539, 551], 'photo');
  each([304, 410, 361, 542, 586, 602, 658], 'panel');
  // Keep the green background visible while the collage and text appear.
  add(188, [197], 'photo');
  each([198, 207], 'title');
  each([212, 213], 'text');
  add(218, [220], 'title');
  each([229, 232], 'text');
  add(360, [359, 360], 'portrait');
  each([39, 734], 'text');
  // Mobile composite extends into the following panel; animate its portrait
  // independently instead of moving the whole section.
  add(693, [728], 'photo');
  each([706], 'text');
  each([469, 466], 'text');
  each([478], 'photo');

  // Closing artwork: no movement of the background or footer geometry.
  each([399, 408, 745, 750], 'portrait');
  each([405, 765], 'text');
  add(451, [451, 452], 'text', 0, 100);
  add(768, [768, 769], 'text', 0, 100);

  root.classList.add('motion-enabled');
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      const members = groups.get(entry.target) || [];
      for (const el of members) {
        el.classList.remove('motion-pending');
        el.classList.add('motion-entered');
        // Drop the animation rule after completion; this also prevents it
        // from replaying when the viewport switches between artboards.
        const finish = event => {
          if (event.target !== el) return;
          el.classList.remove('motion-entered');
          el.classList.add('motion-finished');
          el.removeEventListener('animationend', finish);
          el.removeEventListener('animationcancel', finish);
        };
        el.addEventListener('animationend', finish);
        el.addEventListener('animationcancel', finish);
      }
      observer.unobserve(entry.target);
    }
  }, {root: null, rootMargin: '0px 0px 6% 0px', threshold: 0});
  groups.forEach((members, anchor) => observer.observe(anchor));

  // If reduced motion is enabled mid-session, reveal everything immediately.
  const disable = event => {
    if (!event.matches) return;
    observer.disconnect();
    root.classList.remove('motion-enabled');
    assigned.forEach(el => el.classList.remove('motion-pending', 'motion-entered'));
    reduced.removeEventListener?.('change', disable);
  };
  if (reduced.addEventListener) reduced.addEventListener('change', disable);
  else if (reduced.addListener) reduced.addListener(disable);
})();
