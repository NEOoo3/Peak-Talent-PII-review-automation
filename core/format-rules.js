// The Entity Marking guide's format rules for the scrubbed (right) document. Pure, unit-tested in Node.
//
// Reviewers label what the right document shows. A value the scrubber replaced still gets its label when
// the replacement keeps the entity's format (guide 3.3, 3.5, 3.6):
//   Email ID      text @ domain . real extension, valid or not ("rahul@acmetraders.in")  -> Email Address
//   Phone number  a number in phone format, valid or not                                 -> Contact Number
//                 (Golden: Indian Mobile Number for +91 / 10 digits, else International Phone Number)
//   IFSC code     4 letters, 0, 6 letters or digits ("HDFC0001234")                     -> IFSC label
// Gibberish ("xk2@@", "[EMAIL]", "XXXX XXXX", "j8#k") keeps no format: nothing to label.
(function (g) {
  'use strict';
  const P = g.PIIRA;

  const EMAIL_RE = /^[A-Za-z0-9](?:[A-Za-z0-9._%+'-]{0,63})@(?:[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?\.)+([A-Za-z]{2,24})$/;
  const MASK_RE = /^[xX*#•_.\-]+$/;   // "xxxx", "****", "###": a mask, not a value
  const IFSC_RE = /^[A-Z]{4}0[A-Z0-9]{6}$/;

  /** text @ domain . extension, with a real extension (Public Suffix List when loaded), not a mask. */
  function isEmail(v) {
    const s = String(v || '').trim();
    const m = EMAIL_RE.exec(s);
    if (!m) return false;
    const [local, domain] = s.split('@');
    if (MASK_RE.test(local) || domain.split('.').slice(0, -1).every((p) => MASK_RE.test(p))) return false;
    if (/\.\.|^\.|\.@/.test(s)) return false;
    const tld = m[1].toLowerCase();
    return P.psl && P.psl.knownSuffix ? Boolean(P.psl.knownSuffix(tld)) : true;
  }

  /** An address in a mail's Message-ID / In-Reply-To / References header is a message id: never labeled as an email. */
  const isEmailAt = (text, start, end) => isEmail(text.slice(start, end)) && !(P.util && P.util.isMessageId && P.util.isMessageId(text, start, end));

  /**
   * A phone number's kind, or null:
   *   'indian'        +91 / 91 / 0 in front of 10 digits         -> Indian Mobile Number (Golden)
   *   'international' + and another country code, 8 to 15 digits -> International Phone Number (Golden)
   *   'plain'         10 digits with no country code             -> Contact Number
   * Valid or not, as long as it is phone-shaped.
   */
  function phoneKind(v) {
    const s = String(v || '').trim();
    if (!/^\+?[\d\s().-]{7,24}$/.test(s) || /[().-]{2,}/.test(s.replace(/\s/g, ''))) return null;
    const digits = s.replace(/\D/g, '');
    const plus = s.startsWith('+');
    if (plus && /^91\d{10}$/.test(digits)) return 'indian';
    if (plus && digits.length >= 8 && digits.length <= 15) return 'international';
    if (!plus && (/^0\d{10}$/.test(digits) || /^91[6-9]\d{9}$/.test(digits))) return 'indian';
    // A lone 10-digit run with no spacing could be any number; a phone keeps phone grouping or starts 6-9.
    if (!plus && /^\d{10}$/.test(digits) && (/^[6-9]/.test(digits) || /[\s.-]/.test(s))) return 'plain';
    return null;
  }
  /** The site label for a phone number of this text: the kind decides on the Golden set, Contact Number on the 13-label set. */
  function phoneLabel(v) {
    const golden = P.labelSet && P.labelSet() === 'golden';
    if (!golden) return 'Contact Number';
    const kind = phoneKind(v) || (/^\s*\+(?!\s*91)/.test(String(v || '')) ? 'international' : /^\s*(?:\+\s*91|0091)/.test(String(v || '')) ? 'indian' : 'plain');
    return kind === 'indian' ? 'Indian Mobile Number' : kind === 'international' ? 'International Phone Number' : 'Contact Number';
  }

  const isIfsc = (v) => IFSC_RE.test(String(v || '').trim());

  // The label family a detected type belongs to, for the rules above ('' when no format rule applies).
  function familyOf(label, type) {
    const names = [type, label].filter(Boolean);
    if (names.some((n) => /email/i.test(n))) return 'email';
    if (names.some((n) => /ifsc/i.test(n))) return 'ifsc';
    if (names.some((n) => /^(?:contact number|indian mobile number|international phone number|phone)/i.test(n))) return 'phone';
    return '';
  }

  // How far a value reaches on the right, from a span inside it: an email or IFSC is one unbroken token;
  // a phone number also takes its spaces and dashes.
  const TOKEN = { email: /[A-Za-z0-9._%+'@-]/, ifsc: /[A-Za-z0-9]/, phone: /[\d+()-]/ };
  function tokenAt(text, start, end, family) {
    const re = TOKEN[family];
    if (!re) return { start, end };
    let s = start;
    let e = end;
    while (s < e && /\s/.test(text[s])) s++;
    while (e > s && /\s/.test(text[e - 1])) e--;
    while (s > 0 && re.test(text[s - 1])) s--;
    while (e < text.length && re.test(text[e])) e++;
    // A sentence's full stop or a closing quote is not part of an email.
    while (e > s && /[.'-]/.test(text[e - 1])) e--;
    while (s < e && /[.'-]/.test(text[s])) s++;
    return { start: s, end: e };
  }

  /**
   * Does the replacement on the right keep the format of the original's entity?
   * @returns {start, end, label, family} for the value to label on the right, or null.
   */
  function keptFormat(rightText, span, label, type) {
    const family = familyOf(label, type);
    if (!family || !span || !(span.end > span.start)) return null;
    const t = tokenAt(rightText, span.start, span.end, family);
    const v = rightText.slice(t.start, t.end);
    if (family === 'email') return isEmailAt(rightText, t.start, t.end) ? { ...t, family, label: P.labelOfType ? P.labelOfType('Email Address') : 'Email Address' } : null;
    if (family === 'ifsc') return isIfsc(v) ? { ...t, family, label: P.labelOfType ? P.labelOfType('Indian IFSC Code') : 'Indian IFSC Code' } : null;
    // A phone number is spaced in groups, and the scrubber often keeps a group ("+91 98765 43210" →
    // "+91 91234 56789" changes only the last two): take in neighbouring digit groups, nearest first.
    let best = phoneKind(v) ? t : null;
    const grow = (s, e, dir) => {
      const m = dir < 0 ? /(\+?\(?\d[\d()-]*)\s$/.exec(rightText.slice(Math.max(0, s - 12), s)) : /^\s(\(?\d[\d()-]*)/.exec(rightText.slice(e, e + 12));
      return m ? (dir < 0 ? { start: s - m[0].length, end: e } : { start: s, end: e + m[0].length }) : null;
    };
    let cur = t;
    for (let i = 0; i < 4; i++) {
      const next = grow(cur.start, cur.end, -1) || grow(cur.start, cur.end, 1);
      if (!next) break;
      cur = next;
      if (phoneKind(rightText.slice(cur.start, cur.end))) best = cur;
    }
    if (!best) return null;
    Object.assign(t, best);
    return { ...t, family, label: phoneLabel(rightText.slice(best.start, best.end)) };
  }

  /** An email address (one token with @ and a domain): never a link, whatever its ending (".com", ".in"). */
  const looksLikeEmail = (v) => /^[^\s@/]+@[^\s@/]+\.[A-Za-z]{2,24}$/.test(String(v || '').trim());

  P.formatRules = { isEmail, isEmailAt, phoneKind, phoneLabel, isIfsc, familyOf, tokenAt, keptFormat, looksLikeEmail };
})(globalThis);
