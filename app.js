(() => {
  const $ = (s, r = document) => r.querySelector(s), wins = [...document.querySelectorAll('.win')]
  const small = matchMedia('(max-width:720px)'), calm = matchMedia('(prefers-reduced-motion:reduce)')
  const desk = $('#desktop'), tasks = $('#tasks'), menu = $('#menu'), start = $('#start')
  let z = 10
  const icon = d => `<svg viewBox="0 0 12 12" aria-hidden="true"><path d="${d}" fill="none" stroke="#222" stroke-width="2"/></svg>`

  for (const w of wins) {
    const body = document.createElement('div'); body.className = 'body'; body.append(...w.childNodes); body.tabIndex = 0
    body.setAttribute('role', 'group'); body.setAttribute('aria-label', w.dataset.title)
    const tb = document.createElement('div'); tb.className = 'tb'
    tb.innerHTML = `<svg aria-hidden="true"><use href="#${w.dataset.icon}"/></svg><span>${w.dataset.title}</span>
      <button type="button" class="mn" aria-label="Minimize">${icon('M2 10h8')}</button>
      <button type="button" class="mx" aria-label="Maximize">${icon('M2 2h8v8H2z')}</button>
      <button type="button" class="cl" aria-label="Close">${icon('M2 2l8 8M10 2l-8 8')}</button>`
    w.append(tb, body); w.setAttribute('aria-label', w.dataset.title)
    if (w.dataset.status) w.insertAdjacentHTML('beforeend', `<div class="status">${w.dataset.status}</div>`)
    $('.mn', tb).onclick = () => { w.classList.add('min'); next() }
    $('.mx', tb).onclick = () => { w.classList.toggle('max'); fit(w) }
    $('.cl', tb).onclick = () => { w.classList.remove('open', 'min', 'max'); next() }
    tb.ondblclick = e => { if (!e.target.closest('button') && !small.matches) { w.classList.toggle('max'); fit(w) } }
    w.addEventListener('pointerdown', () => front(w))
    tb.addEventListener('pointerdown', e => {
      if (e.target.closest('button') || small.matches || w.classList.contains('max')) return
      const dx = e.clientX - w.offsetLeft, dy = e.clientY - w.offsetTop
      tb.setPointerCapture(e.pointerId)
      const move = m => place(w, m.clientX - dx, m.clientY - dy)
      const up = () => { tb.removeEventListener('pointermove', move); tb.removeEventListener('pointerup', up); tb.removeEventListener('pointercancel', up) }
      tb.addEventListener('pointermove', move); tb.addEventListener('pointerup', up); tb.addEventListener('pointercancel', up)
    })
  }

  function place(w, x, y) {
    x = Math.max(0, Math.min(x, desk.clientWidth - Math.min(w.offsetWidth, 120))); y = Math.max(0, Math.min(y, desk.clientHeight - 40))
    w.style.left = x + 'px'; w.style.top = y + 'px'
  }
  function fit(w) {
    if (small.matches || w.classList.contains('max')) return
    const [x, y, width] = w.dataset.pos.split(',').map(Number), W = desk.clientWidth, H = desk.clientHeight
    w.style.width = Math.min(width, W - 16) + 'px'; w.style.maxHeight = H - 16 + 'px'
    place(w, Math.max(8, Math.min(x, W - w.offsetWidth - 8)), Math.max(8, Math.min(y, H - w.offsetHeight - 8)))
  }
  function front(w) {
    if (w.classList.contains('on') && w.style.zIndex == z) return
    wins.forEach(o => o.classList.toggle('on', o === w)); w.style.zIndex = ++z; bar()
  }
  function next() {
    const top = wins.filter(w => w.matches('.open:not(.min)')).sort((a, b) => b.style.zIndex - a.style.zIndex)[0]
    wins.forEach(w => w.classList.remove('on')); if (top) front(top); else { bar(); history.replaceState(null, '', location.pathname) }
  }
  function open(id, focus = true) {
    const w = document.getElementById(id); if (!w || !w.classList.contains('win')) return
    const was = w.classList.contains('open'); w.classList.add('open'); w.classList.remove('min')
    if (!was) fit(w); front(w); if (focus) $('.body', w).focus({ preventScroll: true })
  }
  function bar() {
    tasks.replaceChildren(...wins.filter(w => w.classList.contains('open')).map(w => {
      const b = document.createElement('button'), on = w.matches('.on:not(.min)'); b.type = 'button'; b.textContent = w.dataset.title; b.setAttribute('aria-pressed', on)
      b.onclick = () => { if (on) { w.classList.add('min'); next() } else open(w.id) }
      return b
    }))
  }
  const toggle = show => { menu.hidden = !show; start.setAttribute('aria-expanded', show) }
  start.onclick = () => toggle(menu.hidden)
  document.addEventListener('click', e => {
    if (!e.target.closest('.startwrap') || e.target.closest('#menu a')) toggle(false)
    const a = e.target.closest('a[href^="#"]'); if (!a) return
    e.preventDefault(); const id = a.hash.slice(1); open(id); history.replaceState(null, '', a.hash)
  })
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !menu.hidden) { toggle(false); start.focus() } })
  addEventListener('resize', () => wins.forEach(w => w.classList.contains('open') && fit(w)))
  addEventListener('hashchange', () => open(location.hash.slice(1)))

  const tick = () => { $('#clock').textContent = new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }) }
  tick(); setInterval(tick, 10000)

  // Speed reader demo: the focus letter stays in the middle column.
  const text = 'This is how the speed reader works. One word at a time, with the red letter always in the same place. Your eyes stay still and the words come to you. The real one runs on a Raspberry Pi and fits in a pocket.'.split(' ')
  const [pre, mid, post] = $('#lcd').children, play = $('#play'), wpm = $('#wpm'); let timer, n = 0
  const show = w => { const l = w.replace(/\W/g, '').length, i = l < 2 ? 0 : l < 6 ? 1 : l < 10 ? 2 : 3; pre.textContent = w.slice(0, i); mid.textContent = w[i]; post.textContent = w.slice(i + 1) }
  const stop = () => { clearTimeout(timer); timer = 0; play.textContent = 'Play demo' }
  const step = () => { if (n >= text.length) { n = 0; return stop() } const w = text[n++]; show(w); timer = setTimeout(step, 60000 / wpm.value * (/[.,]$/.test(w) ? 1.8 : 1)) }
  play.onclick = () => { if (timer) return stop(); play.textContent = 'Pause'; step() }
  wpm.oninput = () => { $('#wpmo').textContent = wpm.value }

  // 3D model: drag or arrow keys to turn; it sways gently until touched.
  const stage = $('#stage'), dev = $('#dev'); let ry = -28, rx = -14, held = null, touched = false
  const turn = () => { rx = Math.max(-60, Math.min(60, rx)); dev.style.transform = `rotateX(${rx}deg) rotateY(${ry}deg)` }
  stage.onpointerdown = e => { held = [e.clientX, e.clientY]; touched = true; stage.setPointerCapture(e.pointerId) }
  stage.onpointermove = e => { if (!held) return; ry += (e.clientX - held[0]) * .6; rx -= (e.clientY - held[1]) * .4; held = [e.clientX, e.clientY]; turn() }
  stage.onpointerup = stage.onpointercancel = () => { held = null }
  stage.onkeydown = e => { const k = { ArrowLeft: [-12, 0], ArrowRight: [12, 0], ArrowUp: [0, 8], ArrowDown: [0, -8] }[e.key]; if (!k) return; e.preventDefault(); touched = true; ry += k[0]; rx += k[1]; turn() }

  // Drawings
  const ns = 'http://www.w3.org/2000/svg', rail = $('#rail'), len = rail.getTotalLength(), N = 19
  const carts = Array.from({ length: N }, (_, i) => { const c = document.createElementNS(ns, 'rect'); for (const [k, v] of Object.entries({ x: -7, y: -5, width: 14, height: 10, fill: i ? '#a9cff0' : '#ff6a5e', stroke: '#fff' })) c.setAttribute(k, v); $('#carts').append(c); return c })
  const draw = t => carts.forEach((c, i) => { const d = (t / 40 + i * len / N) % len, p = rail.getPointAtLength(d), q = rail.getPointAtLength((d + 2) % len); c.setAttribute('transform', `translate(${p.x} ${p.y}) rotate(${Math.atan2(q.y - p.y, q.x - p.x) * 57.3})`) })
  draw(0)
  const loop = t => { if (!calm.matches && $('#ride').matches('.open:not(.min)')) draw(t); if (!calm.matches && !touched && $('#reader').matches('.open:not(.min)')) { ry = -8 + Math.sin(t / 1800) * 26; turn() } requestAnimationFrame(loop) }
  requestAnimationFrame(loop)
  for (let i = 0; i < 26 * 5; i++) { const r = document.createElementNS(ns, 'rect'), v = (i * 7919 % 11) / 10; for (const [k, a] of Object.entries({ x: 7 + (i / 5 | 0) * 21, y: 13 + i % 5 * 21, width: 18, height: 18, fill: v < .2 ? '#e3dcd3' : `rgba(43,98,181,${.2 + v * .8})` })) r.setAttribute(k, a); $('#heat').append(r) }

  // First view: the summary, with projects behind it on a large screen.
  if (!small.matches) open('projects', false)
  open('about', false)
  if (location.hash) open(location.hash.slice(1), false)
})()
