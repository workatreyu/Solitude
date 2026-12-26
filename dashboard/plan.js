/* The rules for what to do today. The same file runs on the PC. */
const planDay=(P,D,day)=>{const plus=(d,n)=>new Date(Date.parse(d+'T00:00Z')+n*864e5).toISOString().slice(0,10),wday=d=>new Date(d+'T00:00Z').getUTCDay(),names=['sunday','monday','tuesday','wednesday','thursday','friday','saturday'],sum={},tick={},duty=d=>!!D['duty/'+d]?.on,am=s=>s.slot==='am';
for(const k in D){const v=D[k];if(k.startsWith('log/')){if(v?.day)(sum[v.day]??={})[v.k]=(sum[v.day][v.k]||0)+(+v.n||0)}else if(k.startsWith('steps/')&&v?.done){const[,d,id]=k.split('/');(tick[id]??=[]).push(d)}}
const look=(s,d)=>{const have=s.log?sum[d]?.[s.log.k]||0:0,auto=!!s.log&&have>=s.log.n;return{...s,have,auto,done:auto||(tick[s.id]||[]).some(x=>x>=s.from&&x<=d)}};
let roll=[],out={title:'',duty:false,steps:[]};
for(let d=P.from;d<=day;d=plus(d,1)){const X=d<=P.to?P.days[d]:null;let own=(X?.steps||[]).map(s=>({...s,from:d}));
if(d<=P.to)for(const s of P.weekly?.[names[wday(d)]]||[])if(!own.some(x=>x.id===s.id))own.push({...s,from:d});
const open=l=>l.filter(s=>!am(s)&&!look(s,d).done);roll=roll.filter(s=>!own.some(x=>x.id===s.id));
if(duty(d)){const early=wday(d)>1&&wday(d)<6&&own.some(am),du=(P.duty?.steps||[]).filter(s=>!am(s)||early).slice(0,5).map(s=>({...s,from:d}));out={title:P.duty?.title||'Duty day',duty:true,steps:du.map(s=>look(s,d))};roll=open([...roll,...own].filter(s=>!du.some(x=>x.id===s.id)).concat(du.filter(s=>s.must)));continue}
if(duty(plus(d,-1)))own=own.filter(s=>!am(s));
const must=roll.filter(s=>s.must).slice(0,5-Math.min(2,own.length)),room=5-must.length,first=new Set([...own.filter(s=>s.must),...own.filter(s=>!s.must)].slice(0,room)),mine=own.filter(s=>first.has(s)),rest=roll.filter(s=>!s.must).slice(0,room-mine.length);
out={title:X?.title||'',duty:false,steps:[...must,...mine,...rest].map(s=>look(s,d))};roll=open([...roll,...own].filter(s=>s.must))}return out};
