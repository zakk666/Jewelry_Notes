'use strict'
const $=s=>document.querySelector(s), $$=s=>Array.from(document.querySelectorAll(s))
// Static hosts (including GitHub Pages and custom domains) are read-only.
const localApp=['localhost','127.0.0.1','[::1]'].includes(location.hostname)
if(localApp)$$('[data-local]').forEach(el=>el.hidden=false)
const paths={search:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0M15 15l6 6',folder:'M2 6a2 2 0 0 1 2-2h5l3 3h8a2 2 0 0 1 2 2v10H2Z',menu:'M3 5h18M3 12h18M3 19h18',down:'M12 2v13m-5-5 5 5 5-5M3 15v5h18v-5',edit:'M4 15 17 2l5 5L9 20l-6 1ZM14 5l5 5',book:'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14',image:'M3 3h18v18H3ZM3 17l6-6 5 5 3-3 4 4M16 8a1 1 0 1 1-2 0 1 1 0 1 1 2 0',pages:'M7 3h10l4 4v11H7ZM3 7v15h14M11 10h6m-6 4h6',check:'M4 12l5 5L20 5'}
function icon(n){return '<i><svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[n]+'"/></svg></i>'}
$$('[data-i]').forEach(i=>i.outerHTML=icon(i.dataset.i))
const labels=['','Bench fundamentals','Three-stone ring','Setting techniques','Chain repair & pavé','Bezels & baskets','Split shank','Claws & channels','Inlay & hinges','Engraving','French setting','Clasps & platinum','Trellis ring']
const docs=[''], disk=[''], md=markdownit({html:false})
// Both filenames identify the same figure, including in older Markdown backups.
const weekTwo={
 '2-94':'clay','3-235':'gallery','5-0':'flame','6-395':'seat',
 '7-208':'burs','8-448':'facet','9-54':'shoulder','9-324':'thirds'
}
const figures=new Map()
for(const original of assets.filter(a=>/-p\d+-\d+\.jpg$/.test(a))){
 const match=original.match(/\/w2-p([\d-]+)\.jpg$/)
 const refined=match?'images/w2-'+weekTwo[match[1]]+'.png':original.replace('.jpg','-refined.png')
 const pair={original,refined}
 figures.set(original,pair)
 figures.set(refined,pair)
 if(!assets.includes(refined))assets.push(refined)
}
// The launcher chooses a fresh port each time. Cookies persist across ports.
let artMode='original'
try{if(localApp&&document.cookie.split('; ').includes('benchArt=refined'))artMode='refined'}catch{}
function artSrc(src){return figures.get(src)?.[artMode]||src}
function artAttrs(src){
 return 'src="'+artSrc(src)+'"'+(figures.has(src)?' data-figure="'+src+'"':'')
}
const renderImage=md.renderer.rules.image
md.renderer.rules.image=(tokens,i,...args)=>{
 const token=tokens[i],src=token.attrGet('src')
 if(figures.has(src)){
  token.attrSet('data-figure',src)
  token.attrSet('src',artSrc(src))
 }
 token.attrSet('loading','lazy')
 return renderImage(tokens,i,...args)
}
function syncMode(){
 $$('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.mode===artMode))
}
function setMode(mode){
 if(!localApp)return
 artMode=mode
 try{document.cookie='benchArt='+mode+'; Max-Age=31536000; Path=/; SameSite=Strict'}catch{}
 syncMode()
 $$('img[data-figure]').forEach(img=>img.src=artSrc(img.dataset.figure))
 if($('#viewer').open)showPhoto()
}
if(localApp)$$('.artMode').forEach(group=>{
 group.innerHTML='<button data-mode="original">Original sketch</button><button data-mode="refined">Refined illustration</button>'
 group.querySelectorAll('button').forEach(b=>b.onclick=()=>setMode(b.dataset.mode))
})
syncMode()
document.addEventListener('error',e=>{
 const img=e.target
 if(img.tagName!=='IMG')return
 const pair=figures.get(img.getAttribute('src'))
 if(pair && img.getAttribute('src')===pair.refined)img.src=pair.original
},true)
md.validateLink=url=>assets.includes(url)||/^(?:Index|Week-(?:[1-9]|1[0-2]))\.md$/.test(url)
function valid(a){return Array.isArray(a)&&a.length===13&&a.every(s=>typeof s==='string')}
let week=2,tab=0,editing=false,before='',list=[],pos=0,failed=false
const esc=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
let saving=false, timer
function dirty(){return docs.some((s,i)=>i && s!==disk[i])}
function schedule(){
 clearTimeout(timer)
 if(!failed)$('#save').textContent='Saving…'
 timer=setTimeout(save,300)
}
async function save(){
 if(!localApp)return
 clearTimeout(timer)
 if(saving)return
 if(!dirty()){
  failed=false
  $('#save').textContent='Saved to disk'
  return
 }
 saving=true
 $('#save').textContent='Saving…'
 const snapshot=docs.slice(), changes={}
 snapshot.forEach((s,i)=>{
  if(i && s!==disk[i])changes['Week-'+i+'.md']=[disk[i],s]
 })
 try{
  const res=await fetch('/save',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(changes)})
  if(!res.ok)throw Error(res.status===409?await res.text():'Save failed')
  Object.assign(disk,snapshot)
  failed=false
  $('#save').textContent='Saved to disk'
 }catch(err){
  if(!failed)alert(err.message+'. Export your edits before reloading. Check that Open Bench Notes is running.')
  failed=true
  $('#save').textContent='Unsaved · Export now'
 }finally{
  saving=false
  if(!failed && dirty())schedule()
 }
}
window.onbeforeunload=e=>{if(saving||dirty()){e.preventDefault();e.returnValue=true}}
function parts(n){
 const s=docs[n], body=s.replace(/^# .*$/m,'').replace(/^\[Index\]\(Index.md\).*$/gm,'').replace(/^## Handwritten pages[ \t]*\n+(?:\[\d+\]\(images\/[^)]+\)(?: · )?)+/m,block=>block.replace(/[^\n]/g,''))
 const title=(s.match(/^# (.*)/m)?.[1]||labels[n]).replace(/^Week \d+ — /,'')
 const pics=Array.from(body.matchAll(/!\[([^\]]*)\]\(([^)]+)\)/g),m=>({alt:m[1],src:m[2]})).filter(p=>assets.includes(p.src))
 const pages=assets.filter(a=>new RegExp('^images/w'+n+'-p[0-9]+\\.jpg$').test(a)).sort((a,b)=>a.localeCompare(b,'en',{numeric:true})).map((src,i)=>({src,alt:'Week '+n+' · Page '+(i+1)}))
 return {body,title,pics,pages}
}
function nav(){
 updateTodoCount()
 let v=$('#q').value.trim().toLowerCase(),h=''
 for(let n=1;n<=12;n++){
  const {body,title}=parts(n),plain=body.replace(/\]\([^)]+\)/g,']').replace(/[#*\[\]!]/g,'').replace(/\s+/g,' ')
  const idx=plain.toLowerCase().indexOf(v)
  if(v&&idx<0&&!('week '+n+' '+title+' '+labels[n]).toLowerCase().includes(v))continue
  let snip=''
  if(v&&idx>=0)snip='<small>'+esc(plain.slice(Math.max(0,idx-26),idx+v.length+46))+'…</small>'
  h+='<button data-week="'+n+'" class="'+(n===week?'active':'')+'"><b>'+String(n).padStart(2,'0')+'</b><span>'+labels[n]+snip+'</span></button>'
 }
 $('#navTitle').textContent=v?'Search results':'Course weeks'
 $('nav').innerHTML=h||'<p>No matching notes</p>'
}
function route(n,t=0){
 if(editing)finish()
 document.body.classList.remove('open')
 week=n;tab=t
 const hash='#week-'+n+'-'+t
 if(location.hash!==hash)location.hash=hash
 render();scrollTo(0,0)
}
$('#compare').onclick=()=>{
 if(editing){comparison.toggle(parts(week).pages);return}
 if(tab){comparison.active=true;route(week);return}
 comparison.toggle(parts(week).pages)
}
function start(){
 const m=location.hash.match(/^#week-([1-9]|1[0-2])-([0-2])$/)
 if(editing)finish()
 week=m?+m[1]:2;tab=m?+m[2]:0
 render();scrollTo(0,0)
}
function render(){
 comparison.detach()
 nav()
 const {body,title,pics,pages}=parts(week)
 document.title=title+' · Bench Notes'
 $('#crumb').innerHTML='<b>New Approach</b><span>/</span>Week '+week
 if(localApp)$('#edit').innerHTML=icon('edit')+'Edit notes'
 if(localApp&&!failed&&!saving&&!dirty())$('#save').textContent=''
 $('#hero').innerHTML='<div><div class="eyebrow">Week '+String(week).padStart(2,'0')+'</div><h1>'+esc(title)+'</h1><p>'+pics.length+' illustration'+(pics.length===1?'':'s')+' &nbsp; · &nbsp; '+pages.length+' handwritten page'+(pages.length===1?'':'s')+'</p></div>'+(week===2?'<button class="heroArt" data-image="images/w2-clay.png" aria-label="Enlarge clay support illustration"><img '+artAttrs('images/w2-clay.png')+' alt="Clay support"></button>':'')
 $('#tabs').innerHTML=['Notes','Illustrations','Handwritten pages'].map((s,i)=>'<button data-tab="'+i+'" aria-pressed="'+(i===tab)+'" class="'+(i===tab?'selected':'')+'">'+icon(['book','image','pages'][i])+s+'</button>').join('')
 const c=$('#content')
 if(localApp)$('#artNote').hidden=tab===2 || !pics.length
 if(tab){
  const a=tab===1?pics:pages
  c.innerHTML='<div class="grid '+(tab===2?'pages':'')+'">'+(a.map(p=>'<button class="tile" data-image="'+p.src+'"><img loading="lazy" '+artAttrs(p.src)+' alt="">'+esc(p.alt)+'</button>').join('')||'No illustrations in this note.')+'</div>'
  return
 }
 const text=body.replace(/^> The eight illustrations are interpretive redrawings, drawn without a fixed scale\. Use the original sketches for dimensions and depth marks\.$/m,'')
 c.innerHTML='<div class="reading"><article>'+md.render(text,{week})+'</article><div class="toc"><div class="eyebrow">In this week</div></div></div>'
 $$('#content h2').forEach((h,i)=>{
  h.id='part'+i
  let b=document.createElement('button');b.textContent=h.textContent;b.onclick=()=>h.scrollIntoView();$('.toc').append(b)
 })
 $$('#content img').forEach(i=>{i.loading='lazy';i.tabIndex=0;i.onkeydown=e=>{if(e.key==='Enter')i.click()}})
 const term=$('#q').value.trim()
 if(term){
  const walker=document.createTreeWalker($('#content article'),NodeFilter.SHOW_TEXT)
  let node,found=[]
  while(node=walker.nextNode())if(node.nodeValue.toLowerCase().includes(term.toLowerCase()))found.push(node)
  for(const item of found){let str=item.nodeValue,idx=str.toLowerCase().indexOf(term.toLowerCase()),mark=document.createElement('mark');mark.textContent=str.slice(idx,idx+term.length);item.replaceWith(str.slice(0,idx),mark,str.slice(idx+term.length))}
 }
 if(comparison.active)comparison.attach(pages)
}
$('#q').oninput=()=>{nav();if(!$('#q').value&&!editing)render()}
$('#q').onkeydown=e=>{if(e.key==='Enter')$('nav button')?.click();if(e.key==='Escape'){$('#q').value='';nav();if(!editing)render()}}
$('#menu').onclick=()=>document.body.classList.add('open')
$('#shade').onclick=$('#closeNav').onclick=()=>document.body.classList.remove('open')
function view(src,exact=false){
 const {pics,pages}=parts(week)
 list=pages.some(p=>p.src===src)?pages:pics
 pos=list.findIndex(p=>p.src===src || (figures.has(src)&&figures.get(p.src)===figures.get(src)))
 if(pos<0){list=[{src,alt:'Original sketch'}];pos=0}
 showPhoto(exact?src:null);$('#viewer').showModal()
}
function showPhoto(exact){
 const p=list[pos],src=localApp&&exact?exact:artSrc(p.src)
 $('#photo img').src=src;$('#photo img').alt=p.alt;$('#caption').textContent=p.alt
 if(localApp)$('#viewer .artMode').hidden=!figures.has(src)
 $$('#viewer [data-mode]').forEach(b=>b.setAttribute('aria-pressed',figures.get(src)?.[b.dataset.mode]===src))
 $('#prev').disabled=pos===0;$('#next').disabled=pos===list.length-1
 $('#photo').className='';$('#photo').scrollTo(0,0);$('#zoom').textContent='Zoom'
}
$('#prev').onclick=()=>{if(pos){pos--;showPhoto()}}
$('#next').onclick=()=>{if(pos<list.length-1){pos++;showPhoto()}}
$('#photo img').onclick=$('#zoom').onclick=()=>$('#zoom').textContent=$('#photo').classList.toggle('big')?'Fit':'Zoom'
const ed=$('#editor')
function preview(){ $('#preview').innerHTML=md.render(ed.value,{week}) }
function finish(){
 if(editing && !failed)save()
 const position=comparison.position()
 if(editing && comparison.active && tab){
  tab=0
  location.hash='#week-'+week+'-0'
 }
 editing=false;$('#reader').hidden=false;$('#writer').hidden=true;render()
 comparison.restore(position)
}
if(localApp)$('#edit').onclick=()=>{
 if(editing){finish();scrollTo(0,0);return}
 const position=comparison.position()
 comparison.detach()
 editing=true;before=docs[week];ed.value=before
 $('#writer').hidden=false;$('#reader').hidden=true;$('#edit').innerHTML=icon('check')+'Done'
 $('#save').textContent=failed?'Unsaved':'Autosave to disk'
 preview();scrollTo(0,0);ed.focus();ed.setSelectionRange(0,0);ed.scrollTop=0;$('#preview').scrollTop=0
 if(position!==null){
  comparison.attach(parts(week).pages)
  comparison.restore(position,true)
 }
}
ed.oninput=()=>{
 docs[week]=ed.value
 updateTodoCount()
 schedule()
 if(comparison.active)comparison.refreshEditor()
 else preview()
}
function scrollPreview(){
 const p=$('#preview')
 p.scrollTop=ed.scrollTop/Math.max(1,ed.scrollHeight-ed.clientHeight)*(p.scrollHeight-p.clientHeight)
}
ed.onscroll=scrollPreview
$('#undo').onclick=()=>{if(confirm('Discard edits made since you opened this editor?')){docs[week]=before;save();finish()}}
$$('[data-md]').forEach(b=>b.onclick=()=>{
 let s=b.dataset.md,a=ed.selectionStart,z=ed.selectionEnd
 if(s.endsWith(' '))a=ed.value.lastIndexOf('\n',a-1)+1
 const mid=ed.value.slice(a,z)||'Text'
 ed.setRangeText(s+mid+(s.endsWith(' ')?'':s),a,z);ed.focus();ed.setSelectionRange(a+s.length,a+s.length+mid.length);ed.oninput()
})
if(localApp)$('#export').onclick=$('#backup').onclick=()=>{document.body.classList.remove('open');$('#files').showModal()}
function download(name,s){
 if(!localApp && location.protocol!=='file:')return
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([s],{type:'text/plain;charset=utf-8'}));a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),60000)
}
$('#md').onclick=()=>download('Week-'+week+'.md',docs[week])
$('#all').onclick=()=>download('Bench-Notes-'+new Date().toISOString().slice(0,10)+'.json',JSON.stringify({version:1,weeks:docs},null,2))
$('#import').onclick=()=>$('#load').click()
$('#load').onchange=async e=>{
 const f=e.target.files[0];if(!f)return
 try{let data=JSON.parse(await f.text());if(!valid(data.weeks)||data.version!==1)throw Error()
 if(confirm('Replace all 12 weeks on disk with this backup?')){Object.assign(docs,data.weeks);save();$('#files').close();finish()}}
 catch{alert('Choose a valid Bench Notes JSON backup.')}finally{e.target.value=''}
}
$('#reset').onclick=()=>{if(confirm('Replace this week on disk with the original notes?')){docs[week]=source[week];save();$('#files').close();finish()}}
document.addEventListener('click',e=>{
 const b=e.target.closest('button,a,img');if(!b)return
 const d=b.dataset
 if(d.close!==undefined)b.closest('dialog').close()
 if(d.week){route(+d.week);if($('#q').value)requestAnimationFrame(()=>$('#content mark')?.scrollIntoView({block:'center'}))}
 if(d.tab!==undefined)route(week,+d.tab)
 if(d.image)view(d.image)
 if(b.tagName==='IMG'&&!b.closest('dialog'))view(b.dataset.figure||b.getAttribute('src'))
 if(b.tagName==='A'){
  e.preventDefault();let src=b.getAttribute('href')
  if(assets.includes(src))view(src,true)
  else if(src==='Index.md'){document.body.classList.add('open');$('#q').focus()}
  else if(/^Week-/.test(src))route(+src.match(/\d+/)[0])
 }
})
window.onkeydown=e=>{
 if(docs.length!==13)return
 if($('#viewer').open){if(e.key==='ArrowLeft')$('#prev').click();if(e.key==='ArrowRight')$('#next').click();return}
 if($('#files')?.open||$('#todos').open)return
 if(localApp&&(e.ctrlKey||e.metaKey)&&e.key==='s'){e.preventDefault();save()}
 if(e.key==='/'&&!['TEXTAREA','INPUT'].includes(e.target.tagName)){e.preventDefault();document.body.classList.add('open');$('#q').focus()}
 if(e.key==='Escape')document.body.classList.remove('open')
}
async function loadWeeks(){
 const status=$('#startup')
 let old
 if(localApp||location.protocol==='file:'){
  try{old=JSON.parse(localStorage.getItem('bench.notes.v1'))}catch{}
 }
 if(valid(old)&&old.some((s,i)=>s!==source[i])){
  const button=document.createElement('button')
  button.textContent='Download previous browser edits (.json)'
  button.onclick=()=>download('Bench-Notes-browser.json',JSON.stringify({version:1,weeks:old}))
  status.append(button)
 }
 if(location.protocol==='file:'){
  status.querySelector('p').hidden=true
  $('#fileHelp').hidden=false
  return
 }
 try{
  const weeks=await Promise.all(labels.slice(1).map(async (_,i)=>{
   const name='Week-'+(i+1)+'.md'
   const res=await fetch(name,{cache:'no-store'})
   if(!res.ok || res.headers.get('content-type')?.includes('text/html'))throw Error(name)
   return res.text()
  }))
  docs.push(...weeks)
  disk.push(...weeks)
 }catch(err){
  status.querySelector('p').textContent=localApp
   ? 'Could not load notes. Check the Markdown files and reopen Open Bench Notes.command. '+err.message
   : 'Could not load the course notes. Please refresh the page to try again.'
  return
 }
 if(status.querySelector('button'))$('#files').append(status.querySelector('button'))
 status.remove()
 $('#workspace').inert=$('aside').inert=false
 window.onhashchange=()=>{const id='#week-'+week+'-'+tab;if(location.hash!==id)start()}
 start()
}
// Positions in the original scans. 3.4 means 40% down page 3.
// Line numbers refer to the immutable course text in notes.js, not the editable
// files. Figures are in source order. Omit trailing empty sheets.
const scanPositions={
 1:{lines:{5:1,15:1.56,21:2,30:2.58,40:3.13,48:3.5,58:4,62:4.26,70:4.7,76:5,79:5.36,91:6,100:6.43,111:7,119:7.35,133:8.11,144:9,152:10},
    figures:[2.83,3.72,6.34,7.48,7.84,10.24],end:10.55},
 2:{lines:{7:1,11:1.14,19:2,28:2.78,29:3.24,35:4,39:4.68,48:6,67:7.64,69:8.17,73:8.57,87:9.38,95:10.1,97:10.78,98:11.1,99:11.35},
    figures:[2.5,3.54,5.17,6.88,7.48,8.93,9.22,9.72],end:11.58},
 3:{lines:{5:1,10:1.57,15:2,19:2.54,28:3,37:4,41:4.34,49:5,52:5.31,58:5.84,61:6,68:6.56,71:7,74:8,82:8.77},
    figures:[2.9,3.72,5.78,6.38,8.3,8.92,9.15],end:9.38},
 4:{lines:{5:1,9:1.65,11:2,15:2.49,18:3,25:3.74,26:4.15,27:5,29:5.34,33:5.85,41:6.55,46:7.13,48:7.57,50:8,52:8.26,54:8.75,57:9.22,58:9.65,59:10,65:11,68:11.54,70:12.05,71:12.45,77:13,80:13.65,86:14,87:14.39,93:15},
    figures:[3.55,6.09,10.47,12.64,13.81,14.57,15.54],end:15.7},
 5:{lines:{5:1,7:1.2,8:2,9:2.56,19:3,21:4,24:5,25:5.4,26:6.15,40:7.39,44:8,49:8.42,50:9,51:9.81,52:11.3,66:12.62,68:13.41,72:13.8,73:14.12,74:15,84:16,92:17,94:18.5,104:19.52,106:19.65},
    figures:[1.72,2.43,4.67,6.86,7.19,10.62,11.56,12.35,14.39,15.38,16.51,18.76,19.37,19.85],end:21.18},
 6:{lines:{5:1,8:2.16,18:3,19:3.65,29:4.75,31:5,33:6.3,35:6.9,38:8,39:8.21,45:9,47:9.12,57:10.71,58:11.66,59:12.47,61:14,63:14.24,69:15.61,71:15.74,72:17,73:18},
    figures:[1.67,2.72,3.81,4.29,7.85,9.84,10.32,15.26,17.74,18.89],end:19.36},
 7:{lines:{5:1,7:1.2,9:2.2,11:3,13:3.13,14:4.23,15:4.69,25:5.65,27:6,29:8,31:8.14,37:9.04,47:10.56,49:10.85,54:11.21,55:11.71,56:12.55,57:13.48,58:14.65,64:16,66:16.15,72:18,78:19.56,80:21,82:21.11,83:21.76,84:22.8,85:23.78},
    figures:[4.83,5.51,8.57,9.32,10.22,12.8,17.68,19.25],end:24.48},
 8:{lines:{5:1,7:1.18,8:1.52,18:3.2,19:3.32,33:5.49,35:5.68,37:6.58,39:6.66,40:7.77,41:8.82,42:10,52:11.02,58:12,60:12.21,66:13.7,67:15.43,68:17,69:18.22,71:19.14,75:19.34,85:21.21,91:22.23,93:22.44,94:23.56,104:24.65,105:25.6,107:26.17,115:27.32,125:29,127:29.11,128:29.58,130:30.5,132:31,140:31.68,142:32.3,144:32.52},
    figures:[1.61,2.29,3.56,4.1,5.31,8.7,10.19,11.22,13.4,19.55,20.52,21.71,23.14,24.35,26.4,27.73,28.32],end:32.6},
 9:{lines:{5:1,7:1.15,8:1.21,9:1.26,10:1.32},
    figures:[1.43],end:1.7},
 10:{lines:{5:1,7:1.57,9:1.68,15:3,17:3.11,18:4,19:4.9,20:5.73,34:7.23,36:7.32,38:8,44:9.25,46:10.2,54:11,56:11.24,58:12.21,60:14,62:14.1,64:15.34,70:17.57,72:17.71,73:18.45,74:19.58,80:20,82:21.44,84:21.67},
    figures:[2.76,4.69,5.83,7.12,8.14,16.38,19.2,22.88,23.46],end:24},
 11:{lines:{5:1,7:1.14,9:1.51,10:2.34,20:2.91,21:4,22:4.91,28:5.7,30:6,32:6.13,42:8,46:8.34,48:8.51,50:8.59,74:11.27,75:12,76:12.62,77:13.5,78:14,84:15.57,86:15.65,92:17.17,98:18,100:18.32,102:18.5,104:19.43,105:20,106:21,112:21.59,114:21.8,124:23.73,126:24.7,128:24.91,142:27.23,144:28,150:29.82,152:29.87},
    figures:[1.75,2.25,3.61,6.7,7.14,8.84,10.15,10.84,11.14,14.27,15.87,17.61,20.32,22.33,23.39,25.54,26.32,27.09,29.15,29.94,30.47,31.14],end:31.46},
 12:{lines:{5:1,7:1.1,9:1.22,10:2.17,11:3.28,12:4,13:4.69,14:6,16:6.82,18:7,24:8,26:9.53,28:9.61,34:11,35:11.65,36:12.36,38:13.39,40:13.51,42:14.42,44:15.66,46:15.82,48:16.22,53:16.4,54:17.23,55:17.63,57:18,59:18.1,65:19.15,67:21,69:21.1,70:21.28,71:22,72:22.39,78:23,80:23.07},
    figures:[7.31,10.6,18.83,22.63],end:23.34}
}

// Bind to the original wording and image names so inserted lines, edits to
// nearby paragraphs and the two illustration modes do not shift other matches.
function scanKey(line){
 return line.trim().replace(/^([-+*] )\[[xX]\]/,'$1[ ]')
}
function indexScans(week){
 const positions=scanPositions[week], lines=source[week].split('\n')
 const text=new Map(), images=new Map()
 for(const [line,y] of Object.entries(positions.lines)){
  const value=scanKey(lines[line-1])
  if(!value.startsWith('!['))text.set(value,y)
 }
 const names=Array.from(source[week].matchAll(/!\[[^\]]*\]\(([^)]+)\)/g),m=>m[1])
 names.forEach((name,i)=>{
  const pair=figures.get(name)
  for(const src of pair?[pair.original,pair.refined]:[name])images.set(src,positions.figures[i])
 })
 return {text,images}
}

function markScans(state){
 const week=state.env.week
 if(!week)return
 const {text,images}=indexScans(week)
 const lines=state.src.split('\n')
 for(const token of state.tokens){
  if(token.type==='inline'){
   for(const child of token.children){
    if(child.type!=='image')continue
    const y=images.get(child.attrGet('src'))
    if(y)child.attrSet('data-scan',String(y))
   }
  }
  if(!token.map || token.nesting!==1 || token.hidden)continue
  if(!['heading_open','paragraph_open','list_item_open','tr_open','blockquote_open'].includes(token.type))continue
  const line=scanKey(lines[token.map[0]])
  const y=text.get(line)
  if(y)token.attrSet('data-scan',String(y))
 }
}

// Interpolate between neighbouring landmarks, in either direction.
function translatePosition(points,value,from){
 const to=1-from
 if(value<=0)return 0
 for(let i=1;i<points.length;i++){
  const a=points[i-1],b=points[i]
  if(value<=b[from])return a[to]+(value-a[from])/(b[from]-a[from])*(b[to]-a[to])
 }
 return points[points.length-1][to]
}

function makeComparison(){
 const button=$('#compare')
 let notes,scans,picker,observer,points=[],expected=[],pageHeight=0
 const restoreFigures=[]
 let mirror,frame
 const api={active:false,attach,detach,toggle,position,restore,refreshEditor}
 const focus=el=>el.clientHeight*.38
 const top=(el,container)=>el.getBoundingClientRect().top-container.getBoundingClientRect().top+container.scrollTop

 function position(){
  return scans && pageHeight ? scans.scrollTop/pageHeight : null
 }
 function restore(value,placeCaret=false){
  if(!scans || value===null)return
  scrollToPane(1,value*pageHeight)
  sync(1)
  if(placeCaret && mirror){
   const y=ed.scrollTop+focus(ed)
   const row=Array.from(mirror.children).find(el=>el.offsetTop+el.offsetHeight>y)
   const offset=value===0?0:Number(row?.dataset.offset??ed.value.length)
   ed.setSelectionRange(offset,offset)
   sync(1)
  }
 }
 // A textarea doesn't expose line positions. Measure the same wrapped text
 // at its inner width, using the same page references as the rendered reader.
 function editorRows(){
  const {text,images}=indexScans(week)
  mirror.style.width=ed.clientWidth+'px'
  const rows=document.createDocumentFragment()
  let offset=0
  for(const line of ed.value.split('\n')){
   const row=document.createElement('div')
   row.textContent=line||'\u200b'
   row.dataset.offset=offset
   offset+=line.length+1
   const src=line.match(/!\[[^\]]*\]\(([^)]+)\)/)?.[1]
   const y=images.get(src)||text.get(scanKey(line))
   if(y)row.dataset.scan=y
   rows.append(row)
  }
  mirror.replaceChildren(rows)
  return mirror.querySelectorAll('[data-scan]')
 }
 function refreshEditor(){
  if(!mirror)return
  cancelAnimationFrame(frame)
  frame=requestAnimationFrame(()=>measure(true))
 }
 function measure(typing=false){
  if(!scans)return
  const previous=position()
  pageHeight=scans.querySelector('button').getBoundingClientRect().height
  if(!pageHeight)return
  const bounds=[notes.scrollHeight-notes.clientHeight,scans.scrollHeight-scans.clientHeight]
  points=[[0,0]]
  for(const el of mirror?editorRows():notes.querySelectorAll('[data-scan]')){
   const left=(mirror?el.offsetTop:top(el,notes)+(el.tagName==='IMG'?el.offsetHeight/2:0))-focus(notes)
   const right=(Number(el.dataset.scan)-1)*pageHeight-focus(scans)
   const last=points[points.length-1]
   if(left>last[0] && right>last[1] && left<bounds[0] && right<bounds[1])points.push([left,right])
  }
  points.push(bounds)
  if(previous===null)sync(0)
  else if(!typing)restore(previous)
  else if(notes.scrollTop!==expected[0])sync(0)
 }
 function scrollToPane(i,y){
  const el=i?scans:notes
  el.scrollTop=y
  expected[i]=el.scrollTop
 }
 function sync(i){
  const y=(i?scans:notes).scrollTop
  scrollToPane(1-i,translatePosition(points,y,i))
  picker.selectedIndex=Math.min(picker.length-1,Math.floor((scans.scrollTop+Math.min(focus(scans),pageHeight*.5))/pageHeight))
 }
 function onScroll(i){
  const el=i?scans:notes
  if(!el || !points.length || el.scrollTop===expected[i])return
  expected[i]=el.scrollTop
  sync(i)
 }
 function attach(pages){
  if(!pages.length)return
  notes=editing?ed:$('#content article')
  // The transcription sometimes groups all drawings after a list. In the
  // comparison only, put these drawings beside their corresponding step.
  for(const image of notes.querySelectorAll('img[data-scan]')){
   const figure=image.parentElement,caption=figure.nextElementSibling
   if(figure.parentElement!==notes || figure.tagName!=='P' || !caption?.querySelector('a'))continue
   const list=figure.previousElementSibling
   if(!list?.matches('ol,ul'))continue
   const later=Array.from(list.children).find(item=>Number(item.dataset.scan)>Number(image.dataset.scan))
   if(!later)continue
   const place=document.createComment('figure')
   figure.before(place)
   if(later.previousElementSibling)later.previousElementSibling.append(figure,caption)
   else list.before(figure,caption)
   restoreFigures.push(()=>place.replaceWith(figure,caption))
  }
  const reading=notes.parentElement
  document.body.classList.add('comparing')
  button.setAttribute('aria-pressed','true')
  const count=Math.min(pages.length,Math.ceil(scanPositions[week].end)-1)
  const sheets=pages.slice(0,count)
  reading.insertAdjacentHTML('beforeend',
   '<div class="compareLabel">'+(editing?'Edit Markdown':'Converted notes')+'</div>'+
   '<div class="compareLabel originalLabel">Handwritten <select aria-label="Handwritten page">'+
   sheets.map((_,i)=>'<option>Page '+(i+1)+' of '+count+'</option>').join('')+
   '</select><button id="closeCompare" aria-label="Close comparison">×</button></div>'+
   '<section id="scans" tabindex="0" aria-label="Original handwritten notes">'+
   sheets.map(p=>'<button data-image="'+p.src+'" aria-label="Enlarge '+p.alt+'"><img width="1200" height="1600" loading="lazy" src="'+p.src+'" alt="'+p.alt+'"></button>').join('')+
   '</section>')
  scans=$('#scans')
  picker=$('.originalLabel select')
  if(editing){
   mirror=document.createElement('div')
   mirror.id='editorMeasure'
   mirror.setAttribute('aria-hidden','true')
   reading.append(mirror)
  }else{
   notes.tabIndex=0
   notes.setAttribute('aria-label','Converted notes')
  }
  $('#closeCompare').onclick=()=>{toggle(pages);button.focus({preventScroll:true})}
  picker.onchange=()=>{
   scrollToPane(1,picker.selectedIndex*pageHeight)
   sync(1)
  }
  notes.onscroll=()=>onScroll(0)
  scans.onscroll=()=>onScroll(1)
  observer=new ResizeObserver(()=>measure())
  observer.observe(notes)
  observer.observe(scans)
  observer.observe(scans.firstElementChild)
  measure()
 }
 function detach(){
  if(!scans)return
  observer.disconnect()
  restoreFigures.splice(0).forEach(restore=>restore())
  notes.onscroll=scans.onscroll=null
  if(mirror){
   cancelAnimationFrame(frame)
   mirror.remove()
   mirror=null
   ed.onscroll=scrollPreview
  }else{
   notes.removeAttribute('tabindex')
   notes.removeAttribute('aria-label')
  }
  $$('.compareLabel').forEach(el=>el.remove())
  scans.remove()
  document.body.classList.remove('comparing')
  button.setAttribute('aria-pressed','false')
  notes=scans=picker=null
  expected=[]
  points=[]
  pageHeight=0
 }
 function toggle(pages){
  if(editing){
   api.active=!scans
   const progress=ed.scrollTop/Math.max(1,ed.scrollHeight-ed.clientHeight)
   if(scans){
    detach()
    preview()
    ed.scrollTop=progress*(ed.scrollHeight-ed.clientHeight)
    scrollPreview()
   }else{
    attach(pages)
    scrollToPane(0,progress*(ed.scrollHeight-ed.clientHeight))
    sync(0)
   }
   return
  }
  const article=$('#content article')
  const header=$('header').getBoundingClientRect().bottom
  const line=notes?notes.getBoundingClientRect().top+focus(notes):header+(innerHeight-header)*.38
  const target=Array.from(article.querySelectorAll('h2,h3,p,li,tr')).find(el=>el.getBoundingClientRect().bottom>line)
  const offset=target?Math.max(0,line-target.getBoundingClientRect().top)/target.offsetHeight:0
  const atStart=notes?notes.scrollTop===0:scrollY===0
  api.active=!scans
  if(scans){
   detach()
   if(atStart)scrollTo(0,0)
   else if(target)scrollBy(0,target.getBoundingClientRect().top+offset*target.offsetHeight-header-(innerHeight-header)*.38)
  }else{
   attach(pages)
   if(!atStart && target){
    scrollToPane(0,top(target,notes)+offset*target.offsetHeight-focus(notes))
    sync(0)
   }
  }
 }
 return api
}

// Use Markdown's list structure so examples in code blocks stay plain text.
// Keep source line numbers intact when hiding the title and page index.
const todoCache=new Map()
const todoMarker=/^(\s*(?:[-+*]|\d+[.)])\s+\[)([ xX])\](?=\s|$)/
function todoBox(task){
 if(!localApp)return '<span class="todoStatus" data-task="'+task.id+'" role="img" aria-label="'+(task.done?'Completed':'Open')+'">'+(task.done?'✓':'○')+'</span>'
 return '<input type="checkbox" class="todoBox" data-task="'+task.id+'" aria-label="'+esc(task.title)+'"'+(task.done?' checked':'')+'>'
}
md.core.ruler.before('inline','todos',state=>{
 const n=state.env.week
 if(!n)return
 const lines=state.src.split('\n'),tasks=[]
 const tokens=state.tokens
 for(let i=0;i<tokens.length;i++){
  const item=tokens[i],body=tokens[i+2]
  if(item.type!=='list_item_open'||body?.type!=='inline'||tokens[i+1].type!=='paragraph_open')continue
  const line=item.map[0],match=lines[line].match(todoMarker)
  if(!match)continue
  body.content=body.content.replace(/^\[[ xX]\]\s*/,'')
  const task={id:n+'-'+line,done:match[2]!==' ',title:body.content||'Untitled todo'}
  tasks.push(task)
  item.attrJoin('class','todoItem')
  const box=new state.Token('todo_box','input',0)
  box.meta=task
  tokens.splice(i+2,0,box)
 }
 state.env.tasks=tasks
})
md.renderer.rules.todo_box=(tokens,i)=>todoBox(tokens[i].meta)+' '
function weekTodos(n){
 const content=docs[n]
 if(todoCache.get(n)?.content!==content){
  const env={week:n}
  if(/\[[ xX]\]/.test(content))md.parse(content,env)
  todoCache.set(n,{content,tasks:env.tasks||[]})
 }
 return todoCache.get(n).tasks
}
function updateTodoCount(){
 let open=0,done=0
 for(let n=1;n<=12;n++){
  for(const task of weekTodos(n))task.done?done++:open++
 }
 $('#todoCount').textContent=open
 $('#todoSummary').textContent=open+' open · '+done+' completed'
}
function showTodos(){
 const hide=$('#openOnly').checked
 let html=''
 for(let n=1;n<=12;n++){
  const tasks=weekTodos(n).filter(t=>!hide||!t.done)
  if(!tasks.length)continue
  html+='<section><h3>Week '+n+' · '+esc(labels[n])+'</h3>'
  for(const task of tasks){
   html+='<div class="todoRow">'+todoBox(task)+'<button data-jump="'+task.id+'" title="Open in notes">'+esc(task.title)+'<span aria-hidden="true">↗</span></button></div>'
  }
  html+='</section>'
 }
 $('#todoList').innerHTML=html||'<p>'+(hide?'No open todos.':'No todos yet.')+'</p>'
}
$('#allTodos').onclick=()=>{
 document.body.classList.remove('open')
 showTodos()
 $('#todos').showModal()
}
$('#openOnly').onchange=showTodos
$('#todoList').onclick=e=>{
 const id=e.target.closest('button')?.dataset.jump
 if(!id)return
 $('#todos').close()
 route(Number(id.split('-')[0]))
 const box=$('#content [data-task="'+id+'"]')
 box?.focus({preventScroll:true})
 box?.scrollIntoView({block:'center'})
}
if(localApp)document.addEventListener('change',e=>{
 const box=e.target,id=box.dataset.task
 if(!id)return
 const [n,line]=id.split('-').map(Number)
 const lines=docs[n].split('\n'),match=lines[line]?.match(todoMarker)
 if(!match)return
 const mark=box.checked?'x':' '
 const col=match[1].length
 if(editing&&week===n){
  const start=lines.slice(0,line).join('\n').length+(line?1:0)+col
  ed.setRangeText(mark,start,start+1,'preserve')
  docs[n]=ed.value
 }else{
  lines[line]=lines[line].slice(0,col)+mark+lines[line].slice(col+1)
  docs[n]=lines.join('\n')
 }
 $$('[data-task="'+id+'"]').forEach(el=>el.checked=box.checked)
 updateTodoCount()
 if($('#todos').open&&$('#openOnly').checked)showTodos()
 save()
})
$('#addTodo').onclick=()=>{
 const a=ed.selectionStart,b=ed.selectionEnd
 const start=ed.value.slice(0,a).lastIndexOf('\n')+1
 const end=b>a&&ed.value[b-1]==='\n'?b-1:ed.value.indexOf('\n',b)
 const stop=end<0?ed.value.length:end
 const selected=ed.value.slice(start,stop)
 const value=selected.split('\n').map(line=>{
  if(todoMarker.test(line)||(!line.trim()&&selected.includes('\n')))return line
  return line.replace(/^(\s*)(?:[-+*]\s+|\d+[.)]\s+)?/,'$1- [ ] ')
 }).join('\n')
 ed.setRangeText(value,start,stop,'end')
 ed.focus()
 ed.oninput()
}

md.core.ruler.after("inline","scan_positions",markScans)
const comparison=makeComparison()
if(!localApp)$$('[data-local],#writer,#files,.artMode,#artNote').forEach(el=>el.remove())
loadWeeks()
