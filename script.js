// Scroll progress + nav state
const nav = document.getElementById('nav');
const progress = document.getElementById('progress');
const heroBg = document.getElementById('heroBg');
const heroContent = document.getElementById('heroContent');
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function onScroll() {
  const y = window.scrollY;
  if (nav) nav.classList.toggle('nav--scrolled', y > 40);
  const h = document.documentElement.scrollHeight - window.innerHeight;
  if (progress) {
    progress.style.width = `${h > 0 ? (y / h) * 100 : 0}%`;
  }
  if (!reduceMotion && heroBg && heroContent) {
    heroBg.style.transform = `translateY(${y * 0.35}px) scale(1.05)`;
    heroContent.style.transform = `translateY(${y * 0.18}px)`;
    heroContent.style.opacity = String(Math.max(0, 1 - y / 600));
  }
}
window.addEventListener('scroll', onScroll, { passive: true });
onScroll();

// Reveal on scroll
const revealEls = document.querySelectorAll('.reveal');
const io = new IntersectionObserver((entries) => {
  entries.forEach((entry, i) => {
    if (entry.isIntersecting) {
      const el = entry.target;
      el.style.transitionDelay = `${el.dataset.delay || (i % 4) * 80}ms`;
      el.classList.add('is-visible');
      io.unobserve(el);
    }
  });
}, { threshold: 0.15 });
revealEls.forEach((el) => io.observe(el));

// Animated stat counters
const stats = document.querySelectorAll('.stat__num');
const statIO = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    if (!entry.isIntersecting) return;
    const el = entry.target;
    const target = parseFloat(el.dataset.target);
    const suffix = el.dataset.suffix || '';
    const isFloat = target % 1 !== 0;
    const duration = 1600;
    const start = performance.now();
    function tick(now) {
      const p = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - p, 3);
      const val = target * eased;
      el.textContent = `${isFloat ? val.toFixed(1) : Math.floor(val)}${suffix}`;
      if (p < 1) requestAnimationFrame(tick);
      else el.textContent = `${isFloat ? target.toFixed(1) : target}${suffix}`;
    }
    requestAnimationFrame(tick);
    statIO.unobserve(el);
  });
}, { threshold: 0.5 });
stats.forEach((s) => statIO.observe(s));

// Draggable 3D brick
const brick = document.getElementById('brick');
if (brick) {
  let dragging = false;
  let startX = 0;
  let startY = 0;
  let rotX = -22;
  let rotY = -30;

  const setRotation = () => {
    brick.style.transform = `rotateX(${rotX}deg) rotateY(${rotY}deg)`;
  };

  function down(e) {
    dragging = true;
    brick.style.animation = 'none';
    const p = e.touches ? e.touches[0] : e;
    startX = p.clientX;
    startY = p.clientY;
  }

  function move(e) {
    if (!dragging) return;
    const p = e.touches ? e.touches[0] : e;
    rotY += (p.clientX - startX) * 0.5;
    rotX -= (p.clientY - startY) * 0.5;
    startX = p.clientX;
    startY = p.clientY;
    setRotation();
  }

  const up = () => {
    dragging = false;
  };

  brick.addEventListener('mousedown', down);
  window.addEventListener('mousemove', move);
  window.addEventListener('mouseup', up);
  brick.addEventListener('touchstart', down, { passive: true });
  window.addEventListener('touchmove', move, { passive: true });
  window.addEventListener('touchend', up);
}

// Magnetic premium buttons
if (!reduceMotion) {
  document.querySelectorAll('.btn--solid').forEach((btn) => {
    btn.addEventListener('mousemove', (e) => {
      const r = btn.getBoundingClientRect();
      const x = e.clientX - r.left - r.width / 2;
      const y = e.clientY - r.top - r.height / 2;
      btn.style.transform = `translate(${x * 0.18}px, ${y * 0.28}px) scale(1.03)`;
    });
    btn.addEventListener('mouseleave', () => {
      btn.style.transform = '';
    });
  });
}

// Form handling
const form = document.getElementById('form');
if (form) {
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const status = document.getElementById('formStatus');
    if (!form.checkValidity()) {
      status.textContent = 'Please complete the required fields.';
      status.style.color = '#c8775c';
      return;
    }
    status.style.color = 'var(--gold)';
    status.textContent = 'Reservation received. Our atelier will be in touch within 48 hours.';
    form.reset();
  });
}

// Smooth anchor offset for fixed nav
document.querySelectorAll('a[href^="#"]').forEach((a) => {
  a.addEventListener('click', (e) => {
    const id = a.getAttribute('href');
    if (id === '#') return;
    const target = document.querySelector(id);
    if (target) {
      e.preventDefault();
      const top = target.getBoundingClientRect().top + window.scrollY - 70;
      window.scrollTo({ top, behavior: 'smooth' });
    }
  });
});

// ===== Golden Brick Catch =====
(function () {
  const canvas = document.getElementById('gCanvas');
  if (!canvas) return;

  const ctx = canvas.getContext('2d');
  const W = canvas.width;
  const H = canvas.height;
  const els = {
    score: document.getElementById('gScore'),
    lives: document.getElementById('gLives'),
    time: document.getElementById('gTime'),
    overlay: document.getElementById('gOverlay'),
    title: document.getElementById('gTitle'),
    msg: document.getElementById('gMsg'),
    code: document.getElementById('gCode'),
    start: document.getElementById('gStart'),
    copy: document.getElementById('gCopy'),
  };

  const TIERS = [
    { min: 20, code: 'MONOLITH15', label: '15% off your edition' },
    { min: 12, code: 'FIRED10', label: '10% off your edition' },
    { min: 5, code: 'CLAY5', label: '5% off your edition' },
  ];

  const tray = { w: 130, h: 22, x: W / 2 - 65, speed: 9 };
  let bricks = [];
  let score = 0;
  let lives = 3;
  let timeLeft = 30;
  let running = false;
  let raf = null;
  let spawnT = 0;
  let fall = 2.4;
  let lastTick = 0;
  const keys = {};

  function reset() {
    bricks = [];
    score = 0;
    lives = 3;
    timeLeft = 30;
    fall = 2.4;
    spawnT = 0;
    tray.x = W / 2 - tray.w / 2;
    sync();
  }

  function sync() {
    els.score.textContent = score;
    els.lives.textContent = lives;
    els.time.textContent = Math.ceil(timeLeft);
  }

  function spawn() {
    const noir = Math.random() < 0.22;
    bricks.push({ x: Math.random() * (W - 46), y: -30, w: 46, h: 24, noir });
  }

  function roundedRect(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function draw() {
    ctx.clearRect(0, 0, W, H);
    const ty = H - 50;
    ctx.save();
    ctx.shadowColor = 'rgba(200,164,92,0.5)';
    ctx.shadowBlur = 18;
    const tg = ctx.createLinearGradient(0, ty, 0, ty + tray.h);
    tg.addColorStop(0, '#5c2415');
    tg.addColorStop(1, '#2a0f08');
    ctx.fillStyle = tg;
    roundedRect(tray.x, ty, tray.w, tray.h, 6);
    ctx.fill();
    ctx.restore();

    bricks.forEach((b) => {
      ctx.save();
      if (b.noir) {
        ctx.fillStyle = '#16110f';
        ctx.strokeStyle = 'rgba(200,164,92,0.25)';
      } else {
        ctx.shadowColor = 'rgba(200,164,92,0.7)';
        ctx.shadowBlur = 14;
        const g = ctx.createLinearGradient(b.x, b.y, b.x, b.y + b.h);
        g.addColorStop(0, '#f3d488');
        g.addColorStop(0.5, '#c8a45c');
        g.addColorStop(1, '#8a6a2c');
        ctx.fillStyle = g;
      }
      roundedRect(b.x, b.y, b.w, b.h, 4);
      ctx.fill();
      if (b.noir) ctx.stroke();
      ctx.restore();
    });
  }

  function update(dt) {
    if (keys.left) tray.x -= tray.speed;
    if (keys.right) tray.x += tray.speed;
    tray.x = Math.max(0, Math.min(W - tray.w, tray.x));

    spawnT += dt;
    const interval = Math.max(0.45, 1.1 - (30 - timeLeft) * 0.02);
    if (spawnT > interval) {
      spawn();
      spawnT = 0;
    }

    const ty = H - 50;
    for (let i = bricks.length - 1; i >= 0; i--) {
      const b = bricks[i];
      b.y += fall + (30 - timeLeft) * 0.06;
      const caught = b.y + b.h >= ty && b.y + b.h <= ty + tray.h + 12 && b.x + b.w > tray.x && b.x < tray.x + tray.w;
      if (caught) {
        if (b.noir) {
          lives--;
          if (lives <= 0) {
            bricks.splice(i, 1);
            return end(false);
          }
        } else {
          score++;
        }
        bricks.splice(i, 1);
        sync();
      } else if (b.y > H) {
        bricks.splice(i, 1);
      }
    }

    timeLeft -= dt;
    if (timeLeft <= 0) {
      timeLeft = 0;
      return end(true);
    }
    sync();
  }

  function loop(now) {
    if (!running) return;
    const dt = Math.min((now - lastTick) / 1000, 0.05);
    lastTick = now;
    update(dt);
    draw();
    raf = requestAnimationFrame(loop);
  }

  function start() {
    reset();
    running = true;
    lastTick = performance.now();
    els.overlay.classList.add('is-hidden');
    raf = requestAnimationFrame(loop);
  }

  function end(won) {
    running = false;
    cancelAnimationFrame(raf);
    els.overlay.classList.remove('is-hidden');
    const tier = TIERS.find((t) => score >= t.min);
    if (tier) {
      els.title.textContent = 'A privilege earned.';
      els.msg.textContent = `${score} caught — you unlocked ${tier.label}.`;
      els.code.hidden = false;
      els.code.textContent = tier.code;
      els.copy.hidden = false;
      els.copy.dataset.code = tier.code;
      els.start.textContent = 'Play again';
    } else {
      els.title.textContent = won ? 'So close.' : 'The Noir claimed you.';
      els.msg.textContent = `${score} caught. Reach 5 to unlock a discount.`;
      els.code.hidden = true;
      els.copy.hidden = true;
      els.start.textContent = 'Try again';
    }
  }

  canvas.addEventListener('mousemove', (e) => {
    const r = canvas.getBoundingClientRect();
    tray.x = (e.clientX - r.left) * (W / r.width) - tray.w / 2;
  });
  canvas.addEventListener('touchmove', (e) => {
    const r = canvas.getBoundingClientRect();
    tray.x = (e.touches[0].clientX - r.left) * (W / r.width) - tray.w / 2;
  }, { passive: true });
  window.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') keys.left = true;
    if (e.key === 'ArrowRight') keys.right = true;
  });
  window.addEventListener('keyup', (e) => {
    if (e.key === 'ArrowLeft') keys.left = false;
    if (e.key === 'ArrowRight') keys.right = false;
  });
  els.start.addEventListener('click', start);
  els.copy.addEventListener('click', () => {
    navigator.clipboard && navigator.clipboard.writeText(els.copy.dataset.code);
    els.copy.textContent = 'Copied';
    setTimeout(() => {
      els.copy.textContent = 'Copy code';
    }, 1600);
  });

  reset();
  draw();
})();
