# -*- coding: utf-8 -*-
"""Genera le pagine interne e il blog "Punto di vista" a partire da index.html.
Header, menu e footer vengono copiati da index.html (link interni riscritti verso la home),
così una modifica alla home si propaga rigenerando:

    python3 tools/genera-pagine.py
"""
import html, os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from contenuti import PAGES, POSTS  # noqa: E402

INDEX = open(os.path.join(ROOT, 'index.html'), encoding='utf-8').read()
CSS_V = re.search(r'style\.css\?v=(\d+)', INDEX).group(1)
JS_V = re.search(r'main\.js\?v=(\d+)', INDEX).group(1)
SPRITE = 'assets/icons/alt/icons-alt.svg?v=3'
PAGE_BY_SLUG = {p['slug']: p for p in PAGES}


def to_home(chunk):
    """#ancora -> index.html#ancora (tranne #contatti, presente in ogni pagina, e # vuoto)."""
    chunk = chunk.replace('href="#top"', 'href="index.html"')
    return re.sub(r'href="#(?!contatti")([a-z][\w-]*)"', r'href="index.html#\1"', chunk)


head_part = INDEX[INDEX.index('<body>') + len('<body>'):INDEX.index('<main id="main">')]
head_part = re.sub(r'<!--\s*STRUTTURA PENSATA PER ELEMENTOR.*?-->\s*', '', head_part, flags=re.S)
HEADER = to_home(head_part)
FOOTER = to_home(INDEX[INDEX.index('<!-- ============ FOOTER'):INDEX.index('</footer>') + len('</footer>')])
CONTACT = INDEX[INDEX.index('<!-- ============ 6. CTA CONTATTI'):]
CONTACT = CONTACT[:CONTACT.index('</section>') + len('</section>')]

WA_ICON = re.search(r'<svg class="pp-btn__wa-ic".*?</svg>', INDEX, re.S).group(0)
ARROW = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>'


def icon(name, cls=''):
    return f'<svg class="{cls}" aria-hidden="true"><use href="{SPRITE}#{name}"/></svg>'


def doc(title, desc, body, body_class):
    return f'''<!doctype html>
<html lang="it">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>{title}</title>
  <meta name="description" content="{html.escape(desc)}">
  <meta name="robots" content="noindex, nofollow">
  <meta name="theme-color" content="#E30613">
  <link rel="icon" href="assets/img/logo-icon.svg" type="image/svg+xml">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Montserrat:ital,wght@0,400;0,500;0,600;1,600&family=Poppins:ital,wght@0,400;0,500;0,600;0,700;0,800;1,500&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="assets/css/style.css?v={CSS_V}">
</head>
<body class="{body_class}">
<!-- Pagina generata da tools/genera-pagine.py: modifica i testi in tools/contenuti.py e rigenera. -->
{HEADER}<main id="main">
{body}
  {CONTACT}

</main>

{FOOTER}

<script src="assets/vendor/gsap.min.js"></script>
<script src="assets/vendor/ScrollTrigger.min.js"></script>
<script src="assets/vendor/lenis.min.js"></script>
<script src="assets/js/main.js?v={JS_V}"></script>
</body>
</html>
'''


def crumbs(items):
    out = ['<a href="index.html">Home</a>']
    for label, href in items:
        out.append(f'<a href="{href}">{label}</a>' if href else f'<span aria-current="page">{label}</span>')
    return '<nav class="pp-crumbs" aria-label="Percorso">' + '<i aria-hidden="true">/</i>'.join(out) + '</nav>'


def faq_block(faq, title='Domande <br>frequenti'):
    items = ''.join(f'''
        <details class="pp-faq__item"{' open' if k == 0 else ''}>
          <summary>{q}<i></i></summary>
          <div class="pp-faq__answer"><p>{a}</p></div>
        </details>''' for k, (q, a) in enumerate(faq))
    return f'''
  <section class="el-section pp-faq" id="faq" data-el="container (2 colonne)">
    <div class="pp-container pp-container--wide pp-faq__grid">
      <div class="pp-faq__intro" data-el="container (sticky)">
        <p class="pp-eyebrow">Domande frequenti</p>
        <h2 class="pp-h2">{title}</h2>
        <p>Hai altre domande? Chiamaci o scrivici su WhatsApp, ti rispondiamo noi.</p>
        <a class="pp-btn pp-btn--whatsapp" href="https://wa.me/393453430074">{WA_ICON}Scrivici su WhatsApp</a>
      </div>
      <div class="pp-faq__list" data-el="accordion (nativo, con FAQ Schema attivo)">{items}
      </div>
    </div>
  </section>'''


def page(p):
    feats = ''.join(f'''
          <li class="pp-feature pp-stagger"><span class="pp-feature__num">{k + 1:02d}</span><h3>{t}</h3><p>{d}</p></li>''' for k, (t, d) in enumerate(p['features']))
    steps = ''.join(f'''
          <li class="pp-step pp-stagger"><span class="pp-step__dot">{k + 1}</span><h3>{t}</h3><p>{d}</p></li>''' for k, (t, d) in enumerate(p['steps']))
    related = ''.join(f'''
          <li class="pp-stagger"><a class="pp-related__card" href="{r['slug']}.html">
            <span class="pp-related__icon">{icon(r['icon'])}</span>
            <strong>{r['nav']}</strong>
            <span class="pp-related__go" aria-hidden="true">{ARROW}</span>
          </a></li>''' for r in (PAGE_BY_SLUG[s] for s in p['related']))
    intro = ''.join(f'\n          <p>{t}</p>' for t in p['intro'])
    contain = ' pp-page-hero__media--contain' if p.get('img_contain') else ''
    body = f'''
  <!-- ============ HERO PAGINA ============ -->
  <section class="el-section pp-page-hero" data-el="container (2 colonne)">
    <div class="pp-container pp-container--wide pp-page-hero__grid">
      <div class="pp-page-hero__text">
        {crumbs([('Servizi', 'index.html#servizi'), (p['nav'], None)])}
        <p class="pp-eyebrow">{p['eyebrow']}</p>
        <h1 class="pp-h1" data-el="heading (H1)">{p['title']}</h1>
        <p class="pp-page-hero__lead">{p['lead']}</p>
        <div class="pp-page-hero__ctas">
          <a class="pp-btn pp-btn--primary" href="#contatti" data-el="button">Prenota una visita</a>
          <a class="pp-btn pp-btn--ghost" href="index.html#punti-vendita" data-el="button">Trova il negozio {ARROW}</a>
        </div>
      </div>
      <div class="pp-page-hero__media{contain}">
        <figure class="pp-mask pp-page-hero__img" data-el="image · Maschera logo"><img src="{p['img']}" alt="{p['img_alt']}"></figure>
        <span class="pp-page-hero__badge" aria-hidden="true">{icon(p['icon'])}</span>
      </div>
    </div>
  </section>

  <!-- ============ INTRO ============ -->
  <section class="el-section pp-intro" data-el="container (2 colonne)">
    <div class="pp-container pp-container--wide pp-intro__grid">
      <h2 class="pp-h2 pp-reveal">{p['intro_h']}</h2>
      <div class="pp-intro__text pp-reveal">{intro}
      </div>
    </div>
  </section>

  <!-- ============ COSA INCLUDE ============ -->
  <section class="el-section pp-features" data-el="container · griglia 4 colonne (icon-box)">
    <div class="pp-container pp-container--wide">
      <p class="pp-eyebrow pp-eyebrow--light pp-reveal">Cosa trovi da noi</p>
      <ul class="pp-features__grid">{feats}
      </ul>
    </div>
  </section>

  <!-- ============ COME FUNZIONA ============ -->
  <section class="el-section pp-steps" data-el="container · 4 step">
    <div class="pp-container pp-container--wide">
      <div class="pp-section-head">
        <p class="pp-eyebrow">Come funziona</p>
        <h2 class="pp-h2">Passo dopo passo, <br>insieme a te</h2>
      </div>
      <ol class="pp-steps__list">{steps}
      </ol>
    </div>
  </section>
{faq_block(p['faq'])}

  <!-- ============ SCOPRI ANCHE ============ -->
  <section class="el-section pp-related" data-el="container · 3 card link">
    <div class="pp-container pp-container--wide">
      <p class="pp-eyebrow pp-reveal">Scopri anche</p>
      <ul class="pp-related__grid">{related}
      </ul>
    </div>
  </section>
'''
    return doc(f"{p['nav']} · Pispisa L'Ottico, Oristano", p['meta'], body, 'pp-page')


def post_card(post, big=False):
    cls = 'pp-post-card pp-post-card--big' if big else 'pp-post-card pp-stagger'
    contain = ' pp-post-card__img--contain' if post.get('contain') else ''
    return f'''
        <article class="{cls}" data-cat="{post['cat']}">
          <a href="{post['slug']}.html" class="pp-post-card__link">
            <figure class="pp-post-card__img{contain}"><img src="{post['img']}" alt="{post['img_alt']}" loading="lazy"></figure>
            <div class="pp-post-card__body">
              <p class="pp-post-card__meta"><span class="pp-chip">{post['cat']}</span><time datetime="{post['iso']}">{post['date']}</time> · {post['read']} min</p>
              <h3>{post['title']}</h3>
              <p>{post['excerpt']}</p>
              <span class="pp-link">Leggi l’articolo</span>
            </div>
          </a>
        </article>'''


def blog_index():
    cats = []
    for p in POSTS:
        if p['cat'] not in cats:
            cats.append(p['cat'])
    chips = ''.join(f'<button type="button" class="pp-filter" data-filter="{c}">{c}</button>' for c in cats)
    grid = ''.join(post_card(p) for p in POSTS[1:])
    body = f'''
  <!-- ============ BLOG · HERO ============ -->
  <section class="el-section pp-blog-hero" data-el="container">
    <div class="pp-container pp-container--wide">
      {crumbs([('Punto di vista', None)])}
      <div class="pp-blog-hero__grid">
        <div>
          <p class="pp-eyebrow">Il blog di Pispisa L’Ottico</p>
          <h1 class="pp-h1 pp-blog-hero__title">Punto <br>di <span class="pp-blog-hero__o">vista</span></h1>
        </div>
        <p class="pp-page-hero__lead">Consigli, novità e curiosità sulla salute degli occhi, scritti dal nostro team. Per vedere meglio, e capire meglio quello che vedi.</p>
      </div>
    </div>
  </section>

  <!-- ============ BLOG · IN EVIDENZA ============ -->
  <section class="el-section pp-blog" data-el="Loop Grid / Posts (Elementor Pro) · filtro per categoria">
    <div class="pp-container pp-container--wide">
      <div class="pp-blog__filters" role="group" aria-label="Filtra per argomento">
        <button type="button" class="pp-filter is-active" data-filter="*" aria-pressed="true">Tutti</button>{chips}
      </div>
      {post_card(POSTS[0], big=True)}
      <div class="pp-blog__grid">{grid}
      </div>
    </div>
  </section>
'''
    return doc("Punto di vista · Il blog di Pispisa L'Ottico", "Punto di vista, il blog di Pispisa L'Ottico: consigli e novità sulla salute degli occhi, occhiali, lenti a contatto e vista dei bambini.", body, 'pp-page pp-page--blog')


def render_body(blocks):
    out = []
    for kind, val in blocks:
        if kind == 'p':
            out.append(f'<p>{val}</p>')
        elif kind == 'h2':
            out.append(f'<h2>{val}</h2>')
        elif kind in ('ul', 'ol'):
            out.append(f'<{kind}>' + ''.join(f'<li>{x}</li>' for x in val) + f'</{kind}>')
        elif kind == 'quote':
            out.append(f'<blockquote>{val}</blockquote>')
    return '\n        '.join(out)


def article(post):
    others = [p for p in POSTS if p is not post][:3]
    contain = ' pp-article__cover--contain' if post.get('contain') else ''
    body = f'''
  <!-- ============ ARTICOLO ============ -->
  <article class="pp-article" data-el="Single Post (Theme Builder)">
    <header class="pp-container pp-article__head">
      {crumbs([('Punto di vista', 'punto-di-vista.html'), (post['cat'], None)])}
      <p class="pp-post-card__meta"><span class="pp-chip">{post['cat']}</span><time datetime="{post['iso']}">{post['date']}</time> · {post['read']} min di lettura</p>
      <h1 class="pp-h1 pp-article__title">{post['title']}</h1>
      <p class="pp-page-hero__lead">{post['excerpt']}</p>
      <p class="pp-article__author"><span class="pp-review__avatar" aria-hidden="true"><svg><use href="#pp-logo-icon"/></svg></span><span><strong>Team Pispisa L’Ottico</strong><span>Ottici e optometristi a Oristano</span></span></p>
    </header>
    <figure class="pp-container pp-container--wide pp-article__cover{contain}"><img src="{post['img']}" alt="{post['img_alt']}"></figure>
    <div class="pp-container pp-prose" data-el="Post Content">
        {render_body(post['body'])}
      <p class="pp-prose__back"><a class="pp-link" href="punto-di-vista.html">← Tutti gli articoli</a></p>
    </div>
  </article>

  <!-- ============ ALTRI ARTICOLI ============ -->
  <section class="el-section pp-blog pp-blog--more" data-el="Posts (Elementor Pro) · 3 articoli correlati">
    <div class="pp-container pp-container--wide">
      <p class="pp-eyebrow pp-reveal">Continua a leggere</p>
      <div class="pp-blog__grid">{''.join(post_card(p) for p in others)}
      </div>
    </div>
  </section>
'''
    return doc(f"{post['title']} · Punto di vista", post['excerpt'], body, 'pp-page pp-page--article')


def write(name, content):
    with open(os.path.join(ROOT, name), 'w', encoding='utf-8') as f:
        f.write(content)
    print('scritto', name)


for p in PAGES:
    write(p['slug'] + '.html', page(p))
write('punto-di-vista.html', blog_index())
for post in POSTS:
    write(post['slug'] + '.html', article(post))
