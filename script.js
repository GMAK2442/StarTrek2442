// Universe demo: starfield, 15 planets with moons, spaceship that flies to clicked planets.
// Save as script.js and open index.html in a modern browser.

(() => {
  const canvas = document.getElementById('space');
  const ctx = canvas.getContext('2d', { alpha: true });
  let DPR = Math.max(window.devicePixelRatio || 1, 1);

  function resize() {
    DPR = Math.max(window.devicePixelRatio || 1, 1);
    canvas.width = Math.floor(innerWidth * DPR);
    canvas.height = Math.floor(innerHeight * DPR);
    canvas.style.width = innerWidth + 'px';
    canvas.style.height = innerHeight + 'px';
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  }
  addEventListener('resize', resize);
  resize();

  // Simple starfield
  const stars = [];
  const STAR_COUNT = 300;
  for (let i = 0; i < STAR_COUNT; i++) {
    stars.push({
      x: Math.random() * innerWidth,
      y: Math.random() * innerHeight,
      r: Math.random() * 1.6 + 0.2,
      twinkle: Math.random() * Math.PI * 2,
      hue: Math.random() * 60 + 200
    });
  }

  // Planets
  const PLANET_COUNT = 15;
  const planets = [];

  function randColor() {
    // soft varied planet colors
    const palettes = [
      ['#d66a6a', '#9e2f2f'],
      ['#6a9fd6', '#2e5f9e'],
      ['#9fd68a', '#3f8b40'],
      ['#c69fd6', '#7a4b9d'],
      ['#e7c86a', '#9e7a2f'],
      ['#aee7e0', '#3da2a0']
    ];
    const p = palettes[Math.floor(Math.random() * palettes.length)];
    return p;
  }

  // place planets avoiding obvious overlap
  function placePlanets() {
    planets.length = 0;
    const margin = 80;
    const maxAttempts = 2000;
    for (let i = 0; i < PLANET_COUNT; i++) {
      let attempts = 0;
      while (attempts++ < maxAttempts) {
        const r = Math.random() * 26 + 28; // similar sizes
        const x = margin + Math.random() * (innerWidth - margin * 2);
        const y = margin + Math.random() * (innerHeight - margin * 2);
        let ok = true;
        for (const p of planets) {
          const dx = p.x - x;
          const dy = p.y - y;
          const minD = p.r + r + 30;
          if (dx * dx + dy * dy < minD * minD) { ok = false; break; }
        }
        if (ok) {
          const color = randColor();
          const moonCount = 1 + Math.floor(Math.random() * 3);
          const moons = [];
          for (let m = 0; m < moonCount; m++) {
            moons.push({
              orbit: r + 8 + m * (10 + Math.random() * 6),
              angle: Math.random() * Math.PI * 2,
              speed: (Math.random() * 0.8 + 0.2) * (Math.random() > 0.5 ? 1 : -1),
              size: Math.random() * 4 + 2
            });
          }
          planets.push({ x, y, r, color, moons, id: i + 1});
          break;
        }
      }
    }
  }
  placePlanets();
  addEventListener('resize', () => {
    placePlanets();
  });

  // Load ship image from hidden SVG
  let shipImage = null;
  (function prepareShip() {
    const svg = document.getElementById('shipSVG');
    const xml = new XMLSerializer().serializeToString(svg);
    const svg64 = btoa(unescape(encodeURIComponent(xml)));
    const dataUrl = 'data:image/svg+xml;base64,' + svg64;
    shipImage = new Image();
    shipImage.src = dataUrl;
    shipImage.onload = () => {/* ready */}
  })();

  // Ship state
  const ship = {
    x: innerWidth * 0.5,
    y: innerHeight * 0.5,
    angle: 0,
    size: 28,
    speed: 240, // pixels/sec
    target: null,
    moving: false,
    // optional travel curve control
    progress: 0,
    startX: 0,
    startY: 0,
    travelDuration: 0
  };

  // click handling: click a planet to send ship there
  canvas.addEventListener('pointerdown', (e) => {
    const rect = canvas.getBoundingClientRect();
    const mx = (e.clientX - rect.left);
    const my = (e.clientY - rect.top);
    let clicked = null;
    for (const p of planets) {
      const dx = p.x - mx;
      const dy = p.y - my;
      const dist2 = dx * dx + dy * dy;
      if (dist2 <= (p.r + 6) * (p.r + 6)) {
        clicked = p;
        break;
      }
    }
    if (clicked) {
      sendShipTo(clicked);
    }
  });

  function sendShipTo(planet) {
    ship.target = planet;
    ship.moving = true;
    ship.progress = 0;
    ship.startX = ship.x;
    ship.startY = ship.y;
    const dx = planet.x - ship.x;
    const dy = planet.y - ship.y;
    const distance = Math.hypot(dx, dy);
    ship.travelDuration = Math.max(0.4, distance / ship.speed); // secs
  }

  let last = performance.now();

  function drawStarfield(time) {
    for (const s of stars) {
      const tw = (Math.sin((time / 500) + s.twinkle) + 1) * 0.5;
      ctx.beginPath();
      ctx.fillStyle = `hsla(${s.hue},70%,90%,${0.3 + tw * 0.7})`;
      ctx.arc(s.x, s.y, s.r * (0.6 + tw * 0.9), 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawPlanet(p, time) {
    // planet main body (gradient)
    const g = ctx.createRadialGradient(p.x - p.r * 0.3, p.y - p.r * 0.3, p.r * 0.2, p.x, p.y, p.r);
    g.addColorStop(0, p.color[0]);
    g.addColorStop(1, p.color[1]);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fill();

    // subtle shading / rings
    ctx.strokeStyle = 'rgba(0,0,0,0.12)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.stroke();

    // label
    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    ctx.font = '12px Inter, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Planet ' + p.id, p.x, p.y + p.r + 14);

    // moons
    for (const m of p.moons) {
      m.angle += m.speed * 0.01;
      const mx = p.x + Math.cos(m.angle + time / 5000) * m.orbit;
      const my = p.y + Math.sin(m.angle + time / 5000) * m.orbit;
      ctx.beginPath();
      ctx.fillStyle = 'rgba(240,240,240,0.95)';
      ctx.arc(mx, my, m.size, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawShip(dt) {
    // movement interpolation using eased progress
    if (ship.moving && ship.target) {
      ship.progress = Math.min(1, ship.progress + dt / ship.travelDuration);
      // quadratic ease in-out
      const t = ship.progress;
      const eased = t < 0.5 ? 2 * t * t : -1 + (4 - 2 * t) * t;
      // simple straight interpolation for now
      ship.x = ship.startX + (ship.target.x - ship.startX) * eased;
      ship.y = ship.startY + (ship.target.y - ship.startY) * eased;

      if (ship.progress >= 1) {
        ship.moving = false;
        ship.target = null;
      }
    }

    // orientation: face movement direction (if moving) or point slightly up
    let targetAngle = -Math.PI / 2;
    if (ship.moving && ship.target) {
      const dx = ship.target.x - ship.x;
      const dy = ship.target.y - ship.y;
      targetAngle = Math.atan2(dy, dx);
    }
    // smooth rotate
    const diff = normalizeAngle(targetAngle - ship.angle);
    ship.angle += diff * 0.15;

    // draw ship (centered)
    ctx.save();
    ctx.translate(ship.x, ship.y);
    ctx.rotate(ship.angle + Math.PI / 2); // adjust because SVG faces "up"
    const s = ship.size / 28;
    if (shipImage && shipImage.complete) {
      const w = 90 * s;
      const h = 72 * s;
      ctx.drawImage(shipImage, -w / 2, -h / 2, w, h);
    } else {
      // fallback triangle
      ctx.beginPath();
      ctx.fillStyle = '#e7f7ff';
      ctx.moveTo(0, -16 * s);
      ctx.lineTo(8 * s, 12 * s);
      ctx.lineTo(-8 * s, 12 * s);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // small exhaust/trail when moving
    if (ship.moving) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.translate(ship.x, ship.y);
      ctx.rotate(ship.angle + Math.PI / 2);
      for (let i = 0; i < 6; i++) {
        const alpha = 0.08 + Math.random() * 0.08;
        ctx.fillStyle = `rgba(120,200,255,${alpha})`;
        ctx.beginPath();
        ctx.ellipse(0, 22 + i * 6, 2 + Math.random() * 3, 6 + Math.random() * 4, Math.random() * 0.6, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  function normalizeAngle(a) {
    while (a > Math.PI) a -= Math.PI * 2;
    while (a < -Math.PI) a += Math.PI * 2;
    return a;
  }

  function animate(now) {
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;

    // background
    ctx.clearRect(0, 0, innerWidth, innerHeight);

    // subtle radial gradient over whole canvas to feel deep space
    const bg = ctx.createLinearGradient(0, 0, innerWidth, innerHeight);
    bg.addColorStop(0, '#071026');
    bg.addColorStop(1, '#02030a');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, innerWidth, innerHeight);

    drawStarfield(now);

    // planets
    for (const p of planets) {
      drawPlanet(p, now);
    }

    // highlight target planet
    if (ship.target) {
      ctx.save();
      ctx.strokeStyle = 'rgba(123,227,255,0.95)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(ship.target.x, ship.target.y, ship.target.r + 10 * (0.6 + 0.4 * Math.sin(now / 350)), 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    drawShip(dt);

    // small HUD: number of planets
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    ctx.fillRect(10, innerHeight - 42, 160, 34);
    ctx.fillStyle = '#cfeeff';
    ctx.font = '12px Inter, sans-serif';
    ctx.fillText(`Planets: ${planets.length} — Click one to fly`, 20, innerHeight - 18);

    requestAnimationFrame(animate);
  }
  requestAnimationFrame(animate);

})();