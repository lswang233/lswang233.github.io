'use strict';
const $ = (sel, root=document) => root.querySelector(sel);
const $$ = (sel, root=document) => [...root.querySelectorAll(sel)];
const zh = document.documentElement.lang==='zh-CN';
const tr = (a,b) => zh ? b : a;
const menu = $('#menu'), nav = $('#nav');
function toggle(open) {
  menu.setAttribute('aria-expanded',String(open));
  nav.classList.toggle('open',open);
}
menu.addEventListener('click',()=>toggle(menu.getAttribute('aria-expanded')!=='true'));
document.addEventListener('click',e=>{if(!menu.contains(e.target))toggle(false)});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&nav.classList.contains('open')){toggle(false);menu.focus()}});
const items=$$('nav a'), sections=items.map(a=>$(a.hash));
let active='';
function updateNav(){
 const current= Math.ceil(scrollY+innerHeight)>=document.documentElement.scrollHeight-2 ? sections.at(-1) : sections.filter(n=>n.getBoundingClientRect().top<135).at(-1)||sections[0];
 if(current.id!==active){
  active=current.id;
  for (const link of items) {
   if(link.hash==='#'+active)link.setAttribute('aria-current','location');else link.removeAttribute('aria-current')
  }
  const target=$('.language');target.hash=active==='about'?'':active;
 }
}
window.addEventListener('scroll',updateNav,{passive:true});
window.addEventListener('resize',updateNav);
window.addEventListener('load',updateNav);
updateNav();
const more=$('#more-news');
function news(expand) {
  $('#past').classList.toggle('expanded',expand);
  more.setAttribute('aria-expanded',String(expand));
  more.firstChild.textContent=expand?tr('Show less','收起动态'):tr('Show more','更多动态');
}
more.addEventListener('click',()=>news(!$('#past').classList.contains('expanded')));
const filters=$$('.tab'), q=$('#query'), papers=$$('.entry');
let mode='selected';
const textIndex=papers.map(p=>[p.dataset.index,$('h3',p).innerText||$('h3',p).textContent,$('.authors',p).textContent,$('.meta',p).textContent,$('.summary',p).textContent].join(' ').toLowerCase());
function filter(){
 const keys=q.value.toLowerCase().trim().split(/\s+/);
 let count=0;
 filters.forEach(b=>b.setAttribute('aria-pressed',String(mode===b.dataset.filter)));
 papers.forEach((p,i)=>{
  const ok= (mode==='all'|| (mode==='selected'&&p.dataset.featured==='1') || p.dataset.kind===mode) && keys.every(k=>textIndex[i].includes(k));
  p.classList.toggle('matched',ok);
  p.hidden=!ok;
  if(ok)count++;
 });
 $('#empty').hidden=!!count;
 $('#hits').textContent=tr(count+' matching publications','找到 '+count+' 篇论文');
}
filters.forEach(b=>b.addEventListener('click',()=>{mode=b.dataset.filter;filter()}));
q.addEventListener('input',()=>{if(mode==='selected'&&q.value.trim())mode='all';filter()});
$('#clear').addEventListener('click',()=>{q.value='';mode='all';filter();q.focus()});
const alt=$('.language');
alt.addEventListener('click',()=>{
 const url=new URL(alt.href);
 if(mode!=='selected')url.searchParams.set('view',mode);
 if(q.value.trim())url.searchParams.set('q',q.value.trim());
 if($('#past').classList.contains('expanded'))url.searchParams.set('news','all');
 alt.href=url.href;
});
const params=new URLSearchParams(location.search);
if(filters.some(b=>b.dataset.filter===params.get('view')))mode=params.get('view');
if(params.get('q'))q.value=params.get('q');
if(params.get('news')==='all')news(true);
if(papers.some(p=>'#'+p.id===location.hash))mode='all';
filter();
const pop=$('#pop'), caption=$('#dialog-heading'), picture=$('.image-preview'), citation=$('.citation');
let downloadUrl;
function show(p,action){
 const cite=action==='cite';
 picture.hidden=cite;
 citation.hidden=!cite;
 caption.textContent=cite?tr('BibTeX citation','BibTeX 引用'):$('span',p).textContent+' · '+$('.meta span:nth-child(2)',p).textContent;
 if(cite){
   const t=$('template',p).content.textContent;
   $('pre',pop).textContent=t;
   downloadUrl=URL.createObjectURL(new Blob([t+'\n'],{type:'text/plain;charset=utf-8'}));
   const a=$('#save');a.href=downloadUrl;a.download=p.dataset.key+'.bib';
   $('#copy-status').textContent='';
   $('#copy span').textContent=tr('Copy BibTeX','复制 BibTeX');
 }else{
   const img=$('#zoom');img.src=$('img',p).src;img.alt=$('img',p).alt;
   $('p',picture).textContent=$('h3',p).textContent;
 }
 pop.showModal();
}
$('.papers').addEventListener('click',e=>{
 const b=e.target.closest('button[data-action]');if(!b)return;
 const action=b.dataset.action,p=b.closest('.entry');
 if(action==='abstract'){
  const note=$('.summary',p);note.hidden=!note.hidden;
  b.setAttribute('aria-expanded',String(!note.hidden))
 }else show(p,action);
});
$('#close').addEventListener('click',()=>pop.close());
pop.addEventListener('click',e=>{if(e.target===pop)pop.close()});
pop.addEventListener('close',()=>{if(downloadUrl){URL.revokeObjectURL(downloadUrl);downloadUrl=undefined}});
$('#copy').addEventListener('click',async()=>{
 const pre=$('pre',pop);let ok=false;
 try{await navigator.clipboard.writeText(pre.textContent);ok=true}
 catch{
  const selection=window.getSelection(),range=document.createRange();
  range.selectNodeContents(pre);selection.removeAllRanges();selection.addRange(range);
  try{ok=document.execCommand('copy')}catch{}
  if(ok)selection.removeAllRanges();
 }
 if(ok)$('#copy span').textContent=tr('Copied','已复制');
 else $('#copy-status').textContent=tr('Citation selected. Press Ctrl+C or ⌘C to copy.','引用已选中，按 Ctrl+C 或 ⌘C 复制。');
});