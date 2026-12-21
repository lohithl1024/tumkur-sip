const $ = selector => document.querySelector(selector);
const dialog = $('dialog');
const storageKey = 'tumkur-bag';
const bag = JSON.parse(localStorage.getItem(storageKey) || '{}');
let menu, timer;

$('.mobile').onclick = e => e.target.setAttribute('aria-expanded', $('nav').classList.toggle('open'));
$('header').addEventListener('click', event => {
  if (event.target.closest('a, .bag')) {
    $('nav').classList.remove('open');
    $('.mobile').setAttribute('aria-expanded', false);
  }
});
function updateNav() {
  $('header').classList.toggle('small', scrollY > 60);
  const links = [...document.querySelectorAll('nav a')];
  let current = links.filter(a => $(a.hash).getBoundingClientRect().top <= 130).pop();
  if (scrollY + innerHeight >= document.documentElement.scrollHeight - 2)
    current = location.hash === '#visit' ? links[3] : links[4];
  links.forEach(a => a.classList.toggle('active', a === current));
}
addEventListener('scroll', updateNav);
addEventListener('hashchange', updateNav);
updateNav();

const photos = [['hero', $('.photo img').alt], ['8','Vanilla cold brew'], ['14','Latte art']];
let slide = 0;
document.querySelectorAll('.controls button').forEach((button,index) => {
  button.onclick = () => {
    slide = (slide + (index ? 1 : 2)) % photos.length;
    const image = new Image();
    image.src = 'assets/' + photos[slide][0] + '.jpg';
    image.alt = photos[slide][1];
    $('.photo img').replaceWith(image);
    $('.controls span').textContent = '0' + (slide+1);
    $('.controls i').style.setProperty('--progress', (slide+1)*100/3 + '%');
  };
});
const repeat = $('.strip div').cloneNode(true);
repeat.setAttribute('aria-hidden',true);
$('.strip').append(repeat);
if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const messages = [$('.notice span').textContent,'Your daily dose of good coffee','Discover our signature South Indian filter coffee'];
  let index = 0;
  setInterval(() => $('.notice span').textContent = messages[++index % 3], 5500);
  const observer = new IntersectionObserver(entries => entries.forEach(entry => {
    if (!entry.isIntersecting) return;
    entry.target.animate([{opacity:.3,transform:'translateY(16px)'},{}],{duration:550});
    observer.unobserve(entry.target);
  }));
  document.querySelectorAll('.block').forEach(block => observer.observe(block));
}

function showMenu(category) {
  $('#products').innerHTML = menu.map(([name,price,type,description],id) =>
    category !== 'All' && category !== type ? '' :
    `<article><div><img loading="lazy" src="assets/${id}.jpg" alt="${name}"></div>
    <small title="Vegetarian" aria-label="Vegetarian, ${type}">${type} · Veg</small>
    <h3>${name}</h3><p>${description}</p><strong>₹${price}</strong>
    <button aria-label="Add ${name}" data-id="${id}">+</button></article>`).join('');
  for (const btn of $('#filters').children) btn.setAttribute('aria-pressed', btn.textContent === category);
}
function updateCount() {
  localStorage.setItem(storageKey, JSON.stringify(bag));
  $('.bag b').textContent = Object.values(bag).reduce((sum,q) => sum+q,0);
}
function change(id,delta) {
  bag[id] = Math.min(20,(bag[id] || 0)+delta);
  if (!bag[id]) delete bag[id];
  updateCount();
}
$('#products').onclick = event => {
  const id = event.target.dataset.id;
  if (id === undefined) return;
  $('#toast').textContent = bag[id] === 20 ? 'Limit of 20 per item' : menu[id][0] + ' added';
  change(id,1);
  clearTimeout(timer);
  timer = setTimeout(() => $('#toast').textContent = '',2000);
};
$('.close').onclick = () => dialog.close();

function renderBag() {
  let total = 0;
  const lines = Object.entries(bag).map(([id,q]) => {
    const [name,price] = menu[id];
    total += price*q;
    return `<div class="row"><span>${name}<br>₹${price*q}</span>
      <button data-id="${id}" data-step="-1" aria-label="Remove one ${name}">−</button>${q}
      <button data-id="${id}" data-step="1" aria-label="Add one ${name}" ${q===20?'disabled':''}>+</button></div>`;
  });
  $('#contents').innerHTML = '<h2>Your bag</h2>' + (total ? lines.join('') +
    `<p class="row">Total <strong>₹${total}</strong></p><button class="btn" id="checkout">Continue to pickup</button>`
    : '<p>Your bag is empty.</p><a href="#menu" class="btn">Explore Our Menu</a>');
  if (!total) $('#contents a').onclick = () => dialog.close();
  else $('#checkout').onclick = () => checkout(total);
  document.querySelectorAll('[data-step]').forEach(button => button.onclick = () => {
    change(button.dataset.id, Number(button.dataset.step));
    renderBag();
  });
}
function checkout(total) {
  $('#contents').innerHTML = `<h2>Café pickup</h2><p>BH Road, Tumkur · Demo order only. Use fictional contact details.<br>Pay ₹${total} at the café.</p>
    <form><label>Your name<input required name="customer" maxlength="80" autocomplete="name"></label>
    <label>Mobile number<input required name="phone" type="tel" pattern="[6-9][0-9]{9}" placeholder="10-digit Indian number" autocomplete="tel-national"></label>
    <p role="alert"></p><button class="btn">Place order · ₹${total}</button></form><br><button class="link">Edit bag</button>`;
  $('#contents .link').onclick = renderBag;
  $('form').onsubmit = async event => {
    event.preventDefault();
    const form = event.target;
    const payload = {...Object.fromEntries(new FormData(form)),bag,total};
    form.querySelector('button').disabled = true;
    $('#contents .link').disabled = $('.close').disabled = true;
    dialog.oncancel = e => e.preventDefault();
    try {
      const response = await fetch('orders.php',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)});
      const result = await response.json();
      if (!response.ok || !result.id) throw Error();
      Object.keys(bag).forEach(key => delete bag[key]);
      updateCount();
      $('#contents').innerHTML = `<h2>Order #${result.id}</h2><p>Thanks! Your demo pickup order was received. Pay ₹${total} at the café.</p><button class="btn">Done</button>`;
      $('#contents button').onclick = () => dialog.close();
    } catch {
      form.querySelector('p').textContent = 'Could not confirm your order. Check your details and server connection.';
      form.querySelector('button').disabled = $('#contents .link').disabled = false;
    } finally {
      $('.close').disabled = false;
      dialog.oncancel = null;
    }
  };
}
fetch('menu.json').then(response => response.json()).then(data => {
  menu = data;
  for (const id in bag) if (!menu[id] || !Number.isInteger(bag[id]) || bag[id]<1 || bag[id]>20) delete bag[id];
  for (const category of new Set(['All',...menu.map(item => item[2])])) {
    const button = document.createElement('button');
    button.textContent = category;
    button.onclick = () => showMenu(category);
    $('#filters').append(button);
  }
  showMenu('All');
  updateCount();
  $('.bag').onclick = () => { renderBag(); dialog.showModal(); };
}).catch(() => $('#products').textContent = 'Menu unavailable. Please open this site through the PHP server.');
