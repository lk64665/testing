const $=id=>document.getElementById(id),calc=loadCore($('core').textContent)
const key='rollcall-v1',uid=()=>crypto.randomUUID()
const timeNow=()=>new Date(Date.now()+19800000).toISOString().slice(0,16)
const today=()=>timeNow().slice(0,10),date=d=>new Date(d+'T00:00:00Z')
function shift(d,days){return new Date(+date(d)+days*86400000).toISOString().slice(0,10)}
let db={goal:75,rows:[]},selected=today(),editing=null,previous=null,mode='',events=[],last=''
try{db=JSON.parse(localStorage.getItem(key))||db}catch{$('statusLine').textContent='Storage unavailable'}
db.rows.forEach(r=>r.id ||= uid())
db.rules ||= [];db.marks ||= {};db.extra ||= []
function write(){
 try{localStorage.setItem(key,JSON.stringify(db));$('statusLine').textContent='Saved in this browser · India time'}
 catch{$('statusLine').textContent='Could not save. Keep this tab open.'}
}
function change(fn){previous=JSON.stringify(db);fn();write();render()}
$('undo').onclick=()=>{if(previous){db=JSON.parse(previous);previous=null;write();render()}}
function lectures(data,now){
 const all=new Map()
 function put(e){
 const status=data.marks[e.id]||'U'
 all.set(e.id,{...e,status:status==='C'?'C':e.day+'T'+e.end>now?'F':status})
 }
 for(const r of data.rules){
 const delta=(r.d-date(r.from).getUTCDay()+7)%7
 for(let day=shift(r.from,delta);day<=r.to;day=shift(day,7)){
 const id=[day,r.start,r.subject].join('/')
 put({...r,id,day})
 }
 }
 data.extra.forEach(put)
 return [...all.values()].sort((a,b)=>(a.day+a.start).localeCompare(b.day+b.start))
}
function totals(r,events){
 let {p,n}=r,u=0
 for(const e of events)if(e.subject===r.id&&'PAU'.includes(e.status)){n++;if(e.status==='P')p++;if(e.status==='U')u++}
 return {p,n,u}
}
function el(tag,text,cls){const x=document.createElement(tag);if(text!=null)x.textContent=text;if(cls)x.className=cls;return x}
function btn(label,fn){let b=el('button',label);b.onclick=fn;return b}
function render(){
 last=timeNow();events=lectures(db,last)
 $('target').value=db.goal;$('undo').disabled=!previous
 const list=$('list');list.replaceChildren()
 const course=$('course'),old=course.value;course.replaceChildren()
 let below=0,met=0,pending=0
 for(const r of db.rows){
 course.add(new Option(r.name,r.id))
 const {p,n,u}=totals(r,events),need=calc.recover(p,n,db.goal),free=calc.spare(p,n,db.goal)
 pending+=u;if(need)below++;else if(n)met++
 const card=el('article'),info=el('div'),progress=el('progress')
 progress.max=100;progress.value=n?p*100/n:0
 info.append(el('b',r.name),progress,el('small',p+' / '+n+' held'+(n?' · '+(100*p/n).toFixed(2)+'%':'')+(u?' · '+u+' unmarked':'')))
 card.append(info,el('div',!n?'No classes yet':need?'Attend next '+need:free?'Can miss '+free:'Attend next to stay on track',need?'warn':''),
 btn('Edit',()=>{editing=r.id;$('subject').value=r.name;$('present').value=r.p;$('held').value=r.n;$('submitBtn').textContent='Save prior totals';$('subject').focus()}),
 btn('Remove',()=>{if(confirm('Remove '+r.name+' and its dated records?'))change(()=>{
 db.rows=db.rows.filter(x=>x!==r);db.rules=db.rules.filter(x=>x.subject!==r.id);db.extra=db.extra.filter(x=>x.subject!==r.id)
 for(let e of events)if(e.subject===r.id)delete db.marks[e.id]
 if(editing===r.id)resetForm()
 })}))
 list.append(card)
 }
 if(old)course.value=old;if(course.selectedIndex<0)course.selectedIndex=0
 $('summary').innerHTML=['Subjects','On target','Below target','Unmarked'].map((s,i)=>'<div><small>'+s+'</small><strong>'+[db.rows.length,met,below,pending][i]+'</strong></div>').join('')
 calendar()
}
function calendar(){
 const first=selected.slice(0,8)+'01',grid=$('grid')
 const fmt=opts=>date(selected).toLocaleDateString('en-IN',{...opts,timeZone:'UTC'})
 $('month').textContent=fmt({month:'long',year:'numeric'})
 $('chosenDay').textContent=fmt({day:'numeric',weekday:'long',month:'long'})
 grid.replaceChildren(...weekdays.map(w=>el('small',w)))
 for(let i=0;i<date(first).getUTCDay();i++)grid.append(el('span'))
 for(let day=first;day.slice(0,7)===first.slice(0,7);day=shift(day,1)){
 const d=day,b=btn(+d.slice(-2),()=>{selected=d;calendar()})
 b.className=(d===today()?'today ':'')+(d===selected?'chosen':'')
 b.append(el('br'))
 const states=new Set(events.filter(e=>e.day===d).map(e=>e.status))
 for(let s of states)b.append(el('i',null,'dot '+s))
 grid.append(b)
 }
 const agenda=$('agenda');agenda.replaceChildren()
 const items=events.filter(e=>e.day===selected)
 if(!items.length)agenda.append(el('p','No classes scheduled.'))
 for(const e of items){
 const line=el('div',null,'row'),s=el('select'),name=db.rows.find(r=>r.id===e.subject).name
 line.append(el('b',name),el('small',e.start?e.start+' – '+e.end:'Extra class'))
 const future=e.day+'T'+e.end>timeNow()
 for(const [id,label] of Object.entries(future?{F:'Upcoming',C:'Cancelled'}:{U:'Unmarked',P:'Present',A:'Absent',C:'Cancelled'}))s.add(new Option(label,id))
 s.value=e.status;s.setAttribute('aria-label',name+' '+e.start)
 s.onchange=()=>change(()=>{if(s.value==='F')delete db.marks[e.id];else db.marks[e.id]=s.value})
 line.append(s)
 if(!e.start)line.append(btn('Remove',()=>change(()=>{db.extra=db.extra.filter(x=>x.id!==e.id);delete db.marks[e.id]})))
 agenda.append(line)
 }
 $('extra').disabled=!db.rows.length||selected>today()
}
$('extra').onclick=()=>change(()=>db.extra.push({id:uid(),day:selected,subject:$('course').value,start:'',end:'00:00'}))
$('back').onclick=()=>{selected=shift(selected.slice(0,8)+'01',-1);calendar()}
$('next').onclick=()=>{selected=shift(selected.slice(0,8)+'01',32).slice(0,8)+'01';calendar()}
$('nowBtn').onclick=()=>{selected=today();calendar()}
$('target').onchange=e=>{if(e.target.checkValidity())change(()=>db.goal=+e.target.value);else e.target.value=db.goal}
function resetForm(){editing=null;$('entry').reset();$('submitBtn').textContent='Add subject';$('note').textContent=''}
$('entry').onsubmit=e=>{
 e.preventDefault()
 const name=$('subject').value.trim(),p=+$('present').value,n=+$('held').value
 if(!name||p>n||db.rows.some(r=>r.id!==editing&&r.name.toLowerCase()===name.toLowerCase()))return $('note').textContent='Use a unique name and keep attended at or below held.'
 change(()=>{let row=db.rows.find(x=>x.id===editing);if(row)Object.assign(row,{p,n,name});else db.rows.push({id:uid(),p,n,name});resetForm()})
}
const semesterSix=[
 ['BCSES1-601 Software Engineering','SE'],
 ['BCSES1-602 Computer Networks','CN'],
 ['BCSES1-603 Computer Network Laboratory','Computer Networks Lab','Computer Network Lab','CN Lab','CNL'],
 ['BCSES1-604 Project-I','Project 1','Project'],
 ['BCSED1-611 Mobile Application Development','Mobile App Dev','Mobile App Development','MAD'],
 ['BCSED1-622 Cloud Computing','CC'],
 ['Renewable Energy Sources','Renewable Energy Source','RES']
]
function matchCourse(rows,name){
 const clean=s=>s.toLowerCase().replace(/[^a-z0-9]/g,'')
 function keyOf(s){
 const code=s.match(codeRE)?.[0]
 const idx=semesterSix.findIndex(([full,...aliases])=>[full,full.replace(codeRE,''),...aliases].some(a=>clean(a)===clean(s))||(code&&clean(full.match(codeRE)?.[0]||'')===clean(code)))
 return idx<0?clean(code||s):'course:'+idx
 }
 return rows.find(r=>clean(r.name)===clean(name))||rows.find(r=>keyOf(r.name)===keyOf(name))
}
function preset(){
 openReview('sy')
 $('kind').textContent='Semester 6 · Review seven subjects'
 $('draft').value=semesterSix.map(row=>row[0]).join('\n')
 $('hint').textContent='Save to add missing subjects. Matching subjects keep their totals and calendar records. Edit any course before saving.'
 $('review').scrollIntoView({block:'nearest'})
}
$('sem6').onclick=preset
function openReview(type,text=''){
 mode=type;const weekly=type==='tt'
 $('review').hidden=false;$('dates').hidden=!weekly
 $('kind').textContent=weekly?'Review weekly classes':'Review subjects'
 $('hint').textContent=weekly?'One per line, e.g. Mon, 09:00, 10:00, Physics. Use 24-hour India time. Check every slot and match subject names or course codes. Saving replaces the schedule from the start date onward. Earlier classes stay. Avoid dates already in your prior totals.':'Keep one subject per line. Remove headings and duplicates before saving.'
 $('startDate').value=today();$('endDate').value=shift(today(),112)
 $('raw').value=text;$('message').textContent=''
 if(text)parseText()
 else $('draft').value=weekly?[...new Set(db.rules.filter(r=>r.to>=today()).map(r=>[weekdays[r.d],r.start,r.end,db.rows.find(x=>x.id===r.subject).name].join(', ')))].join('\n'):''
}
function parseText(){
 let lines=(mode==='tt'?schedule:subjects)($('raw').value)
 $('draft').value=lines.join('\n')
 $('message').textContent=lines.length?lines.length+' suggestions. Check before saving.':'No clear matches. Edit the original text or enter the rows above.'
}
$('parseAgain').onclick=parseText
$('manual').onclick=()=>openReview('tt')
$('paste').onclick=()=>openReview('sy')
$('closeReview').onclick=()=>{$('review').hidden=true;$('message').textContent=''}
for(const id of ['sy','tt'])$(id).onchange=async e=>{
 const file=e.target.files[0];if(!file)return
 const msg=s=>$('message').textContent=s
 const controls=['sy','tt','manual','paste']
 controls.forEach(k=>$(k).disabled=true);msg('Reading file…');$('review').hidden=true
 try{openReview(id,await scan(file,msg))}
 catch{openReview(id);msg('Unable to read this file. Try a clear PNG, plain text or paste under Original text.')}
 finally{controls.forEach(k=>$(k).disabled=false);e.target.value=''}
}
function prepare(data,mode,lines,from,to){
 const rows=[...data.rows],rules=[]
 function course(name){
 let row=matchCourse(rows,name)
 if(!row){row={id:uid(),name,p:0,n:0};rows.push(row)}
 return row.id
 }
 if(mode==='sy'){
 if(!lines.length)throw Error('Enter a subject first.')
 lines.forEach(course);return {rows,rules:data.rules}
 }
 if(!from||!to||from>to||from<'2000-01-01'||to>'2100-12-31'||to>shift(from,365))throw Error('Choose a valid term up to 366 days.')
 for(const line of lines){
 const [day,start,end,...parts]=line.split(/\s*,\s*/),name=parts.join(', '),d=dayOf(day)
 if(d<0||!name||![start,end].every(t=>/^([01]\d|2[0-3]):[0-5]\d$/.test(t))||start>=end)throw Error('Check this row — '+line)
 const subject=course(name)
 if(rules.some(r=>r.d===d&&r.start===start&&r.end===end&&r.subject===subject))continue
 if(rules.some(r=>r.d===d&&r.start<end&&r.end>start))throw Error('Overlapping class — '+line)
 rules.push({d,start,end,subject,from,to})
 }
 const prior=data.rules.filter(r=>r.from<from).map(r=>({...r,to:r.to<from?r.to:shift(from,-1)}))
 return {rows,rules:prior.concat(rules)}
}
$('apply').onclick=()=>{
 try{
 const lines=$('draft').value.split('\n').map(s=>s.trim()).filter(Boolean)
 const from=$('startDate').value,to=$('endDate').value
 const update=prepare(db,mode,lines,from,to)
 if(mode==='tt'){
 if(!lines.length&&!db.rules.length)throw Error('Add a weekly class first.')
 if(!confirm((lines.length?'Save '+lines.length+' weekly rows':'Stop scheduled classes')+' from '+from+'? This replaces scheduled classes from that date, including any dated attendance for removed slots.'))return
 }
 const count=update.rows.length-db.rows.length
 change(()=>{Object.assign(db,update);if(mode==='tt')selected=from})
 $('review').hidden=true;$('message').textContent=count+' subjects added.'+(mode==='tt'?' Calendar updated.':'')
 }catch(e){$('message').textContent=e.message}
}
function refresh(){if(last!==timeNow())render()}
setInterval(refresh,15000);window.addEventListener('focus',refresh);document.addEventListener('visibilitychange',refresh)
write();render()

if(location.hash==='#sem6')preset()
