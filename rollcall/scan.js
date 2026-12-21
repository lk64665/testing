const weekdays=['Sun','Mon','Tue','Wed','Thu','Fri','Sat']
const dayRE=/\b(sun|mon|tue|wed|thu|fri|sat)(?:day|sday|nesday|urday|rsday|esday|rs|es)?\b/i
function dayOf(s){let m=s.match(dayRE);return m?weekdays.findIndex(d=>d.toLowerCase()==m[1].toLowerCase()):-1}
const codeRE=/\b[A-Z]{2,9}\d?[- ]?\d{3,6}[A-Z]?\b/i
const times=/\b(\d{1,2}(?:[:.]\d\d)?\s*(?:am|pm)?)\s*(?:[-–—]|to)\s*(\d{1,2}(?:[:.]\d\d)?\s*(?:am|pm)?)\b/gi
function clock(s){
 let [h,m=0]=s.toLowerCase().replace(/\s|am|pm/g,'').split(/[:.]/).map(Number)
 if(/pm/i.test(s)&&h<12)h+=12
 if(/am/i.test(s)&&h===12)h=0
 if(!/am|pm/i.test(s)&&h>0&&h<7&&!s.startsWith('0'))h+=12
 return h>23||m>59?'':String(h).padStart(2,'0')+':'+String(m).padStart(2,'0')
}
function subjects(text){
 const found=new Map()
 let last=''
 for(let line of text.split('\n')){
 line=line.trim().replace(/^\d+[.)\s]+/,'')
 const code=line.match(codeRE)?.[0],title=line.match(/^(?:name of (?:the )?(?:course|subject)|(?:course|subject)(?: name| title)?)\s*[:–-]\s*(.+)/i)
 if(code)last=code
 if(!code&&!title&&(/\d|[.;:]|university|semester|syllabus|credit|total|objectives|scheme|department|program|unit|course|subject|theory|marks|page|engineering college/i.test(line)||line.split(/\s+/).length>6))continue
 let name=(title?.[1]||line).replace(code||'','').replace(/^(course|subject|paper)\s*code/i,'').replace(/^[\s:|–-]+|[\s|,]+$/g,'').replace(/\s+\d+(?:[\s.,-]+\d+)*$/,'').trim()
 if(!code&&name.length<3)continue
 const id=code||(title&&last)||''
 if(!name&&!id)continue
 const k=(id||name).toUpperCase()
 if(!found.has(k)||title||found.get(k)===id)found.set(k,[id,name].filter(Boolean).join(' ').slice(0,85))
 if(title)last=''
 }
 return [...found.values()]
}
function schedule(text){
 let day=-1,header=[],out=[]
 function add(d,a,b,name){
 name=name.replace(/^[\s,|:;-]+|[\s,|;-]+$/g,'').trim()
 if(d>=0&&a&&b&&a<b&&/[a-z]/i.test(name)&&!/^(-|free|lunch|break|recess|vacant|library|off)\b/i.test(name))out.push([weekdays[d],a,b,name].join(', '))
 }
 for(let line of text.split('\n')){
 line=line.replace(/(\d{1,2}:\d{2})\s*[,|]\s*(\d{1,2}:\d{2})(?=\s*[,|])/g,'$1-$2')
 const d=dayOf(line),ranges=[...line.matchAll(times)]
 if(d>=0)day=d
 if(ranges.length&&d<0&&!line.replace(times,'').replace(/day|time|period|hours/gi,'').match(/[a-z]/i)){header=ranges.map(m=>[clock(m[1]),clock(m[2])]);continue}
 if(ranges.length){
 ranges.forEach((m,i)=>add(day,clock(m[1]),clock(m[2]),line.slice(m.index+m[0].length,ranges[i+1]?.index).replace(dayRE,'').trim()||line.slice(0,m.index).replace(dayRE,'')))
 }else if(d>=0&&header.length){
 let cells=line.split(/\t|\||,|\s{2,}/).map(x=>x.trim())
 cells.slice(1).forEach((c,i)=>{if(header[i])add(day,...header[i],c)})
 }else if(d>=0){
 let [_,a,b,...name]=line.split(/\s*[,|\t]\s*/)
 if(a&&b&&name.length)add(day,clock(a),clock(b),name.join(' '))
 }
 }
 return [...new Set(out)]
}
// Preserve column positions, including empty periods, in scanned grids.
function layout(words){
 let rows=[]
 for(let w of words.sort((a,b)=>a.y-b.y)){
 let row=rows.find(r=>Math.abs(r.y-w.y)<Math.max(3,w.h*.58))
 if(!row)rows.push(row={y:w.y,items:[]})
 row.items.push(w)
 }
 let cols=[],days=[]
 return rows.map(r=>{
 let line='',prev=null,positions=[]
 for(let w of r.items.sort((a,b)=>a.x-b.x)){
 if(prev)line+=w.x-prev.end>w.h*1.4?'\t':' '
 positions.push([line.length,w.x,w.end]);line+=w.s;prev=w
 }
 const slots=[...line.matchAll(times)],ds=r.items.filter(w=>dayOf(w.s)>=0)
 if(ds.length>=2){days=ds;cols=[];return ''}
 if(days.length&&slots.length===1){
 let m=slots[0],rest=r.items.filter(w=>w.x>days[0].x-days[0].h*2)
 return days.map((w,i)=>w.s+' '+m[0]+' '+rest.filter(x=>nearest(days,x)===i).map(x=>x.s).join(' ')).join('\n')
 }
 if(slots.length>1&&!ds.length){
 cols=slots.map(m=>{
 const p=positions.filter(([i],j)=>i<m.index+m[0].length&&(positions[j+1]?.[0]??Infinity)>m.index)
 return {x:p[0][1],end:p.at(-1)[2]}
 });return line
 }
 if(cols.length&&ds.length===1&&!slots.length){
 let cells=cols.map(()=>[])
 for(let w of r.items)if(w.x>ds[0].x)cells[nearest(cols,w)].push(w.s)
 return [ds[0].s,...cells.map(c=>c.join(' '))].join('|')
 }
 return line
 }).join('\n')
}
function nearest(cols,w){
 const diff=c=>Math.abs(c.x+c.end-w.x-w.end)
 return cols.reduce((best,c,i)=>diff(c)<diff(cols[best])?i:best,0)
}
async function scan(file,progress){
 if(/\.(txt|csv|tsv)$/i.test(file.name))return file.text()
 let worker
 async function ocr(img){
 if(!worker){
 if(!window.Tesseract)await new Promise((ok,fail)=>{const el=document.createElement("script");el.onload=ok;el.onerror=fail;el.src="https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js";document.head.append(el)})
 const {createWorker}=window.Tesseract
 worker=await createWorker('eng',1,{logger:m=>progress(m.status+' '+Math.round(100*m.progress||0)+'%')})
 }
 let {data}=await worker.recognize(img)
 return layout(data.words.map(({text:s,bbox:b})=>({s,x:b.x0,end:b.x1,y:(b.y0+b.y1)/2,h:b.y1-b.y0})))
 }
 try{
 if(!/\.pdf$/i.test(file.name))return await ocr(file)
 const pdf=await import('https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/build/pdf.min.mjs')
 pdf.GlobalWorkerOptions.workerSrc='https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/build/pdf.worker.min.mjs'
 let doc=await pdf.getDocument({data:await file.arrayBuffer(),isEvalSupported:false}).promise,lines=[]
 for(let i=1;i<=doc.numPages;i++){
 progress('Reading page '+i+' of '+doc.numPages)
 let page=await doc.getPage(i),items=(await page.getTextContent()).items.filter(w=>w.str?.trim())
 if(items.map(w=>w.str).join('').length>24)lines.push(layout(items.map(w=>({s:w.str.trim(),x:w.transform[4],end:w.transform[4]+w.width,y:-w.transform[5],h:w.height}))))
 else{
 let canvas=document.createElement('canvas'),viewport=page.getViewport({scale:Math.min(2.5,2200/page.getViewport({scale:1}).width)})
 canvas.width=viewport.width;canvas.height=viewport.height
 await page.render({canvasContext:canvas.getContext('2d'),viewport}).promise
 lines.push(await ocr(canvas))
 }
 page.cleanup()
 }
 await doc.destroy();return lines.join('\n')
 }finally{await worker?.terminate()}
}
