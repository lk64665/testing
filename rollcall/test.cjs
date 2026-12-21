const fs=require('fs'),assert=require('assert/strict'),vm=require('vm')
const html=fs.readFileSync('index.html','utf8')
const core=html.split('id=core>\n')[1].split('</script>')[0]
const scan=fs.readFileSync('scan.js','utf8'),app=fs.readFileSync('app.js','utf8')
const func=html.split('<script>')[1].split('</script>')[0]
const api=vm.runInNewContext(scan+'\n'+func+'\n'+app.slice(app.indexOf('const key'),app.indexOf('let db='))+app.slice(app.indexOf('function lectures'),app.indexOf('function el('))+app.slice(app.indexOf('const semesterSix'),app.indexOf('function preset'))+app.slice(app.indexOf('function prepare'),app.indexOf("$('apply')"))+';({layout,subjects,schedule,lectures,totals,prepare,calc:loadCore(core)})',{core,crypto:require('crypto')})
const {layout,subjects,schedule,lectures,totals,prepare,calc}=api
assert.equal(core,fs.readFileSync('attendance.rt','utf8'))
const rows=subjects('Semester 1\nBEE101 Electrical Engineering\nPHY102 Physics')
console.log(rows)
const data={rows:[],rules:[],marks:{},extra:[]}
Object.assign(data,prepare(data,'sy',rows))
const slots=schedule('Day | 09:00-10:00 | 10:00-11:00 | 11:00-12:00\nMonday|BEE101||PHY102\nThursday|PHY102|Break|BEE101')
console.log(slots)
assert.equal(slots.length,4)
for(let i=0;i<2;i++)Object.assign(data,prepare(data,'tt',slots,'2026-12-21','2026-12-27'))
assert.equal(data.rows.length,2)
assert.equal(data.rules.length,4)
const log=t=>lectures(data,'2026-12-21T'+t)
const stat=t=>totals(data.rows[0],log(t))
assert.equal(stat('09:59').n,0);assert.equal(stat('10:00').n,1)
const id=log('10:00')[0].id
for(const [s,p,n] of [['P',1,1],['A',0,1],['C',0,0],['U',0,1]]){
 data.marks[id]=s;assert.equal(stat('12:00').p,p);assert.equal(stat('12:00').n,n)
}
assert.equal(schedule('Monday 9:00 AM - 10:00 AM Physics')[0],'Mon, 09:00, 10:00, Physics')
assert.equal(schedule('Wed,13:30,14:30,Physics')[0],'Wed, 13:30, 14:30, Physics')
assert.throws(()=>prepare(data,'tt',['Wed, 10:30, 10:00, A'],'2026-12-21','2026-12-27'))
const grid=layout([['Day',0,0],['09:00-10:00',100,0],['10:00-11:00',200,0],['Mon',0,30],['Physics',200,30]].map(([s,x,y])=>({s,x,y,end:x+50,h:10})))
assert.equal(schedule(grid)[0],'Mon, 10:00, 11:00, Physics')
for(let t=1;t<100;t++)for(let n=0;n<=30;n++)for(let p=0;p<=n;p++){
 const a=calc.recover(p,n,t),m=calc.spare(p,n,t)
 assert((p+a)*100>=(n+a)*t)
 if(a)assert((p+a-1)*100<(n+a-1)*t)
 if(m)assert(p*100>=(n+m)*t)
 assert(p*100<(n+m+1)*t)
}
assert.throws(()=>calc.recover(2,1,75))
assert.equal(calc.recover(0,1000000,99),99000000)
const nodes={}
class Element{
 constructor(){this.value='';this.children=[]}
 append(...c){this.children.push(...c)}
 add(x){this.append(x)}
 replaceChildren(...c){this.children=c}
 setAttribute(){}
}
for(const [,id] of html.matchAll(/ id=(\w+)/g))nodes[id]=new Element
nodes.core.textContent=core
let saved=JSON.stringify({goal:75,rows:[{name:'Old',p:14,n:20}]})
const ctx={location:{hash:''},document:{getElementById:id=>nodes[id],createElement:()=>new Element,addEventListener(){}},window:{addEventListener(){}},setInterval(){},Option:Element,crypto:require('crypto'),localStorage:{getItem:()=>saved,setItem:(k,v)=>saved=v},confirm:()=>true}
vm.runInNewContext(scan+'\n'+func+'\n'+app,ctx)
assert.equal(JSON.parse(saved).rows[0].p,14)
nodes.manual.onclick()
nodes.draft.value='Mon, 08:00, 09:00, Old'
nodes.apply.onclick()
assert.equal(JSON.parse(saved).rules.length,1)
nodes.next.onclick();nodes.back.onclick()
console.log('OK')
nodes.review.scrollIntoView=()=>{}
nodes.sem6.onclick()
assert.equal(nodes.draft.value.split('\n').length,7)
nodes.apply.onclick()
nodes.sem6.onclick();nodes.apply.onclick()
assert.equal(JSON.parse(saved).rows.length,8)
assert.equal(JSON.parse(saved).rows[0].p,14)
const imported=prepare(JSON.parse(saved),'sy',['Mobile app dev','Cloud Computing','Renewable Energy Source','BCSED1-611','CN Lab','CN'])
assert.equal(imported.rows.length,8)
console.log('Preset and alias checks passed')
