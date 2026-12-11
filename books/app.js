/* G OffSec Library — static web app: browse, listen, watch and download. No external calls. */
(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var data = null, filter = 'all', query = '';

  /* ---------- formatting ---------- */
  function mb(bytes) { return bytes >= 1e9 ? (bytes / 1e9).toFixed(1) + ' GB' : bytes >= 1e6 ? (bytes / 1e6).toFixed(bytes >= 1e8 ? 0 : 1) + ' MB' : Math.max(1, Math.round(bytes / 1e3)) + ' KB'; }
  function hm(sec) { var h = Math.floor(sec / 3600), m = Math.round((sec % 3600) / 60); return h ? h + ' h ' + m + ' min' : m + ' min'; }
  function clock(sec) { sec = Math.max(0, Math.floor(sec || 0)); var h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60; return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(s).padStart(2, '0'); }
  function toast(msg) { var t = $('#toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(toast.t); toast.t = setTimeout(function () { t.classList.remove('show'); }, 2600); }
  function hasFormat(b, f) { return f === 'all' || (f === 'audio' ? b.audioSeconds > 0 : !!b.files[f]); }
  function bookUrl(b) { return location.href.split('#')[0] + '#/book/' + b.id; }

  /* ---------- theme ---------- */
  function setTheme(t) {
    document.documentElement.setAttribute('data-theme', t);
    try { localStorage.setItem('gol-theme', t); } catch (e) { /* ignore */ }
    $$('[data-theme-set]').forEach(function (b) { b.setAttribute('aria-checked', String(b.dataset.themeSet === t)); });
  }
  $$('[data-theme-set]').forEach(function (b) { b.addEventListener('click', function () { setTheme(b.dataset.themeSet); }); });
  setTheme(document.documentElement.getAttribute('data-theme') || 'dark');

  /* ---------- share ---------- */
  function share(url, title) {
    if (navigator.share) { navigator.share({ title: title, url: url }).catch(function () {}); return; }
    (navigator.clipboard ? navigator.clipboard.writeText(url) : Promise.reject()).then(function () { toast('Link copied'); }, function () { prompt('Copy this link', url); });
  }
  $('#shareHome').addEventListener('click', function () { share(location.href.split('#')[0], 'G OffSec Library'); });

  /* ---------- home ---------- */
  function badges(b) {
    var out = [];
    if (b.files.pdf) out.push('PDF'); if (b.files.epub) out.push('EPUB');
    if (b.audioSeconds) out.push('AUDIO'); if (b.files.video) out.push('VIDEO');
    return out.map(function (x) { return '<span class="badge' + (x === 'VIDEO' ? ' hot' : '') + '">' + x + '</span>'; }).join('');
  }
  function stats(b) {
    return '<div class="stats"><span><b>' + b.chapters.length + '</b> chapters</span>' +
      (b.pages ? '<span><b>' + b.pages + '</b> pages</span>' : '') +
      (b.audioSeconds ? '<span><b>' + hm(b.audioSeconds) + '</b> audio</span>' : '') + '</div>';
  }
  function renderFeatured() {
    var b = data.books.filter(function (x) { return x.featured; })[0] || data.books[0];
    var f = b.files;
    $('#featured').innerHTML =
      '<a href="#/book/' + b.id + '"><img class="cover" src="' + b.cover + '" alt="Cover of ' + esc(b.title) + '"></a>' +
      '<div><div class="kicker">★ Featured book · ' + esc(b.category) + '</div>' +
      '<h1>' + esc(b.title) + '</h1><p class="tag">' + esc(b.tagline) + ' — by ' + esc(data.author) + '</p>' +
      '<p class="blurb">' + esc(b.blurb) + '</p>' + stats(b) +
      '<div class="actions">' +
      (f.pdf ? '<a class="btn" href="' + f.pdf.href + '" download>⬇ PDF <small>' + mb(f.pdf.size) + '</small></a>' : '') +
      '<a class="btn ghost" href="#/book/' + b.id + '/listen">🎧 Audiobook</a>' +
      (f.video ? '<a class="btn ghost" href="#/book/' + b.id + '/watch">▶ Video book</a>' : '') +
      (f.epub ? '<a class="btn ghost" href="' + f.epub.href + '" download>EPUB <small>' + mb(f.epub.size) + '</small></a>' : '') +
      '<a class="btn ghost" href="#/book/' + b.id + '">All formats →</a>' +
      '</div></div>';
  }
  function renderGrid() {
    if (!data) return;
    var q = query.trim().toLowerCase(), shown = 0;
    $('#grid').innerHTML = data.books.map(function (b) {
      if (!hasFormat(b, filter)) return '';
      var hits = [];
      if (q) {
        var inBook = (b.title + ' ' + b.tagline + ' ' + b.blurb + ' ' + b.category).toLowerCase().indexOf(q) >= 0;
        b.chapters.forEach(function (c, i) { if (c.title.toLowerCase().indexOf(q) >= 0) hits.push({ i: i, t: c.title }); });
        if (!inBook && !hits.length) return '';
      }
      shown++;
      var hitHtml = hits.slice(0, 3).map(function (h) {
        var t = esc(h.t), k = t.toLowerCase().indexOf(esc(q));
        if (k >= 0) t = t.slice(0, k) + '<mark>' + t.slice(k, k + esc(q).length) + '</mark>' + t.slice(k + esc(q).length);
        return '<div class="hit">Ch. ' + (h.i + 1) + ' · ' + t + '</div>';
      }).join('') + (hits.length > 3 ? '<div class="hit">+' + (hits.length - 3) + ' more chapters</div>' : '');
      return '<a class="card" href="#/book/' + b.id + '">' +
        (b.featured ? '<span class="badge hot ribbon">★ FEATURED</span>' : '') +
        '<img class="cover" loading="lazy" src="' + b.cover + '" alt="">' +
        '<h3>' + esc(b.title) + '</h3><p>' + esc(b.tagline) + '</p>' + stats(b) +
        '<div class="badges">' + badges(b) + '</div>' + hitHtml + '</a>';
    }).join('');
    $('#empty').hidden = shown > 0;
  }
  $$('#chips .chip').forEach(function (c) {
    c.addEventListener('click', function () {
      filter = c.dataset.f;
      $$('#chips .chip').forEach(function (x) { x.classList.toggle('on', x === c); x.setAttribute('aria-pressed', String(x === c)); });
      renderGrid();
    });
  });
  $('#q').addEventListener('input', function (e) {
    query = e.target.value;
    if (data && !$('#detail').hidden) location.hash = '#/';
    renderGrid();
  });

  /* ---------- detail ---------- */
  function renderDetail(b, tab) {
    var f = b.files, tabs = [['download', 'Download'], ['listen', 'Listen'], ['read', 'Read']];
    if (f.video) tabs.splice(1, 0, ['watch', 'Watch']);
    if (!tabs.some(function (t) { return t[0] === tab; })) tab = 'download';
    var el = $('#detail');
    el.innerHTML = '<a class="back" href="#/">← All books</a>' +
      '<div class="featured"><img class="cover" src="' + b.cover + '" alt="Cover of ' + esc(b.title) + '">' +
      '<div><div class="kicker">' + esc(b.category) + (b.featured ? ' · ★ Featured' : '') + '</div><h1>' + esc(b.title) + '</h1>' +
      '<p class="tag">' + esc(b.tagline) + ' — by ' + esc(data.author) + '</p><p class="blurb">' + esc(b.blurb) + '</p>' + stats(b) +
      '<div class="actions">' + (f.pdf ? '<a class="btn" href="' + f.pdf.href + '" download>⬇ Download PDF</a>' : '') +
      '<button class="btn ghost" data-act="playall">▶ Play audiobook</button><button class="btn ghost" data-act="share">🔗 Share</button></div></div></div>' +
      '<div class="tabs" role="tablist">' + tabs.map(function (t) {
        return '<a class="tab" role="tab" aria-selected="' + (t[0] === tab) + '" href="#/book/' + b.id + '/' + t[0] + '">' + t[1] + '</a>';
      }).join('') + '</div><div class="panel" id="panel"></div>';
    var p = $('#panel');
    if (tab === 'download') p.innerHTML = downloadsHtml(b);
    if (tab === 'listen') p.innerHTML = chaptersHtml(b);
    if (tab === 'watch') p.innerHTML = '<div class="video-wrap"><video controls preload="metadata" poster="' + b.cover + '" src="' + f.video.href + '"></video></div>' +
      '<p class="note">The full narrated book as one video, with a title card for each of the ' + b.chapters.length + ' chapters (' + hm(b.audioSeconds) + '). Use the chapter list under Listen to jump to a chapter, or <a href="' + f.video.href + '" download>download the MP4</a> (' + mb(f.video.size) + ') to watch offline.</p>';
    if (tab === 'read') p.innerHTML = (f.pdf ? '<iframe class="pdf-frame" title="' + esc(b.title) + ' PDF" src="' + f.pdf.href + '#view=FitH"></iframe>' : '') +
      '<p class="note">Prefer a phone-friendly reader with read-along audio? <a href="../">Open the online reader</a>. On mobile, the PDF may open in your browser\'s viewer instead.</p>';
    el.querySelector('[data-act="share"]').addEventListener('click', function () { share(bookUrl(b), b.title + ' — ' + data.author); });
    el.querySelector('[data-act="playall"]').addEventListener('click', function () { play(b, 0); });
    $$('[data-play]', el).forEach(function (btn) { btn.addEventListener('click', function () { play(b, +btn.dataset.play); }); });
    var z = el.querySelector('[data-act="zip"]'); if (z) z.addEventListener('click', function () { zipAudio(b, z); });
    markPlaying();
  }
  function downloadsHtml(b) {
    var f = b.files, rows = [];
    if (f.pdf) rows.push(['📕', 'PDF ebook', (b.pages || '') + ' pages · A4 · print-ready, diagrams included', '<a class="btn" href="' + f.pdf.href + '" download>⬇ PDF <small>' + mb(f.pdf.size) + '</small></a>']);
    if (f.epub) rows.push(['📗', 'EPUB ebook', 'Reflowable for Kindle (via Send to Kindle), Apple Books, Kobo and Google Play Books', '<a class="btn ghost" href="' + f.epub.href + '" download>⬇ EPUB <small>' + mb(f.epub.size) + '</small></a>']);
    if (b.audioSeconds) rows.push(['🎧', 'Audiobook', hm(b.audioSeconds) + ' of narration in ' + b.chapters.length + ' MP3 chapters. Download all as one ZIP, or pick chapters under Listen.<div class="progress" hidden><i></i></div>',
      '<button class="btn ghost" data-act="zip">⬇ All MP3s (ZIP) <small>' + mb(b.audioBytes) + '</small></button><a class="btn ghost" href="#/book/' + b.id + '/listen">Chapters</a>']);
    if (f.video) rows.push(['🎬', 'Video book', 'MP4 with chapter title cards and embedded chapter markers · ' + hm(b.audioSeconds), '<a class="btn ghost" href="' + f.video.href + '" download>⬇ MP4 <small>' + mb(f.video.size) + '</small></a><a class="btn ghost" href="#/book/' + b.id + '/watch">Watch</a>']);
    rows.push(['📱', 'Android app', 'All six books offline with read-along narration', '<a class="btn ghost" href="' + data.apk + '" rel="noopener">Get APK</a>']);
    return '<div class="dl-list">' + rows.map(function (r) {
      return '<div class="dl"><div class="ico" aria-hidden="true">' + r[0] + '</div><div><h4>' + r[1] + '</h4><p>' + r[2] + '</p></div><div class="row">' + r[3] + '</div></div>';
    }).join('') + '</div>';
  }
  function chaptersHtml(b) {
    return '<div class="chapters">' + b.chapters.map(function (c, i) {
      return '<div class="chap" data-ch="' + b.id + ':' + i + '"><span class="n">' + String(i + 1).padStart(2, '0') + '</span><span class="t">' + esc(c.title) + '</span>' +
        '<span class="d">' + (c.seconds ? clock(c.seconds) : '') + '</span><span class="chap-actions">' +
        (c.audio ? '<button class="icon-btn" data-play="' + i + '" aria-label="Play chapter ' + (i + 1) + '">▶</button><a class="icon-btn" href="' + c.audio + '" download="' + b.slug + '-' + String(i + 1).padStart(2, '0') + '.mp3" aria-label="Download chapter ' + (i + 1) + ' MP3">⬇</a>' : '') +
        '</span></div>';
    }).join('') + '</div>';
  }

  /* ---------- audio player ---------- */
  var audio = $('#audio'), cur = null, rates = [1, 1.25, 1.5, 1.75, 2, 0.75];
  function play(b, i) {
    var c = b.chapters[i]; if (!c || !c.audio) return;
    if (cur && cur.b === b && cur.i === i) { audio.paused ? audio.play() : audio.pause(); return; }
    cur = { b: b, i: i };
    audio.src = c.audio; audio.play().catch(function () {});
    $('#player').hidden = false; document.body.classList.add('has-player');
    $('#plCover').src = b.cover; $('#plTitle').textContent = c.title;
    $('#plSub').textContent = b.title + ' · Chapter ' + (i + 1) + ' of ' + b.chapters.length;
    if ('mediaSession' in navigator) {
      navigator.mediaSession.metadata = new MediaMetadata({ title: c.title, artist: data.author, album: b.title });
      navigator.mediaSession.setActionHandler('previoustrack', function () { step(-1); });
      navigator.mediaSession.setActionHandler('nexttrack', function () { step(1); });
    }
    try { localStorage.setItem('gol-last', JSON.stringify({ id: b.id, i: i })); } catch (e) { /* ignore */ }
    markPlaying();
  }
  function step(d) { if (!cur) return; var n = cur.i + d; if (n < 0 || n >= cur.b.chapters.length) return; play(cur.b, n); }
  function markPlaying() {
    $$('.chap').forEach(function (r) { r.classList.toggle('playing', !!cur && r.dataset.ch === cur.b.id + ':' + cur.i); });
    $$('[data-play]').forEach(function (btn) {
      var on = cur && btn.closest('.chap').dataset.ch === cur.b.id + ':' + cur.i && !audio.paused;
      btn.textContent = on ? '❚❚' : '▶';
      btn.setAttribute('aria-label', (on ? 'Pause' : 'Play') + ' chapter ' + (+btn.dataset.play + 1));
    });
  }
  function syncPlayBtn() { var p = audio.paused; $('#plPlay').textContent = p ? '▶' : '❚❚'; $('#plPlay').setAttribute('aria-label', p ? 'Play' : 'Pause'); markPlaying(); }
  audio.addEventListener('play', syncPlayBtn);
  audio.addEventListener('pause', syncPlayBtn);
  audio.addEventListener('ended', function () { if (cur && cur.i < cur.b.chapters.length - 1) step(1); });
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
  $('#plClose').addEventListener('click', function () { audio.pause(); $('#player').hidden = true; document.body.classList.remove('has-player'); cur = null; markPlaying(); });

  /* ---------- "download all audio" as an uncompressed ZIP, built in the browser ---------- */
  var CRC = (function () { var t = new Uint32Array(256); for (var n = 0; n < 256; n++) { var c = n; for (var k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  function crc32(u8) { var c = 0xFFFFFFFF; for (var i = 0; i < u8.length; i++) c = CRC[(c ^ u8[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }
  function zipAudio(b, btn) {
    var bar = btn.closest('.dl').querySelector('.progress'), fill = bar.querySelector('i');
    var items = b.chapters.map(function (c, i) { return c.audio ? { url: c.audio, name: b.slug + '/' + String(i + 1).padStart(2, '0') + ' - ' + c.title.replace(/[\\/:*?"<>|]/g, '').slice(0, 80) + '.mp3', size: c.size } : null; }).filter(Boolean);
    var total = items.reduce(function (s, x) { return s + x.size; }, 0), done = 0;
    btn.setAttribute('aria-busy', 'true'); bar.hidden = false;
    var parts = [], central = [], offset = 0, enc = new TextEncoder();
    (function next(k) {
      if (k === items.length) return finish();
      fetch(items[k].url).then(function (r) { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }).then(function (buf) {
        var data = new Uint8Array(buf), name = enc.encode(items[k].name), crc = crc32(data);
        var h = new DataView(new ArrayBuffer(30));
        h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x0800, true); h.setUint16(8, 0, true); h.setUint16(12, 0x5C21, true);
        h.setUint32(14, crc, true); h.setUint32(18, data.length, true); h.setUint32(22, data.length, true); h.setUint16(26, name.length, true);
        var c = new DataView(new ArrayBuffer(46));
        c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true); c.setUint16(6, 20, true); c.setUint16(8, 0x0800, true); c.setUint16(14, 0x5C21, true);
        c.setUint32(16, crc, true); c.setUint32(20, data.length, true); c.setUint32(24, data.length, true); c.setUint16(28, name.length, true); c.setUint32(42, offset, true);
        parts.push(h.buffer, name, data); central.push(c.buffer, name);
        offset += 30 + name.length + data.length;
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

  /* ---------- router ---------- */
  function route() {
    var m = location.hash.match(/^#\/book\/([\w-]+)(?:\/(\w+))?/);
    var b = m && data.books.filter(function (x) { return x.id === m[1]; })[0];
    $('#home').hidden = !!b; $('#detail').hidden = !b;
    if (b) { renderDetail(b, m[2]); document.title = b.title + ' — G OffSec Library'; if (!m[2]) window.scrollTo(0, 0); }
    else { document.title = 'G OffSec Library — Books by ' + data.author; }
  }
  window.addEventListener('hashchange', route);

  fetch('catalog.json').then(function (r) { return r.json(); }).then(function (d) {
    data = d;
    $('#author').textContent = d.author; $('#apk').href = d.apk;
    renderFeatured(); renderGrid(); route();
  }).catch(function () { $('#grid').innerHTML = '<p class="empty">Could not load the library. Please refresh.</p>'; });
})();
