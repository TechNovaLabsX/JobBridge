'use strict';
const $=x=>document.getElementById(x), key='jobbridge-v1', stageList=['Interested','Applied','Interview','Closed'];
const samples=[{name:'Frontend intern',skills:['HTML','CSS','JavaScript','Git']},{name:'Data assistant',skills:['SQL','Spreadsheets','Python','Data visualization']},{name:'QA intern',skills:['Test cases','Bug reports','Git','Accessibility']},{name:'Support analyst',skills:['Documentation','Troubleshooting','Spreadsheets','Communication']},{name:'Content assistant',skills:['Editing','Research','Accessibility','HTML']}];
const norm=s=>s.trim().replace(/\s+/g,' ').toLowerCase();
const tokenize=s=>[...new Set(s.split(',').map(norm).filter(Boolean))].slice(0,30);
const validDate=s=>s===''||(/^\d{4}-\d{2}-\d{2}$/.test(s)&&!Number.isNaN(Date.parse(s))&&new Date(s).toISOString().slice(0,10)===s);
const valid=e=>e&&typeof e.id==='string'&&typeof e.role==='string'&&e.role.trim()&&e.role.length<=80&&stageList.includes(e.stage)&&validDate(e.date);
let state={keywords:'',entries:[]}, id=null;
function msg(s){$('msg').textContent=s;}
try{const x=JSON.parse(localStorage.getItem(key)??'null');if(x){if(typeof x.keywords!=='string'||x.keywords.length>280||!Array.isArray(x.entries)||x.entries.length>60||!x.entries.every(valid))throw Error();state=x;}}catch{msg('Saved data could not be loaded.');}
$('skills').value=state.keywords;
function persist(next,text){try{localStorage.setItem(key,JSON.stringify(next));}catch{msg('The browser did not save your change.');return false;}state=next;render();msg(text);return true;}
function reset(){id=null;$('application').reset();$('editor').textContent='Track an application';$('save').textContent='Save entry';$('cancel').hidden=true;}
function render(){
 const q=norm($('query').value),keys=tokenize(state.keywords),roles=samples.filter(x=>[x.name,...x.skills].some(a=>norm(a).includes(q))).map(x=>({...x,matched:x.skills.filter(s=>keys.includes(norm(s))),missing:x.skills.filter(s=>!keys.includes(norm(s)))})).sort((a,b)=>b.matched.length-a.matched.length);
 $('roles').replaceChildren();$('no-roles').hidden=!!roles.length;
 for(const r of roles){const n=$('example').content.cloneNode(true);n.querySelector('h3').textContent=r.name;n.querySelector('.meta').textContent='Example role · '+r.matched.length+' of '+r.skills.length+' example keywords matched';n.querySelector('.matching').textContent='Matched: '+(r.matched.join(', ')||'none yet');n.querySelector('.missing').textContent='To explore: '+(r.missing.join(', ')||'none in this example');n.querySelector('.use').onclick=()=>{reset();$('role').value=r.name+' (example)';$('role').focus()};$('roles').append(n);}
 const filter=$('filter').value,entries=state.entries.filter(e=>filter==='All'||e.stage===filter).sort((a,b)=>(a.date||'9999').localeCompare(b.date||'9999'));
 $('entries').replaceChildren();$('empty').hidden=!!entries.length;
 for(const e of entries){const n=$('entry').content.cloneNode(true);n.querySelector('h3').textContent=e.role;n.querySelector('.meta').textContent=e.stage+(e.date?' · Next check-in: '+e.date:'');n.querySelector('.edit').onclick=()=>{id=e.id;for(const k of ['role','stage','date'])$(k).value=e[k];$('editor').textContent='Edit application';$('save').textContent='Save changes';$('cancel').hidden=false;$('role').focus()};n.querySelector('.del').onclick=()=>{if(confirm('Delete this entry?')&&persist({...state,entries:state.entries.filter(x=>x.id!==e.id)},'Entry deleted.')&&id===e.id)reset();};$('entries').append(n);}
}
$('skill-form').onsubmit=e=>{e.preventDefault();persist({...state,keywords:$('skills').value.trim()},'Skill keywords saved locally.');};
$('application').onsubmit=e=>{e.preventDefault();const old=state.entries.find(x=>x.id===id);const row={id:old?.id??crypto.randomUUID(),role:$('role').value.trim(),stage:$('stage').value,date:$('date').value};if(!valid(row)){msg('Enter a role name and a valid optional date.');return;}if(!old&&state.entries.length>=60){msg('The notebook holds up to 60 entries.');return;}if(persist({...state,entries:old?state.entries.map(x=>x.id===old.id?row:x):[...state.entries,row]},'Application entry saved locally.'))reset();};
$('query').oninput=render;$('filter').onchange=render;$('cancel').onclick=reset;render();
