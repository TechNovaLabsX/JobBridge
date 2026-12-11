'use strict';
const $=x=>document.getElementById(x), key='jobbridge-v1', stageList=['Interested','Applied','Interview','Closed'];
const samples=[{name:'Frontend intern',skills:['HTML','CSS','JavaScript','Git']},{name:'Data assistant',skills:['SQL','Spreadsheets','Python','Data visualization']},{name:'QA intern',skills:['Test cases','Bug reports','Git','Accessibility']},{name:'Support analyst',skills:['Documentation','Troubleshooting','Spreadsheets','Communication']},{name:'Content assistant',skills:['Editing','Research','Accessibility','HTML']}];
const norm=s=>s.trim().replace(/\s+/g,' ').toLowerCase();
const tokenize=s=>[...new Set(s.split(',').map(norm).filter(Boolean))].slice(0,30);
const validDate=s=>typeof s==='string'&&(s===''||(/^\d{4}-\d{2}-\d{2}$/.test(s)&&!Number.isNaN(Date.parse(s))&&new Date(s).toISOString().slice(0,10)===s));
const valid=e=>e&&typeof e.id==='string'&&typeof e.role==='string'&&e.role.trim()&&e.role.length<=80&&stageList.includes(e.stage)&&validDate(e.date);
const sameEntry=(a,b)=>a?.id===b?.id&&a?.role===b?.role&&a?.stage===b?.stage&&a?.date===b?.date;
let state={keywords:'',entries:[]}, editing=null, skillsBase='', busy=false;
function msg(s){$('msg').textContent=s;}
function readNotebook(){
 const raw=localStorage.getItem(key);
 if(raw===null)return {keywords:'',entries:[]};
 const x=JSON.parse(raw);
 if(!x||typeof x.keywords!=='string'||x.keywords.length>280||!Array.isArray(x.entries)||x.entries.length>60||!x.entries.every(valid)||new Set(x.entries.map(e=>e.id)).size!==x.entries.length)throw Error();
 return x;
}
function adopt(latest){
 state=latest;
 if($('skills').value===skillsBase){
  skillsBase=latest.keywords;
  $('skills').value=skillsBase;
 }
 render();
}
try{state=readNotebook();}catch{msg('Saved data could not be loaded.');}
skillsBase=state.keywords;
$('skills').value=skillsBase;
window.addEventListener('storage',e=>{
 if(e.storageArea!==localStorage||(e.key!==key&&e.key!==null))return;
 try{adopt(readNotebook());}catch{msg('Saved data could not be loaded.');}
});
async function change(update){
 if(busy)return false;
 if(!navigator.locks?.request){msg('To avoid losing entries, saving needs a current browser on HTTPS. Existing entries are still visible.');return false;}
 busy=true;
 try{
  return await navigator.locks.request(key,()=>{
   const current=readNotebook(),result=update(current);
   if(!result.next){adopt(current);msg(result.message);return false;}
   localStorage.setItem(key,JSON.stringify(result.next));adopt(result.next);msg(result.message);return true;
  });
 }catch{msg('The browser did not save your change. Existing entries were not replaced.');return false;}
 finally{busy=false;}
}
function reset(){editing=null;$('application').reset();$('editor').textContent='Track an application';$('save').textContent='Save entry';$('cancel').hidden=true;}
function render(){
 const q=norm($('query').value),keys=tokenize(state.keywords),roles=samples.filter(x=>[x.name,...x.skills].some(a=>norm(a).includes(q))).map(x=>({...x,matched:x.skills.filter(s=>keys.includes(norm(s))),missing:x.skills.filter(s=>!keys.includes(norm(s)))})).sort((a,b)=>b.matched.length-a.matched.length);
 $('roles').replaceChildren();$('no-roles').hidden=!!roles.length;
 for(const r of roles){const n=$('example').content.cloneNode(true);n.querySelector('h3').textContent=r.name;n.querySelector('.meta').textContent='Example role · '+r.matched.length+' of '+r.skills.length+' example keywords matched';n.querySelector('.matching').textContent='Matched: '+(r.matched.join(', ')||'none yet');n.querySelector('.missing').textContent='To explore: '+(r.missing.join(', ')||'none in this example');n.querySelector('.use').onclick=()=>{reset();$('role').value=r.name+' (example)';$('role').focus()};$('roles').append(n);}
 const filter=$('filter').value,entries=state.entries.filter(e=>filter==='All'||e.stage===filter).sort((a,b)=>(a.date||'9999').localeCompare(b.date||'9999'));
 $('entries').replaceChildren();$('empty').hidden=!!entries.length;
 for(const e of entries){const n=$('entry').content.cloneNode(true);n.querySelector('h3').textContent=e.role;n.querySelector('.meta').textContent=e.stage+(e.date?' · Next check-in: '+e.date:'');n.querySelector('.edit').onclick=()=>{editing=e;for(const k of ['role','stage','date'])$(k).value=e[k];$('editor').textContent='Edit application';$('save').textContent='Save changes';$('cancel').hidden=false;$('role').focus()};n.querySelector('.del').onclick=async()=>{
  if(!confirm('Delete this entry?'))return;
  const removed=await change(current=>{
   const entry=current.entries.find(x=>x.id===e.id);
   if(!entry||!sameEntry(entry,e))return {message:'This entry changed in another tab. Review the notebook before deleting.'};
   return {next:{...current,entries:current.entries.filter(x=>x.id!==e.id)},message:'Entry deleted.'};
  });
  if(removed&&editing?.id===e.id)reset();
 };$('entries').append(n);}
}
$('skill-form').onsubmit=async e=>{
 e.preventDefault();
 const draft=$('skills').value, keywords=draft.trim(), base=skillsBase;
 const saved=await change(current=>{
  if(current.keywords!==base&&current.keywords!==keywords){
   skillsBase=current.keywords;
   return {message:'Skill keywords changed in another tab. Your text is still here; compare with the saved list before saving again.'};
  }
  return {next:{...current,keywords},message:'Skill keywords saved locally.'};
 });
 if(saved){
  skillsBase=keywords;
  if($('skills').value===draft)$('skills').value=keywords;
 }
};
$('application').onsubmit=async e=>{
 e.preventDefault();
 const previous=editing;
 const row={id:previous?.id??crypto.randomUUID(),role:$('role').value.trim(),stage:$('stage').value,date:$('date').value};
 if(!valid(row)){msg('Enter a role name and a valid optional date.');return;}
 const saved=await change(current=>{
  const old=current.entries.find(x=>x.id===row.id);
  if(previous&&!old)return {message:'This entry was removed in another tab. Your draft is still here.'};
  if(previous&&!sameEntry(old,previous))return {message:'This entry changed in another tab. Your draft is still here; review the saved entry before editing again.'};
  if(!old&&current.entries.length>=60)return {message:'The notebook holds up to 60 entries.'};
  return {next:{...current,entries:old?current.entries.map(x=>x.id===row.id?row:x):[...current.entries,row]},message:'Application entry saved locally.'};
 });
 if(saved&&editing===previous&&$('role').value.trim()===row.role&&$('stage').value===row.stage&&$('date').value===row.date)reset();
};
$('query').oninput=render;$('filter').onchange=render;$('cancel').onclick=reset;render();
