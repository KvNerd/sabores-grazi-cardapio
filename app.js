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
  if(menu.closed){
    document.querySelector('.topbar span').textContent = '● Fechado — voltamos somente no dia 05/01/2027';
    document.querySelector('.hero h1').textContent = 'Voltamos dia 05/01/2027.';
    document.querySelector('.hero .lead').textContent = menu.closedMessage || 'Estamos fechados.';
    ['.hero-actions','.facts','.how','.checkout','.cartbar'].forEach(sel=>{const el=document.querySelector(sel); if(el) el.style.display='none';});
    document.querySelector('.section-head h2').textContent = menu.closedTitle || 'Estamos fechados';
    document.querySelector('.section-head p').textContent = 'Agradecemos a preferência e desejamos um feliz Ano Novo!';
    root.innerHTML = `<article class="card" style="text-align:center;padding:2rem 1.25rem"><div class="dish-icon">🍽️</div><h3>${menu.closedTitle || 'Estamos fechados'}</h3><p class="desc" style="font-size:1.15rem">${menu.closedMessage || ''}</p></article>`;
    return;
  }
  root.innerHTML = '';
  menu.dishes.forEach((dish, index) => {
    const item = state.get(index) || {qty:0, sides:new Set()};
    state.set(index, item);
    const card = document.createElement('article');
    card.className = 'card' + (item.qty ? ' selected' : '');
    const icons=['🥩','🍖','🥩','🍗','🍛','🍗','🍗','🍗'];
    card.innerHTML = `<div class="dish-icon">${icons[index]||'🍽️'}</div><h3></h3>${dish.description ? '<p class="desc"></p>' : ''}<span class="price">${money(dish.price)}</span>
      <div class="qty"><button aria-label="Diminuir">−</button><strong>${item.qty}</strong><button aria-label="Aumentar">+</button></div>
      <div class="sides"><p>Farofa inclusa no prato</p><p>Escolha 1 acompanhamento incluso. Extras: R$ 6,00 cada.</p></div>`;
    card.querySelector('h3').textContent = dish.name;
    if(dish.description) card.querySelector('.desc').textContent = dish.description;
    const [minus, plus] = card.querySelectorAll('.qty button');
    minus.onclick = () => { item.qty = Math.max(0, item.qty - 1); render(); };
    plus.onclick = () => { item.qty += 1; render(); };
    const sides = card.querySelector('.sides');
    menu.sides.filter(side=>side.toLowerCase()!=='farofa').forEach(side => {
      const label = document.createElement('label');
      label.className = 'side';
      const input = document.createElement('input');
      input.type = 'checkbox'; input.checked = item.sides.has(side);
      input.onchange = () => { input.checked ? item.sides.add(side) : item.sides.delete(side); render(); };
      label.append(input, document.createTextNode(side)); const tag=document.createElement('small'); tag.textContent=item.sides.size>1&&[...item.sides].indexOf(side)>0?' + R$ 6,00':' incluso'; label.append(tag);
      sides.append(label);
    });
    root.append(card);
  });
  updateTotals();
}

function extraSides(item){return Math.max(0,item.sides.size-1);}
function itemTotal(item){return (item.dish.price + extraSides(item)*6)*item.qty;}
function sidesText(item){const extras=extraSides(item);return `${item.sides.size?[...item.sides].join(', '):'Sem acompanhamento'}${extras?` (${extras} extra${extras>1?'s':''}: ${money(extras*6*item.qty)})`:''}`;}
function selected(){
  return menu.dishes.map((dish,index)=>({dish,...state.get(index)})).filter(item=>item.qty>0);
}
function deliveryType(){ return document.querySelector('input[name=delivery]:checked').value; }
function totals(){
  const subtotal = selected().reduce((sum,item)=>sum + itemTotal(item), 0);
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
    ? items.map(item=>`${item.qty}x ${item.dish.name} — ${money(item.dish.price*item.qty)}\nAcompanhamentos: ${sidesText(item)}`).join('\n')
    : 'Nenhum prato selecionado.';
  document.querySelector('#cartCount').textContent = `${items.reduce((s,i)=>s+i.qty,0)} ${items.reduce((s,i)=>s+i.qty,0)===1?'item':'itens'}`;
  document.querySelector('#cartTotal').textContent = money(t.total);
  document.querySelector('#addressFields').style.display = deliveryType() === 'Entrega' ? '' : 'none';
}
document.querySelectorAll('input[name=delivery]').forEach(input=>input.addEventListener('change',updateTotals));
document.querySelectorAll('input[name=payment]').forEach(input=>input.addEventListener('change',()=>{document.querySelector('#changeField').style.display=document.querySelector('input[name=payment]:checked').value==='Dinheiro'?'':'none';}));

document.querySelector('#send').onclick = () => {
  const error = document.querySelector('#error');
  const name = document.querySelector('#name').value.trim();
  const type = deliveryType();
  const address = document.querySelector('#address').value.trim();
  const place = document.querySelector('#place').value.trim();
  const reference = document.querySelector('#reference').value.trim();
  const notes = document.querySelector('#notes').value.trim();
  const payment = document.querySelector('input[name=payment]:checked').value;
  const change = document.querySelector('#change').value.trim();
  const items = selected();
  if(!items.length) return error.textContent = 'Escolha pelo menos um prato.';
  if(!name) return error.textContent = 'Digite seu nome.';
  if(type === 'Entrega' && (!address || !place)) return error.textContent = 'Preencha o endereço e o lugar da Cidade de Deus.';
  error.textContent = '';
  const t = totals();
  const lines = [
    '*NOVO PEDIDO — Sabores da Grazi*',
    '━━━━━━━━━━━━━━━',
    `*Nome:* ${name}`, '',
    '*Pedido:*',
    ...items.flatMap(item=>[
      `• ${item.qty}x ${item.dish.name} — ${money(item.dish.price*item.qty)}`,
      `   Acompanhamentos: ${sidesText(item)}`
    ]), '',
    '*Valores:*',
    `Subtotal dos pratos: ${money(items.reduce((sum,item)=>sum+item.dish.price*item.qty,0))}`,
    `Acompanhamentos extras: ${money(items.reduce((sum,item)=>sum+extraSides(item)*6*item.qty,0))}`,
    `Taxa de entrega: ${money(t.fee)}`,
    `*Total: ${money(t.total)}*`, '',
    type === 'Entrega' ? `*Entrega:* ${address}\n*Lugar:* ${place}${reference ? `\n*Ponto de referência:* ${reference}` : ''}` : '*Retirada no local*',
    `*Pagamento:* ${payment}${payment==='Dinheiro' ? (change ? ` (troco para R$ ${change})` : ' (sem troco)') : ''}`,
    ...(notes ? ['', `*Observações:* ${notes}`] : []),
    '━━━━━━━━━━━━━━━',
    'Obrigado!'
  ];
  window.open(`https://wa.me/${WHATSAPP}?text=${encodeURIComponent(lines.join('\n'))}`, '_blank');
};

loadMenu().catch(()=>{ document.querySelector('#menu').textContent='Não foi possível carregar o cardápio agora.'; });
