// Run from the site root with node scripts/build-priority.mjs.
// If utility classes change, also run the command in priority-tailwind.cjs.
import fs from 'node:fs';
import { areas } from './priority-areas.mjs';

const cities = JSON.parse(fs.readFileSync('data/cities.json', 'utf8'));
const template = fs.readFileSync('city-template.html', 'utf8');
const origin = 'https://www.minpaku-resort.com';
const escape = value => value.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;');
const json = value => JSON.stringify(value).replaceAll('<', '\\u003c');
function section(id) {
  const marker = template.indexOf('id="' + id + '"');
  if (marker < 0) throw new Error('Missing template section ' + id);
  return template.slice(template.lastIndexOf('<section', marker), template.indexOf('</section>', marker) + 10)
    .replace(/<(\/?)(h3)\b/g, '<$1h2');
}

const analytics = template.slice(template.indexOf('<!-- Google tag'), template.indexOf('</head>'));
const modal = template.slice(template.indexOf('<!-- シミュレーター結果モーダル'), template.indexOf('<!-- ② 市場概況'));
const simulator = section('simulation')
  .replace('詳細な見積もりはLINEまたはフォームからご依頼いただけます。','運営代行とあわせてご依頼いただく清掃費の目安です。')
  .replace(/<label class="([^"]+)">([^]*?)<\/label>\s*(?=<(?:select|input|div))/g,
    (tag, css, text, position, html) => {
      const id = html.slice(position + tag.length).match(/id="(sim-[a-z]+)"/)?.[1];
      return id ? tag.replace('<label ', '<label for="' + id + '" ') : tag;
    });
const nav = [
  ['focus','地域ガイド'], ['services-city','運営サービス'], ['plans','料金'], ['areas','対応エリア'], ['faq','よくある質問']
].map(([id, text]) => `<a href="#${id}">${text}</a>`).join('\n');
const logo = `<a class="wordmark" href="/" aria-label="Minpaku Resort トップ">
<svg aria-hidden="true" width="40" height="40" viewBox="0 0 40 40" fill="none" stroke="currentColor" stroke-width="1.7">
<path d="M2 22 15 9l11 11m-8-2 9-9 11 11M7 21v7m26-7v6M3 30q8-5 17-1t17-1M7 34q6-3 13 0t13 0"/><circle cx="21" cy="6" r="3" fill="currentColor" stroke="none"/></svg>
<span>Minpaku <b>Resort</b></span></a>`;
const arrow = '<span aria-hidden="true">→</span>';
const quote = '<a class="action" data-inquiry="お見積もり依頼" href="#contact-form">無料見積もりを依頼する '+arrow+'</a>';

export function buildPriority(slug) {
  const area = areas[slug];
  const d = cities[slug];
  const { cityName:city, cityShort:short, prefName, municipalities, ownerGuide, seoTitle, seoDescription } = d;
  const url = origin + '/' + slug + '/';
  const photo = '/' + d.heroImage;
  const small = photo.replace('.webp', '-small.webp');
  const heading = city + 'の民泊運営代行';
  const graph = {
    '@context': 'https://schema.org',
    '@graph': [
      {'@type':'Organization', '@id':origin+'/#organization', name:'Minpaku Resort', url:origin+'/', logo:origin+'/images/minpaku_resort_logo.png'},
      {'@type':'Service', '@id':url+'#service', name:heading, serviceType:'民泊運営代行', description:seoDescription, url,
        areaServed:{'@type':'City',name:city,containedInPlace:{'@type':'AdministrativeArea',name:prefName}},
        image:origin+photo, provider:{'@id':origin+'/#organization'}},
      {'@type':'BreadcrumbList',itemListElement:[
        {'@type':'ListItem',position:1,name:'ホーム',item:origin+'/'},
        {'@type':'ListItem',position:2,name:'対応エリア',item:origin+'/#focus'},
        {'@type':'ListItem',position:3,name:heading,item:url}
      ]}
    ]
  };
  let contact = section('contact')
    .replace('栃木県日光市',prefName+city)
    .replace('お問い合わせ・ご相談',short+'の物件について相談する')
    .replace('＼ 最短レスポンス！お急ぎの方はこちら ／','写真や間取りを共有したい方へ')
    .replace('または メールフォームより','メールでのご相談');
  if (area.existingOnly) {
    contact = contact
      .replace('新規開業や運営会社の切り替えをご検討の方へ。', '営業条件を確認済みの施設で、運営の委託をご検討の方へ。')
      .replace('<option>開業支援＋運営代行</option>', '')
      .replace('開業時期（任意）', '運営の引き継ぎ希望時期（任意）')
      .replace('<option>すでに営業中</option>', '');
  }
  const questions = [...area.questions,
    ['清掃のみの依頼もできますか？','現在、清掃単独のご依頼は受け付けておりません。運営代行とあわせて、リネン交換や清掃の範囲をご相談ください。'],
    ['運営代行を依頼する前に、費用を確認できますか？','概算のお見積もりは無料です。所在地、間取り、想定人数と希望時期をお知らせください。詳細を伺ってから、初期費用と運営中の費用を分けてご案内します。']
  ];
  const availability = area.existingOnly
    ? '営業条件を確認済みの施設について、現在の運営体制と変更したい業務をお知らせください。'
    : '開業予定の物件も、運営中の物件もご相談いただけます。まずは市区町村とご希望の業務をお知らせください。番地は不要です。';
  const html = `<!doctype html>
<html lang="ja">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escape(seoTitle)}</title>
<meta name="description" content="${escape(seoDescription)}">
<link rel="canonical" href="${url}">
<link rel="icon" href="/images/minpaku_resort_logo_favicon.png">
<meta property="og:locale" content="ja_JP">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Minpaku Resort">
<meta property="og:url" content="${url}">
<meta property="og:title" content="${escape(seoTitle)}">
<meta property="og:description" content="${escape(seoDescription)}">
<meta property="og:image" content="${origin+photo}">
<meta property="og:image:alt" content="${area.alt}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${escape(seoTitle)}">
<meta name="twitter:description" content="${escape(seoDescription)}">
<meta name="twitter:image" content="${origin+photo}">
<link rel="stylesheet" href="/utilities.css">
<link rel="stylesheet" href="/priority.css">
<link rel="stylesheet" media="print" onload="this.media='all'" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.0.0/css/all.min.css">
<script type="application/ld+json">${json(graph)}</script>
${analytics}
</head>
<body>
<a class="skip" href="#main">本文へ移動</a>
<header><div class="wrap mast">
${logo}
<nav aria-label="ページ内メニュー">${nav}</nav>
<a class="consult" href="#contact">無料相談 ${arrow}</a>
<button id="toggle-nav" aria-label="メニュー" aria-controls="mobile-nav" aria-expanded="false"><span></span><span></span></button>
</div>
<nav id="mobile-nav" aria-label="スマートフォン用メニュー" hidden>${nav}</nav>
</header>
<main id="main">
<section id="hero-section">
<picture><source media="(max-width: 760px)" srcset="${small}"><img src="${photo}" alt="${area.alt}" fetchpriority="high"></picture>
<div class="wrap intro">
<nav aria-label="パンくず"><a href="/">ホーム</a><a href="/#focus">対応エリア</a><span aria-current="page">${city}の民泊運営代行</span></nav>
<div class="intro-content">
<p class="location">${prefName}　${city}</p>
<h1 id="seo-h1">${city}の<span>民泊運営代行</span></h1>
<p class="promise">${area.lead}</p>
<p class="summary">${escape(d.heroSubcopy)}${area.existingOnly ? ' <a class="text-link" href="'+area.source[1]+'">町の取扱基準を見る</a>' : ''}</p>
<div class="actions">
<a class="action" data-inquiry="対応可否の確認" href="#contact-form">物件の対応可否を確認 ${arrow}</a>
<a class="text-link" data-inquiry="お見積もり依頼" href="#contact-form">無料見積もり ${arrow}</a>
</div>
<p class="policy">清掃のみのご依頼は現在休止中です。</p>
</div>
</div>
</section>
<div class="rates">
<dl class="wrap">
<div><dt>初期セットアップ</dt><dd>75,000<small>円〜 / 件</small></dd></div>
<div><dt>運営代行費</dt><dd><small>売上の</small>15<small>%</small></dd></div>
<div><dt>清掃基本料金</dt><dd>8,000<small>円〜 / 泊</small></dd></div>
<div><dt class="sr-only">詳細</dt><dd class="rate-link"><a href="#plans">料金の内訳を見る <span aria-hidden="true">↓</span></a></dd></div>
</dl>
</div>
<section class="wrap content columns" id="focus">
<div><p class="eyebrow">${short}の運営ガイド</p><h2>${ownerGuide.title}</h2>
<img class="guide-photo" loading="lazy" src="/images/operations/${['takamatsu','fukuoka','nikko'].includes(slug)?'review':'hosting'}-small.webp" alt="運営担当者が予約や物件情報を確認する様子"></div>
<div class="topics">
${ownerGuide.topics.map(([q,a])=>`<article><h3>${q}</h3><p>${a}</p></article>`).join('\n')}
<aside><h3>見積もりの前に伺うこと</h3><p>${area.checklist}。未定の項目があってもご相談いただけます。</p></aside>
</div>
</section>
<section id="services-city" class="tint"><div class="wrap content">
<p class="eyebrow">運営サービス</p><h2>${short}でお任せいただけること</h2>
<div class="steps">
<article><h3>予約サイトの管理</h3><p>写真や紹介文を整え、空室カレンダーと宿泊料金を管理します。オーナー様の利用日も事前に調整します。</p></article>
<article><h3>滞在中のゲスト対応</h3><p>予約前の質問からチェックイン、退室まで多言語でご案内します。設備不具合などの連絡も受け付けます。</p></article>
<article id="cleaning"><h3>清掃とリネン交換</h3><p>退室後の水回りや寝具の清掃、備品の確認を行います。緊急時の訪問や特別な作業は所在地ごとに可否を確認します。</p></article>
</div></div></section>
<section class="wrap content columns" id="plans">
<div><p class="eyebrow">料金プラン</p><h2>${short}の民泊運営に<br>かかる費用</h2>
<p>運営手数料と清掃費は別に計算します。清掃のみのご依頼は現在受け付けておりません。</p></div>
<div><dl class="breakdown">
<div><dt>初期セットアップ</dt><dd>1件 75,000円〜</dd></div>
<div><dt>運営代行費</dt><dd>売上の15%</dd></div>
<div><dt>清掃基本料金</dt><dd>1泊 8,000円〜</dd></div>
</dl>
<p>例えば月の売上が30万円の場合、運営代行費は45,000円です。清掃・交通費やごみ回収費などは別途お見積もりします。</p>
<div class="actions">${quote}<a href="#simulation" class="text-link">清掃費を試算する ↓</a></div></div>
</section>
${simulator}
${modal}
<section id="areas" class="wrap content columns">
<div><p class="eyebrow">対応エリア</p><h2>${city}の現地対応</h2>
<p>${availability}</p>
<p><a class="text-link" href="#contact-form" data-inquiry="対応可否の確認">物件の対応可否を確認する ${arrow}</a></p>
<p>${area.existingOnly ? "町の方針は" : "開業手続きの最新情報は"}、<a class="text-link" href="${area.source[1]}">${area.source[0]}</a>をご確認ください。</p></div>
<iframe title="${city}周辺の地図" loading="lazy" src="${escape(d.mapEmbedUrl)}" referrerpolicy="no-referrer-when-downgrade"></iframe>
</section>
<section id="faq" class="tint"><div class="wrap content columns">
<div><p class="eyebrow">よくある質問</p><h2>${short}の民泊運営について</h2></div>
<div>${questions.map(([q,a])=>`<details><summary>${q}</summary><p>${a}</p></details>`).join('\n')}</div>
</div></section>
${contact}
${section('note-feed')}
<nav class="wrap related" aria-label="関連する対応エリア">
<a href="/#focus">対応エリア一覧</a>
${area.related.map(k=>`<a href="/${k}/">${cities[k].cityShort}の民泊運営代行 ${arrow}</a>`).join('\n')}
</nav>
</main>
<a class="line-contact" href="https://lin.ee/RtLPqmQ" target="_blank" rel="noopener noreferrer" aria-label="LINEで相談する">LINEで相談</a>
<footer><div class="wrap">${logo}
<a href="https://nomadresort.jp">運営会社</a><a href="/privacy-policy.html">プライバシーポリシー</a><a href="/terms.html">利用規約</a>
<small>© 2026 Minpaku Resort</small></div></footer>
<script type="application/json" id="area-config">${json({cityShort:short,prefName,municipalities})}</script>
<script defer src="/js/regional.js?v=priority-1"></script>
<script defer src="/js/contact.js"></script>
<script defer src="/js/priority.js"></script>
</body>
</html>
`;
  fs.mkdirSync(slug, { recursive: true });
  fs.writeFileSync(slug + '/index.html', html);
}
if (process.argv[1] && fs.realpathSync(process.argv[1]) === import.meta.filename) {
  Object.keys(areas).forEach(buildPriority);
}
