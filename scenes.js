// Little pixel scenes that play on the empty parts of the desktop, behind the windows. They never take clicks.
(() => {
  if (matchMedia('(prefers-reduced-motion:reduce)').matches) return
  const PX = 3, FIRST = 3500, GAP = [7000, 14000]
  const desk = document.querySelector('#desktop'), cv = document.createElement('canvas'), g = cv.getContext('2d')
  cv.id = 'scenes'; cv.setAttribute('aria-hidden', 'true'); desk.prepend(cv)
  let W, H, scene = null, last = 0, turn = 0
  const size = () => { W = cv.width = Math.ceil(desk.clientWidth / PX); H = cv.height = Math.ceil(desk.clientHeight / PX); scene = null }
  const rnd = (a, b) => a + Math.random() * (b - a), dot = (x, y, c, w = 1, h = 1) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), w, h) }
  const ink = { y: '#ffd23f', s: '#e8b48c', o: '#ff7a2f', w: '#fff', b: '#26364d', k: '#1c1c1c', g: '#9aa3ab', c: '#9fe3f5', r: '#d64545', p: '#f2a7b5', l: '#a9cff0' }
  const draw = (rows, x, y, flip) => rows.forEach((r, j) => [...r].forEach((c, i) => { if (c !== '.') dot(x + (flip ? r.length - 1 - i : i), y + j, ink[c]) }))
  const man = ['..yyy..', '.yyyyy.', '..sss..', '..sss..', '.ooooo.', '.owwwo.', '.ooooo.', '..bbb..'], legs = [['..b.b..', '..b.b..'], ['.b...b.', '.b...b.']]
  const ufo = ['.....cccc.....', '....cccccc....', '..gggggggggg..', 'ggyggyggyggygg', '..gggggggggg..'], cow = ['.........k.k', 'k.wwkkwwwwww', '.kwwkkwwkkwp', '..wwwwwwww..', '..w.w..w.w..']
  const cart = ['l......l', 'lllyylll', 'llllllll', '.llllll.', '.kk..kk.']

  function worker(x, y, dir, broom, t, busy) {
    const step = busy ? 0 : Math.floor(t * 8) % 2; draw(man, x - 3, y - 10); draw(legs[step], x - 3, y - 2)
    if (broom) { const s = busy ? Math.round(Math.sin(t * 16) * 2) : 0; for (let i = 0; i < 7; i++) dot(x + dir * (3 + i * .5) + s * i / 6, y - 7 + i, '#b98350'); dot(x + dir * 6 + s - 2, y - 1, '#ffdf80', 5, 2) }
  }

  // A bomb drops, leaves scorch and rubble, and a crew of three comes out to sweep up.
  function blast(x, y) {
    const bits = Array.from({ length: 26 }, () => ({ x, y: y - 4, vx: rnd(-34, 34), vy: rnd(-75, -25), floor: y + rnd(-4, 4), c: ['#5b524a', '#7d756c', '#33302d', '#b3541e'][rnd(0, 4) | 0], s: rnd(1, 3.4) | 0 || 1 }))
    const smoke = Array.from({ length: 12 }, () => ({ x: x + rnd(-10, 10), y: y - rnd(2, 12), v: rnd(5, 13), s: rnd(3, 7) | 0 }))
    const side = x < W / 2 ? -1 : 1, edge = side < 0 ? -8 : W + 8, total = bits.length; let t = 0
    const crew = [0, 1, 2].map(i => ({ x: edge + side * i * 12, y: y + i * 2 - 1, jobs: bits.filter((_, k) => k % 3 === i), wait: 0 }))
    return dt => {
      t += dt; const b = t - .8
      if (b < 0) { const yy = y - 5 - (1 - t / .8) * 60; dot(x - 2, yy - 2, '#1c1c1c', 5, 5); dot(x - 1, yy - 3, '#1c1c1c', 3, 7); dot(x + 1, yy - 5, t * 20 % 2 < 1 ? '#ffd23f' : '#ff7a2f', 2, 2); return }
      const left = bits.filter(k => !k.gone).length / total
      g.globalAlpha = .55 * left; for (let j = -4; j <= 4; j++) { const w = Math.round(Math.sqrt(1 - j * j / 20) * 20) + (j * 7 % 3); dot(x - w, y + j, '#1f1a17', w * 2, 1) } g.globalAlpha = 1
      for (const k of bits) { if (k.gone) continue; if (!k.rest) { k.x += k.vx * dt; k.y += k.vy * dt; k.vy += 170 * dt; if (k.vy > 0 && k.y >= k.floor) { k.y = k.floor; k.rest = true } } dot(k.x, k.y - k.s, b < .5 ? '#ffd23f' : k.c, k.s, k.s) }
      if (b < .55) [['#d64545', 26], ['#ff7a2f', 20], ['#ffd23f', 13], ['#fff', 7]].forEach(([c, r]) => { r *= Math.sin(Math.min(1, b / .55) * Math.PI) ; for (let j = -r; j <= r; j += 2) { const w = Math.sqrt(r * r - j * j) + rnd(-2, 2); if (w > 0) dot(x - w, y - 9 + j, c, Math.round(w * 2), 2) } })
      if (b > .2 && b < 2.6) for (const s of smoke) { g.globalAlpha = Math.max(0, .7 - b / 3.6); dot(s.x, s.y - s.v * b, '#d8d2ca', s.s, s.s) } g.globalAlpha = 1
      if (b < 2) return
      let home = true
      for (const w of crew) {
        const job = w.jobs.find(k => !k.gone), to = job ? job.x + side * 6 : edge + side * 10, d = to - w.x, busy = job && Math.abs(d) < 1.5
        if (busy) { w.wait += dt; if (w.wait > .32) { job.gone = true; w.wait = 0 } } else w.x += Math.sign(d) * Math.min(Math.abs(d), 46 * dt)
        const dir = busy ? -side : Math.sign(d) || -side; worker(w.x, w.y, dir, true, b, busy); if (job || Math.abs(d) > 1) home = false
      }
      return home
    }
  }

  // A flying saucer comes for a cow.
  function abduct(x, y) {
    let t = 0; const side = x < W / 2 ? -1 : 1, off = side < 0 ? -20 : W + 20, top = y - 42
    return dt => {
      t += dt; const go = Math.min(1, t / 2.2), out = Math.max(0, t - 6.2) / 1.6, ux = off + (x - off) * (1 - (1 - go) ** 3) + (out * out) * (W - 2 * x > 0 ? 1 : -1) * W * 1.2, uy = top + Math.sin(t * 3) * 2 - out * 20, lift = Math.max(0, Math.min(1, (t - 3) / 3))
      if (t > 2.4 && t < 6.2) { g.globalAlpha = .35; for (let j = 0; j < 40; j++) { const w = 3 + j * .22; dot(ux - w, uy + 3 + j, j + (t * 14 | 0) & 2 ? '#fff6a8' : '#ffd23f', Math.round(w * 2), 1) } g.globalAlpha = 1 }
      if (lift < 1) draw(cow, x - 6 + (lift ? Math.sin(t * 9) * 1.5 : 0), y - 5 - lift * 36)
      draw(ufo, ux - 7, uy - 2); return out > 1
    }
  }

  // The ride train rolls through. One cart loses a wheel, and a mechanic runs out to fix it.
  function train(x, y) {
    let t = 0, pos = -10, fix = 0, mech = null; const n = 6, stop = x + 24
    return dt => {
      t += dt; for (let i = 0; i < W; i += 6) dot(i, y + 1, '#2d5f69', 4, 1)
      const broken = pos >= stop && fix < 2.4; if (!broken) pos += 38 * dt; else { mech ??= { x: stop - 90 }; if (mech.x < stop - 12) mech.x += 40 * dt; else fix += dt }
      for (let i = 0; i < n; i++) { const cx = pos - i * 10, lost = i === 1 && broken; draw(cart, cx - 4, y - 4 + (lost ? 1 : 0)); dot(cx - 1, y - 5, ['#ffd23f', '#d64545', '#fff'][i % 3], 2, 2); if (i < n - 1) dot(cx - 6, y - 1, '#1c1c1c', 2, 1); if (lost) { dot(cx + 6, y + 3, '#1c1c1c', 2, 2); if (t * 6 % 2 < 1) dot(cx - 1, y - 12, '#d64545', 2, 4), dot(cx - 1, y - 7, '#d64545', 2, 1) } }
      if (mech) { const busy = fix > 0 && fix < 2.4; if (fix >= 2.4) mech.x -= 40 * dt; worker(mech.x, y + 5, 1, false, t, busy); if (busy && t * 10 % 2 < 1) { dot(mech.x + 6, y, '#ffd23f', 1, 1); dot(mech.x + 8, y - 2, '#fff', 1, 1) } }
      return pos - n * 10 > W + 10 && (!mech || mech.x < -10)
    }
  }

  // Find somewhere a visitor can see: clear of windows and desktop icons.
  function spot() {
    const o = desk.getBoundingClientRect(), taken = [...document.querySelectorAll('.win.open:not(.min),.icons a,.spin.desk')].map(e => e.getBoundingClientRect())
    for (let i = 0; i < 80; i++) {
      const x = rnd(26, W - 26), y = rnd(50, H - 8), l = (x - 22) * PX, r = (x + 22) * PX, a = (y - 24) * PX, b = (y + 5) * PX
      if (!taken.some(q => l < q.right - o.left && r > q.left - o.left && a < q.bottom - o.top && b > q.top - o.top)) return [Math.round(x), Math.round(y)]
    }
  }
  const later = ms => setTimeout(begin, ms), acts = [blast, abduct, blast, train]
  function begin() {
    const at = !document.hidden && spot(); if (!at) return later(4000)
    scene = acts[turn++ % acts.length](...at); last = performance.now(); requestAnimationFrame(frame)
  }
  function frame(now) {
    g.clearRect(0, 0, W, H); const dt = Math.min(.05, (now - last) / 1000); last = now
    if (!scene || scene(dt)) { g.clearRect(0, 0, W, H); scene = null; return later(rnd(...GAP)) }
    requestAnimationFrame(frame)
  }
  size(); addEventListener('resize', size); later(FIRST)
})()
