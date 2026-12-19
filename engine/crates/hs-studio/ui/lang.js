// The Studio's languages (ENGINE-25): English and Russian. Every window loads this first (a plain script: `HL` and `tr` are
// globals). The English stays in the code; the Russian sits next to it — `tr('English', 'Русский')` in scripts, `data-ru`
// (and `data-ru-title`, `data-ru-placeholder`) in the markup. The language is the program's (`lang` / `set_lang`, kept in
// studio.json once the person chooses): not chosen yet = the system's (a self-test run stays English — its checks read the
// English words). A choice reloads the window; another window reloads when it next gets the focus.
(() => {
  const inv = (c, a) => window.__TAURI__.core.invoke(c, a);
  const ATTRS = ['title', 'placeholder', 'aria-label'];
  let L = 'en';
  const tr = (en, ru) => (L === 'ru' && ru != null ? ru : en);
  /** A record's name ({en, ru, …} or a plain string) in the language in force. */
  const nm = n => (n && typeof n === 'object' ? n[L] || n.en || Object.values(n)[0] || '' : n ?? '');
  /** Swap the markup's words: the English kept once in data-en, the Russian from data-ru. */
  function apply(root = document) {
    document.documentElement.lang = L;
    for (const e of root.querySelectorAll('[data-ru]')) { if (e.dataset.en == null) e.dataset.en = e.innerHTML; e.innerHTML = L === 'ru' ? e.dataset.ru : e.dataset.en; }
    for (const a of ATTRS) for (const e of root.querySelectorAll(`[data-ru-${a}]`)) {
      const keep = `data-en-${a}`; if (!e.hasAttribute(keep)) e.setAttribute(keep, e.getAttribute(a) ?? '');
      e.setAttribute(a, L === 'ru' ? e.getAttribute(`data-ru-${a}`) : e.getAttribute(keep));
    }
  }
  const ready = (async () => {
    let l = ''; try { l = await inv('lang'); } catch (e) { l = ''; }
    if (!l) {
      const test = await inv('selftest').catch(() => false);
      l = test ? 'en' : String(navigator.language || '').toLowerCase().startsWith('ru') ? 'ru' : 'en';
      await inv('set_lang', { lang: l, keep: false }).catch(() => {});
    }
    L = l; if (document.readyState === 'loading') await new Promise(r => addEventListener('DOMContentLoaded', r, { once: true }));
    apply(); return L;
  })();
  /** The person's choice: kept, and this window reloads. */
  async function set(l) { await inv('set_lang', { lang: l, keep: true }); location.reload(); }
  /** Self-test only: this window's words switched, nothing told to the program (other windows never see it); the caller
   *  re-renders and switches back. */
  function setDbg(l) { L = l; apply(); }
  addEventListener('focus', async () => { const l = await inv('lang').catch(() => L); if (l && l !== L) location.reload(); });
  window.HL = { tr, nm, apply, ready, set, setDbg, get lang() { return L; } };
  window.tr = tr;
})();
