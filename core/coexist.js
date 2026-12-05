// Living beside the PeakTalent Auditor extension on the same review page.
//
// The Auditor draws its suggestions INTO the documents: it splits the text and wraps words in its own
// <span class="pt-tag" data-label="Business Name …" title="…">, and unwraps / rewraps them whenever the page
// changes. Those spans look like platform labels but are not saved on the platform. This module tells them
// apart so that:
//   - only real platform labels are read (compare.js, autodetect.js) — no "48 labels, 0 annotations",
//     and no false "label removed → not PII" lessons when the Auditor clears its marks;
//   - its rewrapping does not trigger a full re-analysis (page-watcher.js) — no lag;
//   - our Auto-Fill never drives the site's label dialog while the Auditor's "Label all" does (busy()).
// It only reads the page; it never touches the Auditor's elements.
(function (g) {
  'use strict';
  const P = g.PIIRA;

  // Elements the Auditor CREATES inside or over the documents. (It also puts data-pt-* / data-ptc* attributes and
  // classes such as .pt-wrong-label on the platform's own label elements: those stay platform labels.)
  const MARK_SEL = 'span.pt-tag, .pt-mistake-box';
  const UI_SEL = '#pt-floating-bar, #pt-diag-panel, #ptc-card, #ptc-list, #pt-banner';
  const ANY_SEL = `${MARK_SEL}, ${UI_SEL}`;
  // Text that is the Auditor's, never the document's (its boxes and panels).
  const IGNORE_TEXT = `.pt-mistake-box, ${UI_SEL}`;
  const OWN_ATTR = /^data-ptc?(?:-|$)/i;   // data-pt-press, data-pt-group, data-ptc-…, data-pt-user …

  const elOf = (n) => (n && (n.nodeType === 1 ? n : n.parentElement)) || null;
  /** Created by the Auditor (one of its marks or panels, or inside one). */
  function isForeign(node) {
    const el = elOf(node);
    try { return Boolean(el && el.closest && el.closest(ANY_SEL)); } catch (e) { return false; }
  }
  const isMark = (n) => Boolean(n && n.nodeType === 1 && n.matches && (n.matches(MARK_SEL) || /^ptc?-/.test(n.id || '')));

  /**
   * What a batch of page changes was:
   *   'foreign' — only the Auditor: its marks put in or taken out, its attributes, its panels
   *   'text'    — only text nodes split or joined (no element came or went): the words are the same
   *   'real'    — anything else (a new task, the platform's labels, the reviewer)
   */
  function classify(mutations) {
    let foreign = false;
    let elements = false;
    for (const m of mutations) {
      if (m.type === 'attributes') {
        if (OWN_ATTR.test(m.attributeName || '') || isForeign(m.target)) { foreign = true; continue; }
        return 'real';
      }
      if (m.type === 'characterData') {
        if (isForeign(m.target)) foreign = true;
        continue;
      }
      if (isForeign(m.target)) { foreign = true; continue; }
      for (const list of [m.addedNodes, m.removedNodes]) {
        for (const n of list) {
          if (n.nodeType !== 1) continue;
          if (isMark(n)) { foreign = true; continue; }
          elements = true;
        }
      }
      if (elements) return 'real';
    }
    return foreign ? 'foreign' : 'text';
  }

  /** The Auditor is labeling on the site right now ("Label all" running, or one of its clicks in flight). */
  function busy() {
    try {
      const b = document.getElementById('pt-labelall-btn');
      if (b && /stop\s+label/i.test(b.textContent || '')) return true;
      return Boolean(document.querySelector('[data-pt-press]'));
    } catch (e) { return false; }
  }

  /** The Auditor is on this page at all. */
  const present = () => Boolean(document.getElementById('pt-floating-bar') || document.documentElement.hasAttribute('data-pt-inst'));

  P.coexist = { MARK_SEL, UI_SEL, IGNORE_TEXT, isForeign, isMark, classify, busy, present };
})(globalThis);
