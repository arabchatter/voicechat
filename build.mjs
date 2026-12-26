// يبني الموقع إلى dist: node build.mjs. وRender يشغّل الأمر نفسه عند كل push
import { readFileSync, writeFileSync, mkdirSync, rmSync, cpSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { pages, night } from './pages.mjs';
process.chdir(fileURLToPath(new URL('.', import.meta.url)));
// Render يعطي الرابط الفعلي أثناء البناء؛ SITE_URL يغلبه عند ربط دومين خاص
const site = (process.env.SITE_URL || process.env.RENDER_EXTERNAL_URL || 'https://voicechat-rbm4.onrender.com').replace(/\/$/, '');
const name = 'VoiceChat', updated = '2026-12-26';
const hash = f => createHash('sha1').update(readFileSync('public/' + f)).digest('hex').slice(0, 8);
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const css = hash('site.css'), js = hash('app.js');
const cards = skip => `<ul class="index">${pages.filter(p => p.id !== skip).map(p => `<li><a href="/${p.id}"><b>${p.nav}</b><span>${p.tile}</span></a></li>`).join('')}</ul>`;
function render({ path, title, desc, h1, lead = '', main, ld = [], noindex }) {
  const url = site + path;
  return `<!doctype html>
<html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title><meta name="description" content="${esc(desc)}">
${noindex ? '<meta name="robots" content="noindex">' : `<link rel="canonical" href="${url}"><meta property="og:type" content="website"><meta property="og:locale" content="ar_AR"><meta property="og:site_name" content="${name}"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:url" content="${url}"><meta property="og:image" content="${site}/og.png"><meta name="twitter:card" content="summary_large_image">`}
${ld.length ? `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@graph': ld }).replace(/</g, '\\u003c')}</script>` : ''}
<meta name="theme-color" content="#1c3fa8"><link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Aref+Ruqaa:wght@400;700&family=Readex+Pro:wght@400;600&display=swap"><link rel="stylesheet" href="/site.css?v=${css}"></head>
<body><header><a class="brand" href="/">${name}</a><nav aria-label="الأقسام"><a href="/#tools">الحاسبات</a><a href="/${night.id}">${night.nav}</a></nav></header>
<main><h1>${h1}</h1>${lead ? `<p class="lead">${lead}</p>` : ''}${main}</main>
<footer><p>موقع مجاني من فريق <a href="https://jwi.chat/">جوّي شات</a>. القيد يُحفظ على جهازك وحده. <a href="/about">عن الموقع والخصوصية</a></p></footer>
<script src="/app.js?v=${js}" defer></script></body></html>`;
}
const app = (p, url) => ({ '@type': 'WebApplication', name: p.h1, url, description: p.desc, applicationCategory: 'UtilitiesApplication', operatingSystem: 'Any', inLanguage: 'ar', offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' } });
const sheet = id => `<section class="sheet" id="tool" data-tool="${id}" aria-label="ورقة القيد"><noscript>تحتاج الحاسبة إلى تفعيل JavaScript في المتصفح.</noscript></section>`;
rmSync('dist', { recursive: true, force: true }); mkdirSync('dist'); cpSync('public', 'dist', { recursive: true });
const urls = [], out = (file, o) => { writeFileSync('dist/' + file, render(o)); if (!o.noindex) urls.push(o.path); };
out('index.html', { path: '/', title: 'VoiceChat | حاسبة بلوت وهاند وتركس لسهرات الألعاب', desc: 'حاسبات نقاط مجانية لألعاب المجلس: بلوت لنا ولهم، وهاند، وتركس وكمبلكس، وليخة، وأوكي 101، وجداول بطولات لودو وشطرنج.', h1: 'من يمسك القيد؟', lead: 'لا أحد. افتح ورقة لعبتكم، واكتبوا الجولة، والمجموع علينا.',
  ld: [{ '@type': 'WebSite', name, url: site + '/', inLanguage: 'ar' }],
  main: `${sheet('baloot')}<h2 id="tools">ورقة لكل لعبة</h2>${cards('baloot')}<h2>لماذا نقيّد؟</h2><p>لأن أطول خلاف في المجلس ليس على اللعب، بل على «كم كنا؟». الورقة هنا تجمع وتتحقق وتعلن الفائز، وتستطيع نسخ النتيجة وإرسالها إلى المجموعة.</p><p>كل صفحة تشرح طريقة الحساب بأمثلة، وتذكر أين تختلف المجالس. قواعد الألعاب مأخوذة من طاولات <a href="https://jwi.chat/">جوّي</a>، حيث تلعبونها من المتصفح مع <a href="https://jwi.chat/voice-chat">شات صوتي</a>.</p><p><a class="btn quiet" href="/baloot">شرح حاسبة البلوت</a></p>` });
for (const p of pages) out(p.id + '.html', { path: '/' + p.id, title: p.title, desc: p.desc, h1: p.h1, lead: p.lead, ld: [app(p, `${site}/${p.id}`)],
  main: `${sheet(p.id)}<article>${p.body}<h2>أسئلة سريعة</h2><dl>${p.faq.map(([q, a]) => `<dt>${q}</dt><dd>${a}</dd>`).join('')}</dl></article><aside class="play"><h2>${p.play[0]}</h2><p>${p.play[1]}</p><a class="btn" href="https://jwi.chat/${p.play[2]}">${p.play[3]}</a></aside><h2>أوراق أخرى</h2>${cards(p.id)}` });
out(night.id + '.html', { path: '/' + night.id, title: night.title, desc: night.desc, h1: night.h1, main: `<article>${night.body}</article><h2>جهّز الورقة</h2>${cards()}` });
out('about.html', { path: '/about', title: 'عن VoiceChat والخصوصية', desc: 'من يعدّ موقع VoiceChat، وأين يُحفظ القيد، وماذا نجمع عن الزائر.', h1: 'عن الموقع والخصوصية', main: '<article><h2>من نحن؟</h2><p>VoiceChat موقع حاسبات وشروحات لسهرات اللعب مع الأصحاب، من إعداد فريق <a href="https://jwi.chat/">جوّي</a>، وهو موقع عربي للدردشة الصوتية والألعاب. الكلام واللعب هناك، والقيد هنا، ولهذا تجد روابط إليه في الصفحات.</p><h2>أين يُحفظ القيد؟</h2><p>في متصفحك وحده. لا نرسل الأسماء ولا النقاط إلى أي خادم، ولا نطلب حساباً. إن مسحت بيانات المتصفح يُمسح القيد معها.</p><h2>ماذا يجمع الموقع؟</h2><p>لا إعلانات ولا أدوات تتبع. تستضيفه شركة Render، وتأتي الخطوط من Google، وقد تعالج الخدمتان عنوان الإنترنت الخاص بك لتوصيل الصفحات.</p><h2>قواعد الحساب</h2><p>حساب البلوت والهاند وبنت السبيت وأوكي مبني على طاولات جوّي، مع خيارات حيث تختلف المجالس. وحساب التركس على القيم الشائعة.</p></article>' });
out('404.html', { path: '/404', noindex: true, title: 'الصفحة غير موجودة', desc: 'الصفحة غير موجودة', h1: 'هذه الورقة غير موجودة', main: `<p>الرابط غير صحيح أو تغيّر. اختر لعبتك:</p>${cards()}` });
writeFileSync('dist/robots.txt', `User-agent: *\nAllow: /\nSitemap: ${site}/sitemap.xml\n`);
writeFileSync('dist/sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map(u => `<url><loc>${site}${u}</loc><lastmod>${updated}</lastmod></url>`).join('\n')}\n</urlset>\n`);
console.log('الصفحات', urls.length, site);
