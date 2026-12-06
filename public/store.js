const catalog = window.collection;
const sizes = ['S', 'M', 'L', 'XL'];
const panel = document.querySelector('#panel');
const content = document.querySelector('#content');
const money = cents => '$' + (cents / 100).toFixed(2);
const bagKey = 'nightloom-christmas-bag';
let bag = [];
try {
  const stored = JSON.parse(localStorage.getItem(bagKey));
  if (Array.isArray(stored)) bag = stored.filter(item => item && Object.hasOwn(catalog, item.id) &&
    sizes.includes(item.size) && Number.isInteger(item.qty) && item.qty > 0 && item.qty <= 10);
} catch {}
function saveBag() {
  try { localStorage.setItem(bagKey, JSON.stringify(bag)); } catch {}
  document.querySelector('#count').textContent = bag.reduce((n, item) => n + item.qty, 0);
}
function openPanel(html) {
  content.innerHTML = html;
  if (!panel.open) panel.showModal();
  panel.scrollTop = 0;
}
function product(id) {
  const p = catalog[id];
  openPanel(`<img class="detail" src="${window.assetRoot}images/${id}.webp" alt="${p.color} ${p.name}">
    <p class="kicker">${p.category.toUpperCase()} / NIGHTLOOM</p><h3 id="panelTitle">${p.name}</h3>
    ${p.regular_price ? '<del>'+money(p.regular_price)+'</del> ' : ''}<strong>${money(p.price)}</strong><p>${p.detail}</p><p>Color · ${p.color}</p>
    <form id="choose"><label for="size">Size</label><select id="size" required hidden><option value="">Select size</option>${sizes.map(s => '<option>'+s+'</option>').join('')}</select><div class="sizes" role="group" aria-label="Size">${sizes.map(s => '<button type="button" data-size="'+s+'">'+s+'</button>').join('')}</div>
    <button class="primary">Add to bag</button><p role="status"></p></form>${fitsFor(id)}<button type="button" class="ghost" id="wish">${wish.has(id) ? '♥ Saved' : '♡ Save for later'}</button>`);
  content.querySelectorAll('[data-size]').forEach(b => b.onclick = () => {
    content.querySelector('select').value = b.dataset.size;
    content.querySelectorAll('[data-size]').forEach(x => x.setAttribute('aria-pressed', x === b));
  });
  content.querySelector('#wish').onclick = e => { wish.has(id) ? wish.delete(id) : wish.add(id); localStorage.setItem('nl-wish', JSON.stringify([...wish])); e.target.textContent = wish.has(id) ? '♥ Saved' : '♡ Save for later'; };
  content.querySelectorAll('[data-pair]').forEach(b => b.onclick = () => product(b.dataset.pair));
  content.querySelector('form').onsubmit = event => {
    event.preventDefault();
    const size = content.querySelector('select').value;
    if (!size) { content.querySelector('[role=status]').textContent = 'Please choose a size.'; return; }
    const existing = bag.find(item => item.id === id && item.size === size);
    if (!existing && bag.length >= 12) {
      content.querySelector('[role=status]').textContent = 'Your bag holds 12 different item and size combinations per order.';
      return;
    }
    if (existing?.qty === 10) { content.querySelector('[role=status]').textContent = 'Maximum 10 per size.'; return; }
    if (existing) existing.qty++; else bag.push({id, size, qty: 1});
    saveBag();
    toast(p.name + ' added to bag');
    showBag();
  };
}
function showBag() {
  const saved = bag.reduce((n,i) => n + ((catalog[i.id].regular_price || catalog[i.id].price) - catalog[i.id].price) * i.qty, 0);
  const total = bag.reduce((n,i) => n + catalog[i.id].price * i.qty, 0);
  openPanel(`<h3 id="panelTitle">Your bag</h3>` + (bag.length ? bag.map((i,index) =>
    `<div class="line"><img src="${window.assetRoot}images/${i.id}.webp" alt=""><div><strong>${catalog[i.id].name}</strong><br>Size ${i.size} · ${money(catalog[i.id].price)}</div>
    <button aria-label="Decrease quantity" data-index="${index}" data-step="-1">−</button>${i.qty}
    <button aria-label="Increase quantity" data-index="${index}" data-step="1" ${i.qty >= 10 ? 'disabled' : ''}>+</button></div>`).join('') +
    `${saved ? '<p class="save">You save '+money(saved)+' 🎁</p>' : ''}<label class="gift"><input type="checkbox" id="wrap" ${gift.wrap ? 'checked' : ''}> Gift wrap + note (+$4.00)</label><textarea id="note" maxlength="200" placeholder="Gift note (optional)" ${gift.wrap ? '' : 'hidden'}>${gift.note}</textarea><p class="sum">Total <span>${money(total + (gift.wrap ? 400 : 0))}</span></p><button class="primary" id="checkout">Checkout</button>` :
    '<p>Your bag is empty.</p><button class="primary" id="browse">Browse collection</button>'));
  content.querySelectorAll('[data-step]').forEach(button => button.onclick = () => {
    bag[Number(button.dataset.index)].qty += Number(button.dataset.step);
    bag = bag.filter(i => i.qty > 0);
    saveBag();
    showBag();
  });
  if (bag.length) {
    const wrap = content.querySelector('#wrap'), note = content.querySelector('#note');
    note.oninput = () => gift.note = note.value;
    wrap.onchange = () => { gift.wrap = wrap.checked; showBag(); };
    content.querySelector('#checkout').onclick = checkout;
  }
  else content.querySelector('#browse').onclick = () => { panel.close(); location.hash = 'collection'; };
}
function checkout() {
  const giftTotal = gift.wrap ? 400 : 0;
  if (window.assetRoot === 'public/') {
    openPanel('<h3 id="panelTitle">Checkout preview</h3><p>Start the included Laravel project to place an order and choose a payment method.</p><button class="primary" id="returnBag">Back to bag</button>');
    content.querySelector('#returnBag').onclick = showBag; return;
  }
  const total = bag.reduce((n,i) => n + catalog[i.id].price * i.qty, 0) + giftTotal;
  openPanel(`<p class="kicker">NIGHTLOOM / DELIVERY</p><h3 id="panelTitle">Checkout</h3><p>Delivery included in Phnom Penh. Choose your payment method on the next page.</p><form id="order">
    <label>Full name<input required name="customer" autocomplete="name" maxlength="120"></label>
    <label>Phone<input required name="phone" type="tel" autocomplete="tel" maxlength="30"></label>
    <label>Delivery address<textarea required name="address" autocomplete="street-address" maxlength="500"></textarea></label>
    <button class="primary">Continue to payment · ${money(total)}</button><p role="alert"></p></form>`);
  content.querySelector('form').onsubmit = async event => {
    event.preventDefault(); const form = event.currentTarget; const button = form.querySelector('button'); button.disabled = true;
    try {
      const response = await fetch('/orders', {method:'POST', headers:{'Content-Type':'application/json', Accept:'application/json','X-CSRF-TOKEN':document.querySelector('meta[name=csrf-token]').content}, body:JSON.stringify({...Object.fromEntries(new FormData(form)),items:bag, gift_wrap:gift.wrap, gift_note:gift.wrap ? gift.note : ''})});
      const result = await response.json();
      if (!response.ok) throw new Error(Object.values(result.errors || {}).flat()[0] || result.message || 'Order could not be created.');
      location.href = `/payment/${encodeURIComponent(result.reference)}`;
    } catch (error) { form.querySelector('[role=alert]').textContent = error instanceof SyntaxError ? 'Refresh the page and check your connection.' : error.message; button.disabled = false; }
  };
}
function showPayment(reference, totalCents) {
  const methods = [
    {id:'Cash on Delivery', detail:'Pay cash when your order arrives.', mark:'CASH'},
    {id:'ABA Pay', detail:'Our team will confirm official ABA payment details.', mark:'ABA'},
    {id:'ACLEDA', detail:'Our team will confirm official ACLEDA payment details.', mark:'ACLEDA'},
    {id:'KHQR', detail:'Our team will provide the official KHQR payment instruction.', mark:'KHQR'}
  ];
  openPanel(`<p class="kicker">NIGHTLOOM / STEP 2 OF 2</p><h3 id="panelTitle">Payment</h3><p>Order total <strong>${money(totalCents)}</strong></p><p class="payment-ref">Order reference<br><strong>${reference}</strong></p>
    <form id="payment-form"><fieldset class="payment-options"><legend>Select a payment method</legend>${methods.map((m,i)=>`<label class="payment-option"><input type="radio" name="payment_method" value="${m.id}" ${i===0?'checked':''}><span class="payment-mark">${m.mark}</span><span class="payment-copy"><strong>${m.id}</strong><small>${m.detail}</small></span></label>`).join('')}</fieldset>
    <p class="payment-note">Online payments are not automatically charged. ABA Pay, ACLEDA and KHQR require official payment details from the store team.</p><button class="primary">Confirm payment method</button><p role="alert"></p></form>`);
  content.querySelector('#payment-form').onsubmit = async event => {
    event.preventDefault(); const form = event.currentTarget; const button = form.querySelector('button'); button.disabled = true;
    const paymentMethod = new FormData(form).get('payment_method');
    try {
      const response = await fetch(`/orders/${encodeURIComponent(reference)}/payment`, {method:'POST', headers:{'Content-Type':'application/json', Accept:'application/json','X-CSRF-TOKEN':document.querySelector('meta[name=csrf-token]').content}, body:JSON.stringify({payment_method:paymentMethod})});
      const result = await response.json();
      if (!response.ok) throw new Error(Object.values(result.errors || {}).flat()[0] || result.message || 'Payment method could not be saved.');
      bag = []; gift = {wrap:false, note:''}; saveBag(); showOrderConfirmation(reference, totalCents, paymentMethod);
    } catch (error) { form.querySelector('[role=alert]').textContent = error instanceof SyntaxError ? 'Refresh the page and check your connection.' : error.message; button.disabled = false; }
  };
}
function showOrderConfirmation(reference, totalCents, paymentMethod) {
  burst();
  const message = paymentMethod === 'Cash on Delivery' ? 'Pay the delivery staff when your order arrives.' : `Our team will contact you with official ${paymentMethod} payment instructions. Payment is still pending confirmation.`;
  openPanel(`<p class="kicker">NIGHTLOOM / ORDER RECEIVED</p><h3 id="panelTitle">Thank you.</h3><p>Your order has been created successfully.</p><div class="order-confirm"><span>ORDER REFERENCE</span><strong>${reference}</strong><span>ORDER TOTAL</span><strong>${money(totalCents)}</strong><span>PAYMENT METHOD</span><strong>${paymentMethod}</strong></div><p>${message}</p><button class="primary" id="continueShop">Continue shopping</button>`);
  content.querySelector('#continueShop').onclick = () => panel.close();
}
saveBag();
document.querySelectorAll('.card').forEach(card => card.onclick = () => product(card.dataset.id));
const query = document.querySelector('#query');
const categoryLinks = document.querySelectorAll('[data-category-link]');
let selectedCategory = 'All pieces';

const grid = document.querySelector('.grid');
const cards = Array.from(grid.querySelectorAll('.card'));
const sort = document.querySelector('#sort');
const saleOnly = document.querySelector('#saleOnly');
const budget = document.querySelector('#budget');
const more = document.querySelector('#more');
const pageSize = 12;
let limit = pageSize;

function renderCollection() {
  const terms = query.value.toLowerCase().trim().split(/\s+/);
  const matches = cards.filter(card => {
    const item = catalog[card.dataset.id];
    const words = [item.name, item.color, item.category].join(' ').toLowerCase();
    const cap = Number(budget.value) * 100;
    return (selectedCategory === 'All pieces' || selectedCategory === item.category)
      && (!saleOnly.checked || item.regular_price) && (!cap || item.price < cap) && terms.every(term => words.includes(term));
  });
  if (sort.value !== 'featured') {
    matches.sort((a, b) => {
      const left = catalog[a.dataset.id];
      const right = catalog[b.dataset.id];
      if (sort.value === 'name') return left.name.localeCompare(right.name);
      return sort.value === 'low' ? left.price - right.price : right.price - left.price;
    });
  }
  cards.forEach(card => { card.hidden = true; });
  const visible = matches.slice(0, limit);
  visible.forEach(card => {
    card.hidden = false;
    grid.append(card);
  });
  document.querySelector('#results').textContent = visible.length + ' of ' + matches.length + ' pieces';
  more.hidden = matches.length <= limit;
  document.querySelector('#noResults').hidden = matches.length > 0;
  categoryLinks.forEach(link => {
    if (link.dataset.categoryLink === selectedCategory) link.setAttribute('aria-current', 'true');
    else link.removeAttribute('aria-current');
  });
}

function filterCollection() {
  limit = pageSize;
  renderCollection();
}
more.onclick = () => {
  const oldLimit = limit;
  limit += pageSize;
  renderCollection();
  grid.querySelectorAll('.card:not([hidden])')[oldLimit]?.focus({preventScroll:true});
};
sort.onchange = saleOnly.onchange = budget.onchange = filterCollection;
categoryLinks.forEach(link => link.onclick = () => {
  selectedCategory = link.dataset.categoryLink;
  query.value = '';
  filterCollection();
});
query.oninput = filterCollection;
document.querySelector('#reset').onclick = () => {
  selectedCategory = 'All pieces';
  query.value = ''; saleOnly.checked = false; budget.value = '';
  filterCollection();
  query.focus();
};
document.querySelector('#searchLink').onclick = event => {
  event.preventDefault();
  if (location.hash === '#christmas-event') {
    location.hash = 'collection';
    renderEvent();
  }
  selectedCategory = 'All pieces';
  filterCollection();
  document.querySelector('#collection').scrollIntoView();
  query.focus({preventScroll:true});
};
filterCollection();
document.querySelector('#bagOpen').onclick = showBag;
document.querySelector('#close').onclick = () => panel.close();
document.querySelectorAll('[data-fit-piece]').forEach(button => {
  button.onclick = () => product(button.dataset.fitPiece);
});

function renderEvent() {
  const eventPage = document.getElementById('christmas-event');
  const active = location.hash === '#christmas-event';
  for (const section of eventPage.parentElement.children) {
    section.hidden = section === eventPage ? !active : active;
  }
  if (active) {
    document.getElementById('event-title').focus({preventScroll:true});
    window.scrollTo(0, 0);
  } else {
    const target = document.getElementById(location.hash.slice(1));
    if (target) target.scrollIntoView();
  }
}
window.addEventListener('hashchange', renderEvent);
renderEvent();
document.querySelector('#footerBag').onclick = showBag;

/* ---- Nightloom+ : gifts, wishlist, toast, countdown, snow ---- */
var gift = {wrap:false, note:''};
var wish = new Set(); try { wish = new Set(JSON.parse(localStorage.getItem('nl-wish')) || []); } catch {}
const looks = [...document.querySelectorAll('article.fit')].map(a => ({name: a.querySelector('h3').textContent, ids: [...a.querySelectorAll('[data-fit-piece]')].map(b => b.dataset.fitPiece)}));
function fitsFor(id) {
  const l = looks.find(x => x.ids.includes(id)); if (!l) return '';
  const others = l.ids.filter(x => x !== id);
  return `<h4 class="pair-h">Complete the fit · ${l.name}</h4><div class="pairs">${others.map(o => `<button type="button" data-pair="${o}"><img src="${window.assetRoot}images/${o}.webp" alt=""><span>${catalog[o].name}<b>${money(catalog[o].price)}</b></span></button>`).join('')}</div>`;
}
function toast(msg) {
  let t = document.querySelector('.toast') || document.body.appendChild(Object.assign(document.createElement('div'), {className:'toast', role:'status'}));
  t.textContent = msg; t.classList.add('on'); clearTimeout(t.h); t.h = setTimeout(() => t.classList.remove('on'), 2200);
}
panel.addEventListener('click', e => { if (e.target === panel) panel.close(); });
const cd = document.querySelector('#cd');
function tick() {
  const end = new Date(new Date().getFullYear(), 11, 25, 23, 59, 59) - Date.now();
  if (end < 0) { cd.textContent = 'Merry Christmas!'; return; }
  const d = Math.floor(end / 864e5), h = Math.floor(end / 36e5) % 24, m = Math.floor(end / 6e4) % 60, s = Math.floor(end / 1e3) % 60;
  cd.textContent = `${d}d ${h}h ${m}m ${s}s`;
}
tick(); setInterval(tick, 1000);
const cv = document.querySelector('#snow'), cx = cv.getContext('2d');
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
let flakes = [], boost = 0;
function sizeSnow() { cv.width = innerWidth; cv.height = innerHeight; flakes = Array.from({length: Math.min(90, innerWidth / 14)}, () => ({x: Math.random() * cv.width, y: Math.random() * cv.height, r: Math.random() * 2.2 + .6, v: Math.random() + .4})); }
function burst() { boost = 160; toast('Order placed — happy holidays! 🎄'); }
function snow() {
  cx.clearRect(0, 0, cv.width, cv.height); cx.fillStyle = 'rgba(255,255,255,.85)';
  flakes.forEach(f => { f.y += f.v * (boost > 0 ? 5 : 1); f.x += Math.sin(f.y / 40); if (f.y > cv.height) { f.y = -4; f.x = Math.random() * cv.width; } cx.beginPath(); cx.arc(f.x, f.y, f.r, 0, 7); cx.fill(); });
  if (boost > 0) boost--; requestAnimationFrame(snow);
}
if (!calm) { sizeSnow(); addEventListener('resize', sizeSnow); snow(); } else burst = () => toast('Order placed — happy holidays! 🎄');

/* ---- Hold-to-flip product cards ---- */
(() => {
  let blockClick = false;
  document.querySelectorAll('.card').forEach(card => {
    const p = catalog[card.dataset.id], photo = card.querySelector('.photo');
    const front = document.createElement('div'); front.className = 'face front';
    front.append(...photo.childNodes);
    const back = document.createElement('div'); back.className = 'face back';
    back.innerHTML = `<i class="shine"></i><small>${p.category.toUpperCase()} / NIGHTLOOM</small><h4>${p.name}</h4><em>${p.color}</em><p>${p.detail}</p>
      <strong>${p.regular_price ? '<del>' + money(p.regular_price) + '</del> ' : ''}${money(p.price)}</strong><span>Release to flip back · Tap to choose size</span>`;
    const flip = document.createElement('div'); flip.className = 'flip'; flip.append(front, back);
    photo.append(flip);
    let timer;
    const release = () => { clearTimeout(timer); card.classList.remove('pressing', 'held'); };
    card.addEventListener('pointerdown', e => {
      if (e.button > 0) return;
      blockClick = false;
      card.classList.add('pressing');
      timer = setTimeout(() => { card.classList.add('held'); blockClick = true; }, 260);
    });
    ['pointerup', 'pointerleave', 'pointercancel'].forEach(t => card.addEventListener(t, release));
    card.addEventListener('contextmenu', e => e.preventDefault());
    card.addEventListener('dragstart', e => e.preventDefault());
  });
  // a hold must not also count as a click
  document.querySelector('.grid').addEventListener('click', e => {
    if (blockClick) { e.stopPropagation(); e.preventDefault(); blockClick = false; }
  }, true);
})();

/* ---- Hover animation: 3D tilt, glare, quick-add, scroll reveal ---- */
(() => {
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const cardsAll = [...document.querySelectorAll('.card')];
  cardsAll.forEach(card => {
    const id = card.dataset.id, front = card.querySelector('.front');
    front.insertAdjacentHTML('beforeend', '<i class="glare"></i>');
    if (fine) {
      const qa = document.createElement('div');
      qa.className = 'qa'; qa.setAttribute('role', 'group'); qa.setAttribute('aria-label', 'Quick add');
      qa.innerHTML = '<small>Quick add</small>' + sizes.map(s => `<div role="button" tabindex="0" data-q="${s}">${s}</div>`).join('');
      front.append(qa);
      const add = size => {
        const ex = bag.find(i => i.id === id && i.size === size);
        if (!ex && bag.length >= 12) return toast('Your bag is full (12 combinations).');
        if (ex?.qty === 10) return toast('Maximum 10 per size.');
        ex ? ex.qty++ : bag.push({id, size, qty: 1});
        saveBag(); toast(`${catalog[id].name} · ${size} added`);
        document.querySelector('#bagOpen').classList.add('bump');
        setTimeout(() => document.querySelector('#bagOpen').classList.remove('bump'), 450);
      };
      qa.addEventListener('pointerdown', e => e.stopPropagation());
      qa.addEventListener('click', e => { e.stopPropagation(); e.preventDefault(); const s = e.target.dataset.q; if (s) add(s); });
      qa.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.stopPropagation(); e.preventDefault(); if (e.target.dataset.q) add(e.target.dataset.q); } });
      if (!still) {
        const photo = card.querySelector('.photo'), flip = card.querySelector('.flip');
        card.addEventListener('pointermove', e => {
          if (e.pointerType !== 'mouse' || card.classList.contains('held')) return;
          if (e.target.closest('.qa')) { flip.style.setProperty('--rx', '0deg'); flip.style.setProperty('--ry', '0deg'); return; }
          const r = photo.getBoundingClientRect(), px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
          const f = Math.max(0, Math.min(1, (.78 - py) / .22)); // tilt fades out over the quick-add bar
          flip.style.setProperty('--ry', ((px - .5) * 16 * f).toFixed(2) + 'deg');
          flip.style.setProperty('--rx', ((.5 - py) * 16 * f).toFixed(2) + 'deg');
          front.style.setProperty('--mx', (px * 100).toFixed(1) + '%');
          front.style.setProperty('--my', (py * 100).toFixed(1) + '%');
        });
        card.addEventListener('pointerleave', () => { flip.style.setProperty('--rx', '0deg'); flip.style.setProperty('--ry', '0deg'); });
      }
    }
  });
  // staggered reveal on scroll
  if (!still && 'IntersectionObserver' in window) {
    let n = 0, t;
    const io = new IntersectionObserver(entries => {
      entries.filter(e => e.isIntersecting).forEach((e, i) => {
        const c = e.target; io.unobserve(c);
        c.style.transitionDelay = i * 70 + 'ms'; c.classList.add('in');
        setTimeout(() => { c.style.transitionDelay = ''; }, 900 + i * 70);
      });
    }, {threshold: .08});
    cardsAll.forEach(c => { c.classList.add('rv'); io.observe(c); });
  }
})();

/* ---- Second picture: outfit photo (or close-up) on hover / hold ---- */
(() => {
  const studioBg = {"briar-zip": "gold", "arc-panel": "gold", "signal-stripe-tee": "red", "foundry-work-shirt": "gold", "freight-cargo": "gold", "night-shift-bomber": "gold", "circuit-ringer-tee": "pine", "market-camp-shirt": "pine", "switchback-carpenter": "pine", "rainline-shell": "pine", "hood": "gold", "market-pocket-tee": "gold", "midnight-oxford": "gold", "jacket": "gold", "transit-raglan": "red", "crosswalk-flannel": "gold", "depot-chino": "gold", "depot-chore-coat": "gold", "denim": "gold", "dusk-mesh-jersey": "gold", "riverbank-shirt": "red", "riverside-short": "red", "boulevard-blazer": "gold", "tee": "pine", "relay-football-tee": "gold", "court-mesh-short": "gold", "studio-henley": "pine", "arc-cardigan": "gold", "workshop-short": "pine", "westbank-vest": "gold", "loft-crewneck": "red", "grid-pleat-skirt": "gold", "field-liner": "pine", "halfstep-polo": "pine", "nocturne-sweater": "gold", "sundown-trucker": "gold", "river-rugby": "gold", "track-quarter-zip": "gold", "district-jean": "red", "eastgate-anorak": "red", "gallery-vest": "pine", "forge-barrel-jean": "gold", "club-varsity": "gold", "laneway-thermal": "gold", "monsoon-pullover": "gold", "patchwork-jean": "gold", "overpass-windbreaker": "red"}, framedIds = ["circuit-ringer-tee", "eastgate-anorak", "club-varsity"];
  const lookOf = {};
  document.querySelectorAll('article.fit').forEach(a => {
    const src = a.querySelector('img').getAttribute('src'), name = a.querySelector('h3').textContent;
    a.querySelectorAll('[data-fit-piece]').forEach(b => { lookOf[b.dataset.fitPiece] ||= {src, name}; });
  });
  document.querySelectorAll('.card').forEach(card => {
    const id = card.dataset.id, p = catalog[id], front = card.querySelector('.front'), back = card.querySelector('.back');
    const look = lookOf[id], lower = ['Bottoms', 'Denim'].includes(p.category);
    // 1st choice: a dedicated model photo  public/images/models/<id>.webp
    const mpos = `50% ${lower ? 70 : 15}%`;
    const fb = look
      ? {src: look.src, cls: 'model', pos: `50% ${lower ? 78 : 12}%`, label: 'On model'}
      : null;
    const tag = (extra) => `<img class="${extra}model" loading="eager" decoding="async" alt="" src="${window.assetRoot}images/models/${id}.webp" style="object-position:${mpos};transform-origin:${mpos}">`;
    const alt = document.createElement('div');
    alt.className = 'alt'; alt.innerHTML = tag('') + '<small>On model</small>';
    front.querySelector('img').after(alt);
    back.insertAdjacentHTML('afterbegin', tag('bk '));
    let swapped = false;
    const fallback = () => {
      if (swapped) return; swapped = true;
      if (fb) {   // piece is in a lookbook photo
        [alt.querySelector('img'), back.querySelector('.bk')].forEach(img => {
          img.className = (img.classList.contains('bk') ? 'bk ' : '') + fb.cls;
          img.style.objectPosition = img.style.transformOrigin = fb.pos; img.src = fb.src;
        });
        return;
      }
      // no model photo: styled studio shot (cut-out on a Christmas backdrop)
      const cut = framedIds.includes(id)
        ? `<img class="cut framed" alt="" src="${window.assetRoot}images/${id}.webp">`
        : `<img class="cut" alt="" src="${window.assetRoot}images/studio/${id}.webp">`;
      const studio = `<i class="floor"></i>${cut}`;
      alt.className = 'alt studio bg-' + (studioBg[id] || 'red');
      alt.innerHTML = studio + '<small>Studio</small>';
      const bk = back.querySelector('.bk'); const d = document.createElement('div');
      d.className = 'bk studio bg-' + (studioBg[id] || 'red'); d.innerHTML = studio; bk.replaceWith(d);
    };
    [alt.querySelector('img'), back.querySelector('.bk')].forEach(img => img.addEventListener('error', fallback, {once: true}));
  });
})();
