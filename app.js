const WHATSAPP = '5521985582757';
const money = value => value.toLocaleString('pt-BR', {style:'currency', currency:'BRL'});
let menu = {dishes:[], sides:[]};
const state = new Map();

async function loadMenu(){
  const response = await fetch('menu.json', {cache:'no-store'});
  menu = await response.json();
  render();
}

function render(){
  const root = document.querySelector('#menu');
  root.innerHTML = '';
  menu.dishes.forEach((dish, index) => {
    const item = state.get(index) || {qty:0, sides:new Set()};
    state.set(index, item);
    const card = document.createElement('article');
    card.className = 'card' + (item.qty ? ' selected' : '');
    const icons=['🥩','🍖','🥩','🍗','🍛','🍗','🍗','🍗'];
    card.innerHTML = `<div class="dish-icon">${icons[index]||'🍽️'}</div><h3></h3>${dish.description ? '<p class="desc"></p>' : ''}<span class="price">${money(dish.price)}</span>
      <div class="qty"><button aria-label="Diminuir">−</button><strong>${item.qty}</strong><button aria-label="Aumentar">+</button></div>
      <div class="sides"><p>Acompanhamentos</p></div>`;
    card.querySelector('h3').textContent = dish.name;
    if(dish.description) card.querySelector('.desc').textContent = dish.description;
    const [minus, plus] = card.querySelectorAll('.qty button');
    minus.onclick = () => { item.qty = Math.max(0, item.qty - 1); render(); };
    plus.onclick = () => { item.qty += 1; render(); };
    const sides = card.querySelector('.sides');
    menu.sides.forEach(side => {
      const label = document.createElement('label');
      label.className = 'side';
      const input = document.createElement('input');
      input.type = 'checkbox'; input.checked = item.sides.has(side);
      input.onchange = () => input.checked ? item.sides.add(side) : item.sides.delete(side);
      label.append(input, document.createTextNode(side));
      sides.append(label);
    });
    root.append(card);
  });
  updateTotals();
}

function selected(){
  return menu.dishes.map((dish,index)=>({dish,...state.get(index)})).filter(item=>item.qty>0);
}
function deliveryType(){ return document.querySelector('input[name=delivery]:checked').value; }
function totals(){
  const subtotal = selected().reduce((sum,item)=>sum + item.dish.price * item.qty, 0);
  const fee = deliveryType() === 'Entrega' ? 5 : 0;
  return {subtotal, fee, total:subtotal + fee};
}
function updateTotals(){
  const t = totals();
  document.querySelector('#subtotal').textContent = money(t.subtotal);
  document.querySelector('#fee').textContent = money(t.fee);
  document.querySelector('#total').textContent = money(t.total);
  const items = selected();
  document.querySelector('#summary').textContent = items.length
    ? items.map(item=>`${item.qty}x ${item.dish.name} — ${money(item.dish.price*item.qty)}${item.sides.size ? `\nAcompanhamentos: ${[...item.sides].join(', ')}` : ''}`).join('\n')
    : 'Nenhum prato selecionado.';
  document.querySelector('#cartCount').textContent = `${items.reduce((s,i)=>s+i.qty,0)} ${items.reduce((s,i)=>s+i.qty,0)===1?'item':'itens'}`;
  document.querySelector('#cartTotal').textContent = money(t.subtotal);
  document.querySelector('#addressFields').style.display = deliveryType() === 'Entrega' ? '' : 'none';
}
document.querySelectorAll('input[name=delivery]').forEach(input=>input.addEventListener('change',updateTotals));

document.querySelector('#send').onclick = () => {
  const error = document.querySelector('#error');
  const name = document.querySelector('#name').value.trim();
  const type = deliveryType();
  const address = document.querySelector('#address').value.trim();
  const place = document.querySelector('#place').value.trim();
  const reference = document.querySelector('#reference').value.trim();
  const notes = document.querySelector('#notes').value.trim();
  const items = selected();
  if(!items.length) return error.textContent = 'Escolha pelo menos um prato.';
  if(!name) return error.textContent = 'Digite seu nome.';
  if(type === 'Entrega' && (!address || !place)) return error.textContent = 'Preencha o endereço e o lugar da Cidade de Deus.';
  error.textContent = '';
  const t = totals();
  const lines = [
    'Olá, Sabores Grazi! Quero fazer um pedido:', '',
    `Nome: ${name}`, '',
    ...items.flatMap(item=>[
      `${item.qty}x ${item.dish.name} — ${money(item.dish.price*item.qty)}`,
      ...(item.sides.size ? [`Acompanhamentos: ${[...item.sides].join(', ')}`] : [])
    ]), '',
    `Subtotal: ${money(t.subtotal)}`,
    `Taxa: ${money(t.fee)}`,
    `Total: ${money(t.total)}`, '',
    type === 'Entrega' ? `Entrega: ${address}\nLugar: ${place}${reference ? `\nPonto de referência: ${reference}` : ''}` : 'Retirada no local',
    ...(notes ? ['', `Observações: ${notes}`] : [])
  ];
  window.open(`https://wa.me/${WHATSAPP}?text=${encodeURIComponent(lines.join('\n'))}`, '_blank');
};

loadMenu().catch(()=>{ document.querySelector('#menu').textContent='Não foi possível carregar o cardápio agora.'; });
