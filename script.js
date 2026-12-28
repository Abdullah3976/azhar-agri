/* AZHAR AGRI landing page — interactions
   بيانات الإصدارات كلها في updates.json — أي نسخة جديدة تتعدّل هناك بس. */
(function () {
  'use strict';

  /* ---------- reveal on scroll ---------- */
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function observeReveals(nodes) {
    var els = Array.prototype.slice.call(nodes).filter(function (el) {
      return el.classList.contains('reveal') && !el.classList.contains('is-in');
    });
    if (!els.length) return;

    if ('IntersectionObserver' in window && !reduceMotion) {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry, i) {
          if (!entry.isIntersecting) return;
          var el = entry.target;
          setTimeout(function () { el.classList.add('is-in'); }, Math.min(i * 70, 210));
          io.unobserve(el);
        });
      }, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });
      els.forEach(function (el) { io.observe(el); });
    } else {
      els.forEach(function (el) { el.classList.add('is-in'); });
    }
  }

  observeReveals(document.querySelectorAll('.reveal'));

  /* ---------- version data (single source of truth: updates.json) ---------- */
  var btn = document.getElementById('downloadBtn');
  var metaLine = document.getElementById('metaLine');
  var ctaMeta = document.getElementById('ctaMeta');
  var APK_FALLBACK = btn ? btn.getAttribute('href') : '';
  var apkUrl = APK_FALLBACK;
  var apkFileName = 'AZHAR-AGRI.apk';

  function text(el, value) { if (el && value) el.textContent = value; }

  function formatSize(size) {
    if (!size) return '';
    var m = String(size).match(/([\d.]+)/);
    return m ? '~' + m[1] + ' ميجا' : size;
  }

  function applyUpdates(data) {
    var versions = (data && data.versions) || [];
    var current = null;
    for (var i = 0; i < versions.length; i++) {
      if (versions[i] && versions[i].version === (data && data.latest)) { current = versions[i]; break; }
    }
    if (!current) current = versions[0];
    if (!current) return;

    if (current.url) {
      apkUrl = current.url;
      if (btn) {
        btn.setAttribute('href', apkUrl);
        btn.setAttribute('download', apkFileName);
      }
    }

    var altLine = document.getElementById('altLine');
    var btn32 = document.getElementById('downloadBtn32');
    if (altLine && btn32) {
      if (current.url32) {
        btn32.setAttribute('href', current.url32);
        btn32.setAttribute('download', 'AZHAR-AGRI-32bit.apk');
        altLine.hidden = false;
        // كشف 32 بت من المتصفح: بنغيّر الزرار الأساسي بس لو المتصفح قالها
        // صريحة. لو مش متأكدين بنسيب الأساسي 64 والزرار التاني ظاهر.
        pickByBitness(current.url32, current.url);
      } else {
        altLine.hidden = true;
      }
    }

    text(metaLine, 'الإصدار ' + current.version + ' · أندرويد · الحجم ' + formatSize(current.size) +
      ' · مش محتاج حساب على جوجل بلاي');
    text(ctaMeta, 'الإصدار ' + current.version + ' · أندرويد · ' + formatSize(current.size) + ' · مجاني للطلاب.');
  }

  /// bitness من userAgentData: '32' معناها المتصفح نفسه 32 بت، يعني الجهاز
  /// غالبًا 32 بت بس. بنستخدمها بس لما تكون صريحة، ومنخمّنش غير كده.
  function pickByBitness(url32, url64) {
    try {
      var ua = navigator.userAgentData;
      if (!ua || !ua.getHighEntropyValues || !url32) return;
      ua.getHighEntropyValues(['bitness']).then(function (v) {
        if (String(v && v.bitness) !== '32') return;
        apkUrl = url32;
        apkFileName = 'AZHAR-AGRI-32bit.apk';
        if (btn) {
          btn.setAttribute('href', url32);
          btn.setAttribute('download', apkFileName);
        }
        var altLabel = document.getElementById('altLabel');
        var btn32 = document.getElementById('downloadBtn32');
        if (altLabel && url64) {
          altLabel.textContent = 'موبايلك بياخد نسخة 64 بت؟ نزّل النسخة الكاملة';
          if (btn32) {
            btn32.setAttribute('href', url64);
            btn32.setAttribute('download', 'AZHAR-AGRI-64bit.apk');
          }
        }
      }).catch(function () {});
    } catch (e) {}
  }

  /* ---------- download with progress ---------- */
  function wireDownload() {
    if (!btn) return;

    var status = document.getElementById('dlStatus');
    var track = document.getElementById('dlTrack');
    var fill = document.getElementById('dlFill');
    var textEl = document.getElementById('dlText');
    var label = btn.querySelector('.btn-label');
    var busy = false;

    function setLabel(t) { if (label) label.textContent = t; }

    function setDeterminate(pct) {
      track.classList.remove('is-indeterminate');
      status.classList.remove('is-done');
      fill.style.width = Math.max(0, Math.min(100, pct)).toFixed(1) + '%';
    }

    function setIndeterminate(msg) {
      track.classList.add('is-indeterminate');
      status.classList.remove('is-done');
      textEl.textContent = msg;
    }

    function setDone(msg) {
      track.classList.remove('is-indeterminate');
      status.classList.add('is-done');
      fill.style.width = '100%';
      textEl.textContent = msg;
    }

    function saveBlob(blob) {
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url;
      a.download = apkFileName;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(function () { URL.revokeObjectURL(url); }, 60000);
    }

    function nativeDownload() {
      var a = document.createElement('a');
      a.href = apkUrl;
      a.download = apkFileName;
      a.rel = 'noopener';
      document.body.appendChild(a);
      a.click();
      a.remove();
    }

    btn.addEventListener('click', function (event) {
      event.preventDefault();
      if (busy) return;
      busy = true;

      status.hidden = false;
      setDeterminate(0);
      setIndeterminate('جاري تجهيز التحميل…');
      setLabel('جاري التحميل…');

      fetch(apkUrl, { cache: 'no-store', credentials: 'omit' })
        .then(function (res) {
          var total = Number(res.headers.get('content-length')) || 0;
          if (!res.ok || !res.body || !total) throw new Error('progress-unavailable');

          var reader = res.body.getReader();
          var chunks = [];
          var received = 0;
          track.classList.remove('is-indeterminate');

          function pump() {
            return reader.read().then(function (r) {
              if (r.done) return chunks;
              chunks.push(r.value);
              received += r.value.length;
              var pct = (received / total) * 100;
              setDeterminate(pct);
              textEl.textContent = 'جاري التحميل… ' + Math.floor(pct) + '٪';
              return pump();
            });
          }

          return pump().then(function (all) {
            saveBlob(new Blob(all, { type: 'application/vnd.android.package-archive' }));
            setDone('التحميل خلص — الملف في التنزيلات. افتحه وثبّته.');
            setLabel('تحميل تاني');
            busy = false;
          });
        })
        .catch(function () {
          /* GitHub release assets send no CORS headers, so the bytes can't be read
             for a real percentage. Fall back to the browser's own download. */
          nativeDownload();
          setIndeterminate('جاري التحميل… التحميل شغال في شريط المتصفح تحت.');
          setTimeout(function () {
            textEl.textContent = 'لو التحميل ما بدأش خلال ثواني، ';
            var link = document.createElement('a');
            link.href = apkUrl;
            link.setAttribute('download', apkFileName);
            link.textContent = 'اضغط هنا للتحميل المباشر';
            textEl.appendChild(link);
            textEl.appendChild(document.createTextNode('.'));
            setLabel('تحميل التطبيق');
            busy = false;
          }, 8000);
        });
    });
  }

  fetch('updates.json', { cache: 'no-store' })
    .then(function (res) { return res.ok ? res.json() : Promise.reject(new Error('no-updates')); })
    .then(applyUpdates)
    .catch(function () { /* keep the static fallback already in the HTML */ })
    .then(wireDownload);

  /* ---------- scroll-to-CTA links ---------- */
  Array.prototype.slice.call(document.querySelectorAll('[data-scroll]')).forEach(function (link) {
    link.addEventListener('click', function (e) {
      var target = document.getElementById('download');
      if (!target) return;
      e.preventDefault();
      target.scrollIntoView({ behavior: 'smooth', block: 'center' });
      if (btn) {
        btn.classList.remove('pulse');
        void btn.offsetWidth;
        btn.classList.add('pulse');
      }
    });
  });
})();
