/* Threat Modeling — single-book download page. Static, no external calls. */
(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var data = null, book = null;

  function mb(bytes) { return bytes >= 1e6 ? (bytes / 1e6).toFixed(bytes >= 1e8 ? 0 : 1) + ' MB' : Math.max(1, Math.round(bytes / 1e3)) + ' KB'; }
  function hm(sec) { var h = Math.floor(sec / 3600), m = Math.round((sec % 3600) / 60); return h ? h + ' h ' + m + ' min' : m + ' min'; }
  function clock(sec) { sec = Math.max(0, Math.floor(sec || 0)); var h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60; return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(s).padStart(2, '0'); }
  function toast(msg) { var t = $('#toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(toast.t); toast.t = setTimeout(function () { t.classList.remove('show'); }, 2600); }
  function pad(n) { return String(n).padStart(2, '0'); }

  /* ---------- theme ---------- */
  function setTheme(t) {
    document.documentElement.setAttribute('data-theme', t);
    try { localStorage.setItem('gol-theme', t); } catch (e) { /* ignore */ }
    $$('[data-theme-set]').forEach(function (b) { b.setAttribute('aria-checked', String(b.dataset.themeSet === t)); });
  }
  $$('[data-theme-set]').forEach(function (b) { b.addEventListener('click', function () { setTheme(b.dataset.themeSet); }); });
  setTheme(document.documentElement.getAttribute('data-theme') || 'dark');

  /* ---------- share ---------- */
  function share() {
    var url = location.href.split('#')[0], title = book.title + ' — ' + data.author;
    if (navigator.share) { navigator.share({ title: title, url: url }).catch(function () {}); return; }
    (navigator.clipboard ? navigator.clipboard.writeText(url) : Promise.reject()).then(function () { toast('Link copied'); }, function () { prompt('Copy this link', url); });
  }

  /* ---------- render ---------- */
  function renderHero() {
    var b = book, f = b.files;
    $('#top').innerHTML =
      '<div class="cover-stage"><img class="cover" src="' + b.cover + '" alt="Cover of ' + esc(b.title) + ' by ' + esc(data.author) + '"></div>' +
      '<div>' + (b.series ? '<p class="series">' + esc(b.series) + '</p>' : '') +
      '<h1>' + esc(b.title) + (b.subtitle ? '<span class="sub">' + esc(b.subtitle) + '</span>' : '') + '</h1>' +
      '<div class="rule"></div>' +
      '<p class="blurb">' + esc(b.blurb) + '</p>' +
      '<div class="tags"><span class="tag-b"><b>50</b>scenarios</span><span class="tag-b"><b>8</b>method runbooks</span><span class="tag-b"><b>50</b>architecture diagrams</span><span class="tag-b"><b>STRIDE</b>· PASTA · LINDDUN</span></div>' +
      '<p class="byline-caps">' + esc(data.author) + '</p>' + (b.motto ? '<p class="motto">' + esc(b.motto) + '</p>' : '') +
      '<div class="actions">' +
      (f.pdf ? '<a class="btn" href="' + f.pdf.href + '" download>⬇ Download PDF <small>' + mb(f.pdf.size) + '</small></a>' : '') +
      '<a class="btn ghost" href="#listen">🎧 Listen</a>' +
      (f.video ? '<a class="btn ghost" href="#watch">▶ Watch</a>' : '') +
      '<a class="btn ghost" href="#formats">All formats</a>' +
      '</div>' + (b.edition ? '<p class="edition">Edition ' + esc(b.edition) + ' · Free · No sign-up</p>' : '') + '</div>';
    var models = b.sections.filter(function (s) { return s.code.indexOf('SC') === 0; }).length;
    var runbooks = b.sections.length - models;
    $('#statband').innerHTML = [[models, 'worked threat models'], [runbooks, 'method runbooks'], [b.pages, 'pages in print'], [hm(b.audioSeconds), 'of narration']]
      .map(function (s) { return '<div><b>' + s[0] + '</b><span>' + s[1] + '</span></div>'; }).join('');
    $('#dockCover').src = b.cover;
    if (f.pdf) { $('#dockPdf').href = f.pdf.href; $('#ctaPdf').href = f.pdf.href; $('#ctaPdf').setAttribute('download', ''); $('#peekPdf').href = f.pdf.href; }
  }

  function renderFormats() {
    var b = book, f = b.files, cards = [];
    if (f.pdf) cards.push(['📕', 'PDF · original edition', 'The book exactly as published: ' + b.pages + ' pages, A4, every diagram' + (b.edition ? ', edition ' + esc(b.edition) : '') + '.', '<a class="btn" href="' + f.pdf.href + '" download>⬇ PDF <small>' + mb(f.pdf.size) + '</small></a>']);
    if (f.epub) cards.push(['📗', 'EPUB', 'Reflowable ebook for Apple Books, Kobo, Google Play Books and Kindle (Send to Kindle).', '<a class="btn ghost" href="' + f.epub.href + '" download>⬇ EPUB <small>' + mb(f.epub.size) + '</small></a>']);
    if (b.audioSeconds) cards.push(['🎧', 'Audiobook', hm(b.audioSeconds) + ' of narration in ' + b.chapters.length + ' MP3 chapters.<div class="progress" hidden><i></i></div>', '<button class="btn ghost" data-act="zip">⬇ All MP3s (ZIP) <small>' + mb(b.audioBytes) + '</small></button>']);
    if (f.video) cards.push(['🎬', 'Video book', 'One MP4 with a title card and chapter marker for every chapter.', '<a class="btn ghost" href="' + f.video.href + '" download>⬇ MP4 <small>' + mb(f.video.size) + '</small></a>']);
    $('#formatGrid').innerHTML = cards.map(function (c) {
      return '<div class="fmt"><div class="ico" aria-hidden="true">' + c[0] + '</div><h3>' + c[1] + '</h3><p>' + c[2] + '</p><div class="fmt-act">' + c[3] + '</div></div>';
    }).join('');
    var z = $('[data-act="zip"]'); if (z) z.addEventListener('click', function () { zipAudio(z); });
  }

  function renderWatch() {
    var v = book.files.video;
    if (!v) { $('#watch').hidden = true; return; }
    $('#watchNote').textContent = 'The whole book, narrated, with a title card for each of the ' + book.chapters.length + ' chapters. ' + hm(book.audioSeconds) + '.';
    $('#watchBox').innerHTML = '<div class="video-wrap"><video controls preload="metadata" playsinline poster="' + (book.poster || '') + '" src="' + v.href + '"></video></div>' +
      '<div class="jump" id="jump"></div>';
    var vid = $('#watchBox video'), starts = v.chapters || [], t = 0;
    $('#jump').innerHTML = '<span class="mono">Jump to:</span>' + book.chapters.map(function (c, i) {
      var start = starts[i] != null ? starts[i] : t; t += c.seconds || 0;
      return '<button class="chip" data-t="' + start + '" title="' + esc(c.title) + '" aria-label="Jump to chapter ' + (i + 1) + ': ' + esc(c.title) + '">' + pad(i + 1) + '</button>';
    }).join('');
    $$('#jump [data-t]').forEach(function (btn) {
      btn.addEventListener('click', function () { vid.currentTime = +btn.dataset.t; vid.play().catch(function () {}); if (!audio.paused) audio.pause(); });
    });
    vid.addEventListener('play', function () { if (!audio.paused) audio.pause(); });
  }

  function renderListen() {
    $('#listenNote').textContent = hm(book.audioSeconds) + ' of narration. Play here, or download any chapter as an MP3.';
    $('#chapterList').innerHTML = book.chapters.map(function (c, i) {
      return '<div class="chap" data-i="' + i + '"><span class="n">' + pad(i + 1) + '</span><span class="t">' + esc(c.title) + '</span>' +
        '<span class="d">' + (c.seconds ? clock(c.seconds) : '') + '</span><span class="chap-actions">' +
        (c.audio ? '<button class="icon-btn" data-play="' + i + '" aria-label="Play chapter ' + (i + 1) + '">▶</button><a class="icon-btn" href="' + c.audio + '" download="' + book.slug + '-' + pad(i + 1) + '.mp3" aria-label="Download chapter ' + (i + 1) + ' MP3">⬇</a>' : '') +
        '</span></div>';
    }).join('');
    $$('[data-play]').forEach(function (btn) { btn.addEventListener('click', function () { play(+btn.dataset.play); }); });
  }

  function renderModels() {
    var models = book.sections.filter(function (s) { return s.code.indexOf('SC') === 0; });
    var domains = ['All'].concat(models.map(function (m) { return m.domain; }).filter(function (d, i, a) { return a.indexOf(d) === i; }));
    $('#domainChips').innerHTML = domains.map(function (d, i) { return '<button class="chip' + (i ? '' : ' on') + '" aria-pressed="' + !i + '" data-d="' + esc(d) + '">' + esc(d) + '</button>'; }).join('');
    function draw(d) {
      $('#modelGrid').innerHTML = models.filter(function (m) { return d === 'All' || m.domain === d; }).map(function (m) {
        return '<button class="model" data-ch="' + (m.chapter - 1) + '"><span class="code">' + esc(m.code) + '</span><span class="mt">' + esc(m.title) + '</span><span class="md">' + esc(m.domain) + ' · ch. ' + m.chapter + ' ▶</span></button>';
      }).join('');
      $$('#modelGrid .model').forEach(function (el) { el.addEventListener('click', function () { play(+el.dataset.ch, true); }); });
    }
    $$('#domainChips .chip').forEach(function (c) {
      c.addEventListener('click', function () {
        $$('#domainChips .chip').forEach(function (x) { x.classList.toggle('on', x === c); x.setAttribute('aria-pressed', String(x === c)); });
        draw(c.dataset.d);
      });
    });
    draw('All');
  }

  function renderToc() {
    // group chapters under the "Part …" chapter that opens them
    var groups = [];
    book.chapters.forEach(function (c, i) {
      if (/^Part /.test(c.title) || !groups.length) groups.push({ title: c.title, from: i, to: i });
      else groups[groups.length - 1].to = i;
    });
    $('#toc').innerHTML = groups.map(function (g) {
      var lines = [];
      for (var i = g.from; i <= g.to; i++) {
        var t = book.chapters[i].title;
        if (i !== g.from && !/^(SC|TM-R)/.test(t)) lines.push('<li>' + esc(t) + '</li>');
      }
      book.sections.forEach(function (s) {
        if (s.chapter - 1 >= g.from && s.chapter - 1 <= g.to) lines.push('<li><span class="mono">' + esc(s.code) + '</span> ' + esc(s.title) + '</li>');
      });
      var parts = g.title.split(' — ');
      return '<div class="toc-card"><div class="kicker">' + esc(parts.length > 1 ? parts[0] : 'Chapter ' + (g.from + 1)) + '</div><h3>' + esc(parts[1] || parts[0]) + '</h3>' + (lines.length ? '<ul>' + lines.join('') + '</ul>' : '') + '</div>';
    }).join('');
  }

  function renderPeek() {
    // heading, opening paragraph and architecture diagram of the first worked model
    fetch('../content/' + book.id + '/011.html').then(function (r) { return r.text(); }).then(function (html) {
      var doc = new DOMParser().parseFromString(html, 'text/html');
      var h2 = doc.querySelector('h2'), out = [];
      if (h2) out.push(h2.outerHTML);
      for (var n = h2 && h2.nextElementSibling; n && n.tagName !== 'H2' && out.length < 4; n = n.nextElementSibling) {
        if (/^\s*\|/.test(n.textContent)) continue; // skip raw table markup
        var svg = n.tagName === 'svg' ? n : n.querySelector('svg');
        if (svg) { out.push('<figure>' + svg.outerHTML + '</figure>'); break; }
        if (n.tagName === 'P') out.push(n.outerHTML);
      }
      $('#peekBox').innerHTML = out.join('');
    }).catch(function () { $('#peek').hidden = true; });
  }

  /* ---------- audio player ---------- */
  var audio = $('#audio'), cur = -1, rates = [1, 1.25, 1.5, 1.75, 2, 0.75];
  function play(i, fromModel) {
    var c = book.chapters[i]; if (!c || !c.audio) return;
    if (cur === i && !fromModel) { audio.paused ? audio.play() : audio.pause(); return; }
    if (cur !== i) { cur = i; audio.src = c.audio; }
    audio.play().catch(function () {});
    var v = $('#watchBox video'); if (v && !v.paused) v.pause();
    $('#player').hidden = false; document.body.classList.add('has-player');
    $('#plCover').src = book.cover; $('#plTitle').textContent = c.title;
    $('#plSub').textContent = book.title + ' · Chapter ' + (i + 1) + ' of ' + book.chapters.length;
    if ('mediaSession' in navigator) {
      navigator.mediaSession.metadata = new MediaMetadata({ title: c.title, artist: data.author, album: book.title });
      navigator.mediaSession.setActionHandler('previoustrack', function () { step(-1); });
      navigator.mediaSession.setActionHandler('nexttrack', function () { step(1); });
    }
    if (fromModel) toast('Playing chapter ' + (i + 1));
    markPlaying();
  }
  function step(d) { var n = cur + d; if (cur < 0 || n < 0 || n >= book.chapters.length) return; play(n); }
  function markPlaying() {
    $$('.chap').forEach(function (r) { r.classList.toggle('playing', +r.dataset.i === cur); });
    $$('[data-play]').forEach(function (btn) {
      var on = +btn.dataset.play === cur && !audio.paused;
      btn.textContent = on ? '❚❚' : '▶';
      btn.setAttribute('aria-label', (on ? 'Pause' : 'Play') + ' chapter ' + (+btn.dataset.play + 1));
    });
  }
  function syncPlayBtn() { var p = audio.paused; $('#plPlay').textContent = p ? '▶' : '❚❚'; $('#plPlay').setAttribute('aria-label', p ? 'Play' : 'Pause'); markPlaying(); }
  audio.addEventListener('play', syncPlayBtn);
  audio.addEventListener('pause', syncPlayBtn);
  audio.addEventListener('ended', function () { step(1); });
  audio.addEventListener('timeupdate', function () {
    $('#plCur').textContent = clock(audio.currentTime); $('#plDur').textContent = clock(audio.duration);
    if (audio.duration) $('#plBar').value = Math.round(audio.currentTime / audio.duration * 1000);
  });
  $('#plBar').addEventListener('input', function (e) { if (audio.duration) audio.currentTime = e.target.value / 1000 * audio.duration; });
  $('#plPlay').addEventListener('click', function () { audio.paused ? audio.play() : audio.pause(); });
  $('#plPrev').addEventListener('click', function () { step(-1); });
  $('#plNext').addEventListener('click', function () { step(1); });
  $('#plRate').addEventListener('click', function () {
    var r = rates[(rates.indexOf(audio.playbackRate) + 1) % rates.length]; audio.playbackRate = r; $('#plRate').textContent = r + '×';
  });
  $('#plClose').addEventListener('click', function () { audio.pause(); $('#player').hidden = true; document.body.classList.remove('has-player'); cur = -1; markPlaying(); });

  /* ---------- "download all audio" as an uncompressed ZIP, built in the browser ---------- */
  var CRC = (function () { var t = new Uint32Array(256); for (var n = 0; n < 256; n++) { var c = n; for (var k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  function crc32(u8) { var c = 0xFFFFFFFF; for (var i = 0; i < u8.length; i++) c = CRC[(c ^ u8[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }
  function zipAudio(btn) {
    var b = book, bar = btn.closest('.fmt').querySelector('.progress'), fill = bar.querySelector('i');
    var items = b.chapters.map(function (c, i) { return c.audio ? { url: c.audio, name: b.slug + '/' + pad(i + 1) + ' - ' + c.title.replace(/[\\/:*?"<>|]/g, '').slice(0, 80) + '.mp3', size: c.size } : null; }).filter(Boolean);
    var total = items.reduce(function (s, x) { return s + x.size; }, 0), done = 0;
    btn.setAttribute('aria-busy', 'true'); bar.hidden = false;
    var parts = [], central = [], offset = 0, enc = new TextEncoder();
    (function next(k) {
      if (k === items.length) return finish();
      fetch(items[k].url).then(function (r) { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }).then(function (buf) {
        var u8 = new Uint8Array(buf), name = enc.encode(items[k].name), crc = crc32(u8);
        var h = new DataView(new ArrayBuffer(30));
        h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x0800, true); h.setUint16(12, 0x5C21, true);
        h.setUint32(14, crc, true); h.setUint32(18, u8.length, true); h.setUint32(22, u8.length, true); h.setUint16(26, name.length, true);
        var c = new DataView(new ArrayBuffer(46));
        c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true); c.setUint16(6, 20, true); c.setUint16(8, 0x0800, true); c.setUint16(14, 0x5C21, true);
        c.setUint32(16, crc, true); c.setUint32(20, u8.length, true); c.setUint32(24, u8.length, true); c.setUint16(28, name.length, true); c.setUint32(42, offset, true);
        parts.push(h.buffer, name, u8); central.push(c.buffer, name);
        offset += 30 + name.length + u8.length;
        done += items[k].size; fill.style.width = Math.round(done / total * 100) + '%';
        next(k + 1);
      }).catch(function () { btn.removeAttribute('aria-busy'); bar.hidden = true; toast('Download failed — check your connection and try again'); });
    })(0);
    function finish() {
      var cdSize = central.reduce(function (s, x) { return s + x.byteLength; }, 0), end = new DataView(new ArrayBuffer(22));
      end.setUint32(0, 0x06054b50, true); end.setUint16(8, items.length, true); end.setUint16(10, items.length, true);
      end.setUint32(12, cdSize, true); end.setUint32(16, offset, true);
      var blob = new Blob(parts.concat(central, [end.buffer]), { type: 'application/zip' });
      var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = b.slug + '-audiobook.zip';
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 60000);
      btn.removeAttribute('aria-busy'); toast('Audiobook ZIP ready'); setTimeout(function () { bar.hidden = true; }, 1500);
    }
  }

  /* ---------- polish: reveal on scroll, active section in the nav, mobile download dock ---------- */
  function enhance() {
    var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    if ('IntersectionObserver' in window && !reduce) {
      var ro = new IntersectionObserver(function (es) {
        es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); ro.unobserve(e.target); } });
      }, { rootMargin: '0px 0px -8% 0px' });
      $$('.reveal').forEach(function (el) { el.classList.add('pre'); ro.observe(el); });
    }
    if ('IntersectionObserver' in window) {
      var links = $$('.sections a');
      var so = new IntersectionObserver(function (es) {
        es.forEach(function (e) {
          if (!e.isIntersecting) return;
          links.forEach(function (a) { a.classList.toggle('active', a.getAttribute('href') === '#' + e.target.id); });
        });
      }, { rootMargin: '-45% 0px -50% 0px' });
      links.forEach(function (a) { var t = document.getElementById(a.getAttribute('href').slice(1)); if (t) so.observe(t); });
      var dock = $('#dock');
      var ho = new IntersectionObserver(function (es) { dock.hidden = es[0].isIntersecting; });
      ho.observe($('#top'));
    }
  }

  $('#shareBtn').addEventListener('click', function () { if (book) share(); });

  fetch('catalog.json').then(function (r) { return r.json(); }).then(function (d) {
    data = d; book = d.books[0];
    renderHero(); renderFormats(); renderWatch(); renderListen(); renderModels(); renderPeek(); renderToc();
    enhance();
    if (location.hash && location.hash.length > 1) { var t = document.getElementById(location.hash.slice(1)); if (t) t.scrollIntoView(); }
  }).catch(function () { $('#top').innerHTML = '<p class="empty">Could not load the book. Please refresh.</p>'; });
})();
