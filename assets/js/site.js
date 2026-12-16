/* site.js: all the behaviour for the page. plain js, no libraries.
   order: helpers, menu, theme, effects toggle, clock, glitch, boot screen */
(function () {
  var root = document.documentElement;
  var body = document.body;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* storage can be blocked (private mode), so every read/write is wrapped */
  function read(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function save(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }

  /* ---- mobile menu ---- */
  var menu = document.getElementById('menu');
  var links = document.getElementById('links');
  if (menu && links) {
    menu.addEventListener('click', function () {
      var open = links.classList.toggle('open');
      menu.setAttribute('aria-expanded', open);
    });
    links.addEventListener('click', function (e) {
      if (e.target.tagName === 'A') { links.classList.remove('open'); menu.setAttribute('aria-expanded', 'false'); }
    });
  }

  /* ---- theme ----
     the <head> already set data-theme before first paint (no flash).
     here we only wire up the button. pressed = dark theme is on. */
  var themeBtn = document.getElementById('theme');
  function setTheme(t) {
    root.setAttribute('data-theme', t);
    themeBtn.setAttribute('aria-pressed', t === 'dark');
    save('theme', t);
  }
  themeBtn.setAttribute('aria-pressed', root.getAttribute('data-theme') === 'dark');
  themeBtn.addEventListener('click', function () {
    setTheme(root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark');
  });

  /* ---- crt effects toggle ---- */
  var crtBtn = document.getElementById('crt');
  function effectsOn() { return !body.classList.contains('no-crt'); }
  function setEffects(on) {
    body.classList.toggle('no-crt', !on);
    crtBtn.setAttribute('aria-pressed', on);
    save('crt', on ? '1' : '0');
  }
  setEffects(read('crt') !== '0');
  crtBtn.addEventListener('click', function () { setEffects(!effectsOn()); });

  /* ---- footer: tempe clock + year ----
     arizona has no daylight saving, so it is always MST */
  var clock = document.getElementById('clock');
  function tick() {
    clock.textContent = new Date().toLocaleTimeString('en-GB', { timeZone: 'America/Phoenix', hour: '2-digit', minute: '2-digit' });
  }
  tick(); setInterval(tick, 30000);
  document.getElementById('yr').textContent = new Date().getFullYear();

  /* ---- glitch ----
     every few seconds one command-line looking line tears sideways.
     skipped for reduced motion, when effects are off, or tab hidden. */
  if (!reduce) {
    var SEL = '.eyebrow, .runbook li, .status, .facts, .tags span, .titlebar span:first-child';
    var logo = document.querySelector('.nav .logo');
    var inView = function (el) { var r = el.getBoundingClientRect(); return r.bottom > 0 && r.top < window.innerHeight; };
    var hit = function (el, ms) {
      el.classList.add('is-glitch');
      setTimeout(function () { el.classList.remove('is-glitch'); }, ms || 360);
    };
    (function lines() {
      setTimeout(function () {
        if (!document.hidden && effectsOn()) {
          var pool = [].filter.call(document.querySelectorAll(SEL), inView);
          if (pool.length) {
            var el = pool[Math.floor(Math.random() * pool.length)];
            hit(el);
            /* runbook lines sometimes drag the next line with them */
            if (el.matches('.runbook li') && el.nextElementSibling) setTimeout(function () { hit(el.nextElementSibling); }, 90);
          }
        }
        lines();
      }, 2500 + Math.random() * 4000);
    })();
    (function logoLoop() {
      setTimeout(function () {
        if (!document.hidden && effectsOn()) hit(logo, 420);
        logoLoop();
      }, 8000 + Math.random() * 6000);
    })();
  }

  /* ---- boot screen ----
     decorative only: built by js (so crawlers and no-js visitors never see it),
     hidden from screen readers, and the real page is already in the dom behind it.
     any key, click or tap skips it. shown once per browser session. */
  var seen = null;
  try { seen = sessionStorage.getItem('booted'); } catch (e) {}
  if (!reduce && effectsOn() && !seen) {
    var lines = [
      'cisco_codes BIOS v16.0   (c) 2026',
      'checking dns ............ <b>ok</b>',
      'checking ssl ............ <b>ok</b>',
      'mounting /work .......... <b>ok</b>',
      'loading 200+ migrations . <b>ok</b>',
      'uptime 16y . tempe az',
      '&gt; boot complete'
    ];
    var boot = document.createElement('div');
    boot.className = 'boot';
    boot.setAttribute('aria-hidden', 'true');
    var hint = document.createElement('div');
    hint.className = 'boot__hint';
    hint.textContent = 'press any key to skip';
    boot.appendChild(hint);
    body.appendChild(boot);

    var i = 0, timer;
    var done = function () {
      clearInterval(timer);
      document.removeEventListener('keydown', done);
      boot.removeEventListener('pointerdown', done);
      boot.classList.add('is-out');
      setTimeout(function () { boot.remove(); }, 450);
      try { sessionStorage.setItem('booted', '1'); } catch (e) {}
    };
    document.addEventListener('keydown', done);
    boot.addEventListener('pointerdown', done);
    timer = setInterval(function () {
      if (i < lines.length) {
        var p = document.createElement('div');
        p.innerHTML = lines[i++];   /* lines are fixed strings above, no user input */
        boot.insertBefore(p, hint);
      } else { setTimeout(done, 500); clearInterval(timer); }
    }, 170);
  }
})();
