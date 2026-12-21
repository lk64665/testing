// Run with node test.cjs alongside index.html and attendance.rt
const fs=require('node:fs'),assert=require('node:assert/strict'),vm=require('node:vm')
const html=fs.readFileSync('index.html','utf8')
const source=html.split('id=core>\n')[1].split('</script>')[0]
assert.equal(source,fs.readFileSync('attendance.rt','utf8'))
const script=html.split('<script>')[1].split('</script>')[0]
const db=new Map()
function boot(){
 const rows=[]
 const ctx={document:{createElement:()=>({querySelector:()=>({}),lastChild:{},buttons:[],append(b){this.buttons.push(b)}})},
 localStorage:{setItem:(k,v)=>db.set(k,v),getItem:k=>db.get(k)}}
 for(const [,id] of html.matchAll(/ id=(\w+)/g))ctx[id]={}
 ctx.core.textContent=source
 ctx.entry.reset=()=>{}
 ctx.list.replaceChildren=()=>rows.length=0
 ctx.list.append=r=>rows.push(r)
 vm.createContext(ctx)
 vm.runInContext(script,ctx)
 return {ctx,rows,calc:vm.runInContext('calc',ctx)}
}
const {calc,ctx}=boot()
for(let t=1;t<100;t++)for(let n=0;n<=30;n++)for(let p=0;p<=n;p++){
 const a=calc.recover(p,n,t),m=calc.spare(p,n,t)
 assert((p+a)*100>=(n+a)*t)
 if(a)assert((p+a-1)*100<(n+a-1)*t)
 if(m)assert(p*100>=(n+m)*t)
 assert(p*100<(n+m+1)*t)
}
assert.throws(()=>calc.recover(2,1,75))
assert.equal(calc.recover(0,1000000,99),99000000)
ctx.subject.value='Math'
ctx.present.value=14
ctx.held.value=20
ctx.entry.onsubmit({preventDefault(){}})
const app=boot()
const label=()=>app.rows[0].lastChild.textContent
assert.equal(label(),'Attend next 4')
app.rows[0].buttons[0].onclick()
assert.equal(label(),'Attend next 3')
app.ctx.undo.onclick()
assert.equal(label(),'Attend next 4')
console.log('Passed 49104 combinations, bounds and simulated add/reload/present/undo')
