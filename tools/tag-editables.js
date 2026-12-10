// Разметка index.html для редактора: data-e у новых текстов, data-i у новых фото (старые номера не меняются).
// Запуск: node tools/tag-editables.js (нужен playwright)
const { chromium } = require('playwright');
const fs = require('fs');
const FILE = require('path').join(__dirname, '..', 'index.html');
(async () => {
  const html = fs.readFileSync(FILE, 'utf8');
  const b = await chromium.launch();
  const p = await b.newPage();
  const out = await p.evaluate(src => {
    const doc = new DOMParser().parseFromString(src, 'text/html');
    const SKIP = 'script,style,template,svg,noscript,button,#pre,#modal,#cookie,#toTop,.review__q,.slider-dots';
    let n = 0, m = 0;
    doc.querySelectorAll('[data-e]').forEach(e => { n = Math.max(n, +e.dataset.e); });
    doc.querySelectorAll('[data-i]').forEach(e => { m = Math.max(m, +e.dataset.i); });
    for (const el of doc.body.querySelectorAll('*')) {
      if (el.closest(SKIP)) continue;
      if (el.hasAttribute('data-e') || (el.parentElement && el.parentElement.closest('[data-e]'))) continue;
      const hasText = [...el.childNodes].some(c => c.nodeType === 3 && /\S/.test(c.nodeValue));
      if (!hasText || el.querySelector('[id]')) continue;
      el.setAttribute('data-e', String(++n));
    }
    for (const img of doc.body.querySelectorAll('img')) {
      if (img.closest('template,#modal') || /\.svg($|\?)/.test(img.getAttribute('src') || '') || img.hasAttribute('data-i')) continue;
      img.setAttribute('data-i', String(++m));
    }
    return { html: '<!doctype html>\n' + doc.documentElement.outerHTML + '\n', n, m };
  }, html);
  fs.writeFileSync(FILE, out.html);
  console.log('texts', out.n, 'images', out.m);
  await b.close();
})();
