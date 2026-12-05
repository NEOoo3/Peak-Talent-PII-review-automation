// Watches the page for new tasks (SPA navigation, panel re-render, labels
// being added/removed) and asks content.js to re-analyse, debounced.
(function (g) {
  'use strict';
  const P = g.PIIRA;

  const IGNORED_ATTR = /^(?:style|aria-.*|tabindex|title|spellcheck|data-state|data-highlighted|data-hover|data-focus(?:-visible)?)$/i;

  function start({ onChange, isRelevant, delay }) {
    const S = P.SELECTORS;
    let timer = null;
    let quiet = false;   // the pending run is only a quiet one (see scheduleQuiet)
    const fire = (reason) => { timer = null; quiet = false; onChange(reason); };
    const schedule = (reason) => {
      clearTimeout(timer);
      quiet = false;
      timer = setTimeout(() => fire(reason), delay ? delay() : (S.debounceMs || 600));
    };
    // Changes that leave the words and the platform's labels as they were (the PeakTalent Auditor wrapping and
    // unwrapping its suggestion marks, text nodes split or joined): one quiet pass after the page settles, which
    // only redraws the highlights. It never pushes back a real change already waiting.
    const QUIET_MS = 1500;
    const scheduleQuiet = (reason) => {
      if (timer && !quiet) return;
      clearTimeout(timer);
      quiet = true;
      timer = setTimeout(() => fire(reason), QUIET_MS);
    };

    // Observe <body> (not just the task root): sites often replace the whole
    // task container, which would silently detach an observer on it.
    const observer = new MutationObserver((mutations) => {
      const kind = P.coexist ? P.coexist.classify(mutations) : 'real';
      // Check every mutation (not just the first relevant one) so content.js
      // learns which of the two documents changed.
      let relevant = false;
      for (const m of mutations) {
        // Animations, hover and focus effects, accessibility state: never a label or a word.
        if (m.type === 'attributes' && IGNORED_ATTR.test(m.attributeName || '')) continue;
        // The Auditor's own attributes and panels: nothing of the documents changed.
        if (kind === 'foreign' && (m.type === 'attributes' || (P.coexist.isForeign(m.target) && !P.coexist.isMark(m.target)))) continue;
        if (isRelevant(m.target, m.type)) relevant = true;
      }
      if (!relevant) return;
      if (kind === 'real') schedule('mutation'); else scheduleQuiet(kind === 'foreign' ? 'auditor-marks' : 'text-nodes');
    });
    observer.observe(document.body, {
      childList: true,
      subtree: true,
      characterData: true,
      // All attributes: auto-detected label markup may use any attribute name.
      attributes: true,
    });

    // URL changes without a reload (single-page app navigation).
    let href = location.href;
    const urlTimer = setInterval(() => {
      if (location.href !== href) { href = location.href; schedule('url'); }
    }, 1000);
    addEventListener('popstate', () => schedule('url'));

    return {
      stop() { observer.disconnect(); clearInterval(urlTimer); clearTimeout(timer); },
      schedule,
    };
  }

  P.watcher = { start };
})(globalThis);
