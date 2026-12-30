const { t } = window.i18n;
let lastNotice;
const form = document.querySelector('#link-form');
const notice = document.querySelector('#notice');
const search = document.querySelector('#search');
const list = document.querySelector('#link-list');
const empty = document.querySelector('#empty-state');
let links = [];

async function requestJson(path, options = {}) {
  const response = await fetch(path, { ...options, headers: { 'Content-Type': 'application/json', ...options.headers } });
  const data = await response.json();
  if (!response.ok) throw new Error(data.message || 'The request could not be completed.');
  return data;
}

function showNotice(message, isError = false, url = '') {
  lastNotice = [message, isError, url];
  notice.textContent = t(message) + (url ? ' ' + url : '');
  notice.classList.toggle('error', isError);
  notice.hidden = false;
}

function formatDate(value) {
  return new Intl.DateTimeFormat(i18n.locale, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value));
}

function element(tag, className, text) {
  const node = document.createElement(tag);
  node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function renderSummary() {
  document.querySelector('#total-links').textContent = String(links.length);
  document.querySelector('#total-clicks').textContent = String(links.reduce((sum, link) => sum + link.clicks, 0));
  document.querySelector('#active-links').textContent = String(links.filter(link => !link.expired).length);
}

async function copyLink(link) {
  try {
    await navigator.clipboard.writeText(link.shortUrl);
    showNotice('Short link copied to your clipboard.');
  } catch {
    showNotice('Copy this short link:', false, link.shortUrl);
  }
}

function renderLink(link) {
  const card = element('article', 'link-card');
  const details = element('div', 'link-details');
  const shortLink = element('a', 'short-link', link.shortUrl);
  shortLink.href = link.shortUrl;
  shortLink.target = '_blank';
  shortLink.rel = 'noopener noreferrer';
  shortLink.setAttribute('aria-label', i18n.es ? `Abrir enlace corto ${link.code} en otra pestaña` : `Open short link ${link.code} in a new tab`);
  const destination = element('p', 'destination', link.url);
  destination.title = link.url;
  const metadata = element('div', 'link-meta');
  metadata.append(element('span', link.expired ? 'status expired' : 'status', link.expired ? t('Expired') : t('Active')));
  metadata.append(element('span', '', `${link.clicks} ${link.clicks === 1 ? t('click') : t('clicks')}`));
  metadata.append(element('span', '', link.expiresAt ? `${t('Expires')} ${formatDate(link.expiresAt)}` : t('No expiration')));
  details.append(shortLink, destination, metadata);
  const copy = element('button', 'copy-button', t('Copy link'));
  copy.type = 'button';
  copy.setAttribute('aria-label', `${t('Copy short link')} ${link.code}`);
  copy.addEventListener(t('click'), () => copyLink(link));
  card.append(details, copy);
  return card;
}

function renderLinks() {
  const term = search.value.trim().toLowerCase();
  const filtered = links.filter(link => `${link.code} ${link.url}`.toLowerCase().includes(term));
  list.replaceChildren(...filtered.map(renderLink));
  empty.hidden = filtered.length > 0;
  empty.querySelector('h3').textContent = term ? t('No links match that search.') : t('Your next good link starts here.');
  empty.querySelector('p').textContent = term ? t('Try another destination or alias.') : t('Create your first short link using the form above.');
  renderSummary();
}

async function loadLinks() {
  const refresh = document.querySelector('#refresh-button');
  refresh.disabled = true;
  try {
    links = await requestJson('/api/links');
    renderLinks();
  } catch (error) {
    showNotice(error.message, true);
  } finally {
    refresh.disabled = false;
  }
}

function readPayload() {
  const data = new FormData(form);
  const expiration = data.get('expiresAt');
  const expiresAt = expiration ? new Date(expiration).toISOString() : null;
  return { url: data.get('url').trim(), alias: data.get('alias').trim() || null, expiresAt };
}

async function handleCreate(event) {
  event.preventDefault();
  const button = document.querySelector('#create-button');
  button.disabled = true;
  try {
    const result = await requestJson('/api/links', { method: 'POST', body: JSON.stringify(readPayload()) });
    form.reset();
    search.value = '';
    showNotice('Ready to share:', false, result.shortUrl);
    await loadLinks();
  } catch (error) {
    showNotice(error.message, true);
  } finally {
    button.disabled = false;
  }
}

form.addEventListener('submit', handleCreate);
search.addEventListener('input', renderLinks);
document.querySelector('#refresh-button').addEventListener(t('click'), loadLinks);
loadLinks();

window.addEventListener('languagechangeapp', () => {
  renderLinks();
  if (lastNotice) showNotice(...lastNotice);
});

/* Bilingual form controls */
;(() => {
'use strict';
const tr=(en,es)=>document.documentElement.lang.startsWith('es')?es:en;
function node(tag,cls='',text=''){
  const result=document.createElement(tag);
  result.className=cls;
  result.textContent=text;
  return result;
}
function commit(field,value){
  if(field.value===value)return;
  field.value=value;
  for(const type of ['input','change'])field.dispatchEvent(new Event(type,{bubbles:true}));
}
function button(text,label,click){
  const btn=node('button','',text);
  btn.type='button';
  if(label)btn.setAttribute('aria-label',label);
  btn.onclick=click;
  return btn;
}
// Use the existing form field for validation, submission and manual keyboard entry.
const dateField = 'input:is([type=date],[type=datetime-local])';
const pad = value => String(value).padStart(2, '0');
const iso = d => [String(d.getFullYear()).padStart(4,'0'),pad(d.getMonth()+1),pad(d.getDate())].join('-');
function moveMonth(d, step) {
  const day = d.getDate();
  d.setDate(1);
  d.setMonth(d.getMonth()+step);
  d.setDate(Math.min(day, new Date(d.getFullYear(),d.getMonth()+1,0).getDate()));
}
function clock(panel, date, apply, save) {
  const box = node('div','cc-clock');
  const hour = numberField(tr('Hours','Horas'),0,23,date.getHours());
  const minute = numberField(tr('Minutes','Minutos'),0,59,date.getMinutes());
  box.append(node('span','',tr('Time · 24 h','Hora · 24 h')),hour,':',minute);
  panel.append(box);
  apply.onclick = () => {
    if(hour.reportValidity() && minute.reportValidity()) {
      date.setHours(hour.valueAsNumber,minute.valueAsNumber,0,0);
      save();
    }
  };
}
function numberField(label, min, max, value) {
  const input = node('input','cc-number');
  Object.assign(input,{type:'number',inputMode:'numeric',min,max,value:pad(value),required:true});
  input.setAttribute('aria-label',label);
  input.onfocus=()=>input.select();
  input.onchange=()=>{if(input.validity.valid)input.value=pad(input.valueAsNumber)};
  return input;
}
function calendar(field) {
  const timed=field.type==='datetime-local', today=new Date();
  const selected=field.value?new Date(field.value+(timed?'':'T12:00:00')):new Date();
  if(timed&&!field.value)selected.setMinutes(60,0,0);
  const locale=tr('en-US','es-ES'), weekStart=tr(0,1);
  const panel=node('dialog','cc-calendar');
  const label=timed?tr('Date and time','Fecha y hora'):tr('Choose date','Elegir fecha');
  panel.setAttribute('aria-label',label);
  const top=node('div','cc-top'), title=node('strong','',label);
  const close=button('×',tr('Cancel','Cancelar'),()=>panel.close());
  top.append(title,close);
  const bar=node('div','cc-bar'), month=node('strong');
  month.setAttribute('aria-live','polite');
  const year=numberField(tr('Year','Año'),1000,9999,selected.getFullYear());
  year.onchange=()=>{
    if(!year.validity.valid){year.value=selected.getFullYear();return}
    moveMonth(selected,(year.valueAsNumber-selected.getFullYear())*12);
    render();
  };
  function change(step) {
    moveMonth(selected,step);
    render();
  }
  const prev=button('‹',tr('Previous month','Mes anterior'),()=>change(-1));
  const next=button('›',tr('Next month','Mes siguiente'),()=>change(1));
  bar.append(prev,month,year,next);
  const grid=node('div','cc-grid');
  const week=node('div','cc-week');
  const names=tr(['Su','Mo','Tu','We','Th','Fr','Sa'],['Lu','Ma','Mi','Ju','Vi','Sá','Do']);
  names.forEach(name=>week.append(node('span','',name)));
  panel.append(top,bar,week,grid);
  const actions=node('div','cc-actions');
  const apply=button(tr('Apply','Aplicar'));
  const current=button(tr('Today','Hoy'),null,()=>{
    selected.setTime(today.getTime());
    if(timed)render(); else save();
  });
  actions.append(current);
  if(!field.required)actions.append(button(tr('Clear','Borrar'),null,()=>finish('')));
  if(timed){clock(panel,selected,apply,save);actions.append(apply)}
  panel.append(actions);
  function choose(day) {
    selected.setDate(day);
    if(!timed)save();
    else {render();focusDay()}
  }
  function focusDay(){grid.querySelector('[tabindex="0"]').focus({preventScroll:true})}
  function render() {
    const y=selected.getFullYear(),m=selected.getMonth();
    month.textContent=selected.toLocaleString(locale,{month:'long'});
    year.value=y;
    prev.disabled=y<=1000 && m===0;
    next.disabled=y>=9999 && m===11;
    grid.replaceChildren();
    const offset=(new Date(y,m,1).getDay()+7-weekStart)%7;
    const last=new Date(y,m+1,0).getDate();
    for(let i=1;i<=last;i++){
      const day=new Date(y,m,i,12);
      const item=button(i,day.toLocaleDateString(locale,{dateStyle:'full'}),()=>choose(i));
      if(i===1)item.style.gridColumnStart=offset+1;
      item.dataset.day=i;
      if(iso(day)===iso(today))item.setAttribute('aria-current','date');
      item.setAttribute('aria-pressed',i===selected.getDate());
      item.tabIndex=i===selected.getDate()?0:-1;
      grid.append(item);
    }
  }
  grid.onkeydown=e=>{
    const shifts={ArrowLeft:-1,ArrowRight:1,ArrowUp:-7,ArrowDown:7};
    const copy=new Date(selected);
    if(Object.hasOwn(shifts,e.key))copy.setDate(copy.getDate()+shifts[e.key]);
    else if(e.key==='PageUp'||e.key==='PageDown')moveMonth(copy,e.key==='PageUp'?-1:1);
    else return;
    e.preventDefault();
    if(copy.getFullYear()<1000||copy.getFullYear()>9999)return;
    selected.setTime(copy.getTime());render();focusDay();
  };
  function save() {
    finish(iso(selected)+(timed?'T'+pad(selected.getHours())+':'+pad(selected.getMinutes()):''));
  }
  function finish(value) {
    panel.close();
    commit(field,value);
  }
  panel.onclose=()=>{
    panel.remove();
    field.focus({preventScroll:true});
  };
  panel.onclick=e=>{
    if(e.target!==panel)return;
    const r=panel.getBoundingClientRect();
    if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)panel.close();
  };
  render();
  document.body.append(panel);
  panel.showModal();focusDay();
}
function openDate(event) {
  const field=event.target;
  if(!field.matches(dateField)||field.disabled||field.readOnly)return;
  if(event.type==='keydown' && !['Enter',' ','F4'].includes(event.key) && !(event.altKey&&event.key==='ArrowDown'))return;
  event.preventDefault();
  calendar(field);
}
if(typeof HTMLDialogElement!=='undefined' && HTMLDialogElement.prototype.showModal){
  document.documentElement.classList.add('cc-dates');
  document.addEventListener('click',openDate,true);
  document.addEventListener('keydown',openDate,true);
}

// Keep form values on the original control. A top-layer list also works inside the recipe dialog.
if (HTMLElement.prototype.showPopover) {
  const suggestions=document.querySelector('input[list="targets"]');
  const targets=suggestions?.list;
  if(targets){
    suggestions.removeAttribute('list');
    suggestions.setAttribute('role','combobox');
    suggestions.setAttribute('aria-autocomplete','list');
    suggestions.setAttribute('aria-expanded','false');
    suggestions.autocomplete='off';
  }
  const menu=node('div','cc-options');
  menu.id='cc-options';
  menu.popover='manual';
  menu.setAttribute('role','listbox');
  let field,active=-1,letters='',reset;
  const isField=el=>el.matches('select:not([multiple]):enabled')||el===suggestions;
  function dismiss(){
    if(!field)return;
    menu.hidePopover();menu.remove();
    field.setAttribute('aria-expanded','false');
    field.removeAttribute('aria-controls');
    field.removeAttribute('aria-activedescendant');
    field=null;active=-1;letters='';
    clearTimeout(reset);
  }
  function highlight(index){
    const items=menu.children;
    if(index<0||index>=items.length)return;
    items[active]?.classList.remove('cc-active');
    active=index;
    const item=items[index];
    item.classList.add('cc-active');
    if(item.offsetTop<menu.scrollTop)menu.scrollTop=item.offsetTop;
    if(item.offsetTop+item.offsetHeight>menu.scrollTop+menu.clientHeight)
      menu.scrollTop=item.offsetTop+item.offsetHeight-menu.clientHeight;
    field.setAttribute('aria-activedescendant',item.id);
  }
  function choose(item){
    const source=field;
    dismiss();
    source.focus({preventScroll:true});
    commit(source,item.dataset.value);
    if(!source.isConnected)document.getElementById(source.id)?.focus({preventScroll:true});
  }
  function place(){
    const r=field.getBoundingClientRect();
    const width=Math.min(innerWidth-24,Math.max(r.width,215));
    const above=r.top-16,below=innerHeight-r.bottom-16;
    const space=Math.max(above,below);
    menu.style.width=width+'px';
    menu.style.maxHeight=Math.min(380,Math.max(120,space))+'px';
    menu.style.left=Math.max(12,Math.min(innerWidth-width-12,r.left))+'px';
    const h=menu.offsetHeight;
    const y=h<=below||below>=above?r.bottom+6:r.top-6-h;
    menu.style.top=Math.max(8,Math.min(innerHeight-h-8,y))+'px';
  }
  function options(el,filter=false){
    const data=el===suggestions?targets:el;
    const list=Array.from(data.options).filter(o=>!o.disabled&&!o.hidden&&(!filter||o.value.toLowerCase().includes(el.value.toLowerCase())));
    if(!list.length){dismiss();return}
    if(field!==el){
      dismiss();field=el;
      (el.closest('dialog')||document.body).append(menu);
    }
    menu.setAttribute('aria-label',el.getAttribute('aria-label')||el.labels?.[0]?.firstChild?.textContent?.trim()||tr('Options','Opciones'));
    menu.replaceChildren();
    active=-1;
    list.forEach((o,i)=>{
      const item=node('div','cc-option',o.label||o.value);
      item.id='cc-option-'+i;
      item.dataset.value=o.value;
      item.setAttribute('role','option');
      item.setAttribute('aria-selected',o.value===el.value);
      item.onclick=()=>choose(item);
      menu.append(item);
    });
    el.setAttribute('aria-expanded','true');
    el.setAttribute('aria-controls',menu.id);
    if(!menu.matches(':popover-open'))menu.showPopover();
    place();
    highlight(Math.max(0,list.findIndex(o=>o.value===el.value)));
  }
  function keyboard(e) {
    const el=e.target;
    if(!isField(el))return;
    if(field!==el){
      if(['ArrowDown','ArrowUp','F4'].includes(e.key)||(el!==suggestions&&['Enter',' '].includes(e.key))){
        e.preventDefault();options(el);
      }
      return;
    }
    if(e.key==='Tab'){dismiss();return}
    if(e.key==='Escape'){e.preventDefault();e.stopPropagation();dismiss();return}
    if(e.key==='Enter'||(e.key===' '&&el!==suggestions)){
      e.preventDefault();choose(menu.children[active]);return;
    }
    const last=menu.children.length-1;
    const moves={ArrowDown:Math.min(last,active+1),ArrowUp:Math.max(0,active-1),Home:0,End:last};
    if(Object.hasOwn(moves,e.key)&&(el!==suggestions||e.key.startsWith('Arrow'))){
      e.preventDefault();highlight(moves[e.key]);return;
    }
    if(el===suggestions||e.key.length!==1||e.ctrlKey||e.metaKey||e.altKey)return;
    e.preventDefault();
    letters+=e.key.toLocaleLowerCase();
    clearTimeout(reset);reset=setTimeout(()=>letters='',700);
    highlight(Array.from(menu.children).findIndex(item=>item.textContent.toLocaleLowerCase().startsWith(letters)));
  }
  document.addEventListener('pointerdown',e=>{
    if(field&&field!==e.target&&!menu.contains(e.target))dismiss();
  },true);
  document.addEventListener('mousedown',e=>{
    if(menu.contains(e.target)){e.preventDefault();return}
    if(e.target.matches('select:enabled:not([multiple])')){
      e.preventDefault();e.target.focus({preventScroll:true});
    }
  },true);
  document.addEventListener('click',e=>{
    const el=e.target;
    if(!isField(el))return;
    if(el!==suggestions)e.preventDefault();
    if(field===el)dismiss();else options(el);
  },true);
  document.addEventListener('keydown',keyboard,true);
  document.addEventListener('focusin',e=>{if(field&&e.target!==field)dismiss()});
  suggestions?.addEventListener('input',e=>{if(e.isTrusted)options(suggestions,true)});
  document.addEventListener('scroll',e=>{
    if(!field||menu.contains(e.target))return;
    const r=field.getBoundingClientRect();
    if(!field.isConnected||r.bottom<=0||r.top>=innerHeight)dismiss();
    else place();
  },true);
  window.addEventListener('resize',dismiss);
  document.documentElement.classList.add('cc-menus');
}

})();
