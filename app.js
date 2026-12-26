'use strict';
const KEY='conquer.training.v1';
const $=s=>document.querySelector(s);
const h=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pad=n=>String(n).padStart(2,'0');
const key=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
const parse=s=>new Date(s+'T12:00:00');
const today=()=>key(new Date());
const add=(s,n)=>{let d=parse(s);d.setDate(d.getDate()+n);return key(d)};
const diff=(a,b)=>Math.round((Date.UTC(...a.split('-').map((v,i)=>+v-(i===1?1:0)))-Date.UTC(...b.split('-').map((v,i)=>+v-(i===1?1:0))))/86400000);
const monday=s=>add(s,-((parse(s).getDay()+6)%7));
const month=s=>s.slice(0,7);
const moveMonth=(s,n)=>{let [y,m]=s.split('-').map(Number),d=new Date(y,m-1+n,1,12);return key(d).slice(0,7)};
const fmt=(s,opts={weekday:'long',month:'long',day:'numeric'})=>parse(s).toLocaleDateString('en-US',opts);
const monthTitle=s=>fmt(s+'-01',{month:'long',year:'numeric'});
const validDate=s=>typeof s==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(s)&&!isNaN(parse(s))&&key(parse(s))===s;
const dateTime=new Date();
const defaultState=()=>({version:1,start:'2026-12-28',days:{},metrics:{},goals:{},settings:{intensity:'medium'}});
let state=defaultState(),storageOK=true;
try{const saved=localStorage.getItem(KEY);if(saved){const p=JSON.parse(saved);if(p.version===1&&p.days&&p.metrics&&p.goals&&validDate(p.start))state=p;}}catch{storageOK=false}
function save(silent=true){try{localStorage.setItem(KEY,JSON.stringify(state));storageOK=true;return true}catch{storageOK=false;if(!silent)toast('Could not save on this device. Export a backup now.');return false}}
let toastTimer;
function toast(s){const t=$('#toast');t.textContent=s;t.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.classList.remove('show'),2400)}
let tab='training',selected=today(),calMonth=month(selected),progressMonth=month(selected);
const e=(id,name,sets,target,unit='Reps',weight='Weight (lb)')=>({id,name,sets,target,unit,weight});
const A=[e('squat','Goblet or barbell squat',3,'8 reps'),e('bench','Bench press',3,'8–10 reps'),e('pulldown','Lat pulldown',3,'10 reps'),e('rdl','Romanian deadlift',3,'10 reps'),e('pullup','Assisted pull-ups',3,'5 reps','Reps','Assist (lb)'),e('carry','Farmer’s carry',3,'40 sec','Seconds','Weight (lb)'),e('plank','Plank',3,'30 sec','Seconds','Added (lb)')];
const B=[e('deadlift','Trap bar or conventional deadlift',3,'5 reps'),e('shoulder','Dumbbell shoulder press',3,'10 reps'),e('row','Seated cable row',3,'10 reps'),e('split','Bulgarian split squat',3,'8 reps / side','Reps / side','Weight (lb)'),e('pullup','Assisted pull-ups',3,'5 reps','Reps','Assist (lb)'),e('curl','Dumbbell curls',2,'12 reps'),e('kneeraise','Hanging knee raises',3,'10 reps','Reps','Added (lb)')];
const MOB=[
['catcow','Cat–cow','8–10 slow reps','Move gently through spinal flexion and extension.'],
['openbook','Open-book rotation','6 / side','Side-lying, rotate upper back; keep knees stacked.'],
['hipflexor','Half-kneeling hip flexor stretch','30 sec / side','Tuck pelvis gently, shift forward without arching.'],
['hamstring','Supine hamstring stretch','30 sec / side','Use a strap or towel; keep your knee soft.'],
['calf','Wall calf stretch','30 sec / side','Keep heel down and back knee comfortable.'],
['pec','Doorway chest stretch','30 sec / side','Step gently forward; keep shoulders relaxed.'],
['ankle','Ankle rocks','10 / side','Knee moves forward over toes with heel down.'],
['glute','Figure-four stretch','30 sec / side','Lie on your back and draw the legs toward you.']
];
const MODES={
 easy:{label:'Easy',description:'Gentle progress; prioritize technique and recovery.',fraction:.02,repStep:1,minRating:1},
 medium:{label:'Medium',description:'Steady progression with small, manageable increases.',fraction:.03,repStep:1,minRating:2},
 hard:{label:'Hard',description:'More challenging rep targets when sets felt easy.',fraction:.04,repStep:2,minRating:2},
 insane:{label:'Insane',description:'Most ambitious of the four, within conservative limits. No max attempts or forced reps.',fraction:.05,repStep:2,minRating:2}
};
const RATING_LABELS=['Very easy','Easy','Challenging','Hard','Too hard'];
const RATING_NOTES=['Several good reps left','Comfortable; more reps possible','Productive effort; good control','Nearly at your limit','Unable to finish safely or with good form'];
function mode(){return Object.hasOwn(MODES,state.settings?.intensity)?state.settings.intensity:'medium'}
function validRating(r){return Number.isInteger(r)&&r>=1&&r<=5}
const TYPES={A:{name:'Strength A',short:'Lift A',desc:'Full body · squat, press, pull',mins:45,ex:A},B:{name:'Strength B',short:'Lift B',desc:'Full body · hinge, press, row',mins:45,ex:B},bike:{name:'Peloton endurance ride',short:'Bike',desc:'Easy to moderate effort · conversational pace',mins:30},tread:{name:'Incline treadmill walk',short:'Tread',desc:'Comfortable pace and incline · build gradually',mins:30},endurance:{name:'Endurance ride or walk',short:'Cardio',desc:'Low-impact aerobic conditioning',mins:45},mobility:{name:'Recovery & mobility',short:'Mobility',desc:'Gentle movement · recovery day',mins:15},rest:{name:'Rest day',short:'Rest',desc:'Rest, recover, and get some light movement if comfortable',mins:0}};
function weekN(d){return Math.max(0,Math.floor(diff(monday(d),monday(state.start))/7))}
function planned(d){const w=weekN(d),i=(parse(d).getDay()+6)%7;return i===0||i===4?(w%2?'B':'A'):i===2?(w%2?'A':'B'):['','bike','','tread','','endurance','mobility'][i]}
function type(d){return Object.hasOwn(TYPES,state.days[d]?.override)?state.days[d].override:planned(d)}
function session(d,t=type(d),create=false){if(!create)return state.days[d]?.sessions?.[t]||{};const day=state.days[d]??=( {sessions:{}} );day.override??=t;day.sessions??={};return day.sessions[t]??={exercises:{},mob:{}}}
function existing(d){return session(d)}
function complete(d){return !!existing(d).complete}
function rowCount(d,ex){return Math.max(1,Math.min(12,Math.max(existing(d).exercises?.[ex.id]?.length||0,weekN(d)<2?Math.min(2,ex.sets):ex.sets)))}
function setEntry(d,ex,i){const ss=session(d,type(d),true);ss.exercises??={};const arr=ss.exercises[ex]??=[];while(arr.length<=i)arr.push({});return arr[i]??=( {})}
function setCount(d,ex){return Array.from({length:rowCount(d,ex)},(_,i)=>!!existing(d).exercises?.[ex.id]?.[i]?.done).filter(Boolean).length}
function checkAll(d,ex){const n=rowCount(d,ex);const now=setCount(d,ex)!==n;for(let i=0;i<n;i++)setEntry(d,ex.id,i).done=now;save(false);render()}
function metricRecords(filter=''){return Object.keys(state.metrics).filter(x=>x.startsWith(filter)&&Object.values(state.metrics[x]||{}).some(v=>v!==''&&v!=null)).sort()}
function latestMetric(field,filter=''){const x=metricRecords(filter).filter(d=>state.metrics[d][field]!==''&&state.metrics[d][field]!=null).at(-1);return x?{date:x,value:state.metrics[x][field]}:null}
function weeklyDates(d){const start=monday(d);return Array.from({length:7},(_,i)=>add(start,i))}
function monthDates(m){const first=m+'-01';const start=monday(first);return Array.from({length:42},(_,i)=>add(start,i))}
function checkedSessions(filter=''){return Object.keys(state.days).filter(d=>d.startsWith(filter)&&complete(d)).sort()}
function hasData(d){const x=existing(d);return !!(x.complete||x.notes||Object.values(x.ratings||{}).some(validRating)||x.minutes||x.distance||x.rpe||x.sauna||x.mob&&Object.values(x.mob).some(Boolean)||x.exercises&&Object.values(x.exercises).some(rows=>Array.isArray(rows)&&rows.some(s=>s.done||s.reps!==''&&s.reps!=null||s.weight!==''&&s.weight!=null)))}
function phase(d){const n=weekN(d)+1;if(diff(d,state.start)<0)return 'Preparation';return n<=4?'Foundation':n<=8?'Strength & conditioning':n<=12?'Athletic development':n<=18?'Refinement':'Maintain & build'}
function previous(d,id){const ds=Object.keys(state.days).filter(x=>x<d).sort().reverse();for(const date of ds){for(const ss of Object.values(state.days[date]?.sessions||{})){const list=ss.exercises?.[id];if(Array.isArray(list)){let sets=list.filter(s=>s.weight!==''&&s.weight!=null||s.reps!==''&&s.reps!=null);if(sets.length)return fmt(date,{month:'short',day:'numeric'})+': '+sets.map(s=>[s.weight!==''&&s.weight!=null?s.weight+' lb':null,s.reps!==''&&s.reps!=null?s.reps:null].filter(v=>v!=null).join(' × ')).join(', ');}}}return ''}

// Use rated, completed working sets only. An unrated or incomplete latest session
// can never trigger an increase. Log the same exercise variation/equipment consistently.
function targetRange(ex){
  const a=String(ex.target).match(/\d+/g)?.map(Number)||[8];
  return {low:a[0],high:a[1]||a[0],seconds:ex.unit==='Seconds'};
}
function exerciseHistory(d,id,includeCurrent=false){
  const out=[];
  const dates=Object.keys(state.days).filter(x=>includeCurrent?x<=d:x<d).sort().reverse();
  for(const date of dates){
    const day=state.days[date];
    const t=type(date);
    const ss=day.sessions?.[t];
    if(!ss)continue;
    const rows=ss.exercises?.[id]||[];
    const rated=ss.ratings?.[id];
    if(!rows.length&&!validRating(rated))continue;
    // Ignore a truly empty planning stub.
    if(!validRating(rated)&&!rows.some(r=>r.done||r.reps!==''&&r.reps!=null||r.weight!==''&&r.weight!=null))continue;
    out.push({date,rows,rating:validRating(rated)?rated:null,type:t});
  }
  return out;
}
const finiteEntry=v=>v!==''&&v!=null&&Number.isFinite(Number(v))&&Number(v)>=0;
function summarizeExercise(rec,ex){
  if(!rec)return null;
  const isBody=['plank','kneeraise'].includes(ex.id),assist=ex.id==='pullup';
  const performed=rec.rows.filter(r=>r.done&&finiteEntry(r.reps)&&Number(r.reps)>0&&(finiteEntry(r.weight)||isBody));
  if(!performed.length)return null;
  const loads=performed.map(r=>finiteEntry(r.weight)?Number(r.weight):0);
  const load=assist?Math.max(...loads):Math.min(...loads);
  const reps=Math.floor(Math.min(...performed.map(r=>Number(r.reps))));
  const plannedSets=weekN(rec.date)<2?Math.min(2,ex.sets):ex.sets;
  const all=performed.length>=plannedSets&&performed.length===rec.rows.length&&rec.rows.every(r=>r.done);
  return {load,reps,all,uniform:loads.every(x=>x===load),rating:rec.rating,date:rec.date,assist,isBody};
}
function nextSuggestion(ex,history,intensity=mode()){
  const m=MODES[intensity]||MODES.medium;
  const last=summarizeExercise(history[0],ex);
  if(!last)return null;
  const {low,high,seconds}=targetRange(ex);
  const {rating,assist,isBody}=last;
  let load=last.load,reps=last.reps,kind='hold',reason='Repeat the last comfortable working target with good form.';
  const finishThreshold=seconds?high+5:high+1;
  const previousSummary=summarizeExercise(history[1],ex);
  // Confirm the same load/assistance and successful easy sets in two separate sessions.
  const ready=last.all&&last.uniform&&rating<=2&&validRating(rating)&&last.reps>=finishThreshold&&
    previousSummary?.all&&previousSummary.uniform&&previousSummary.load===load&&
    validRating(previousSummary.rating)&&previousSummary.rating<=2&&previousSummary.reps>=finishThreshold;
  if(rating===5){
    kind='reduce';
    if(assist){load=load===0?5:Math.ceil((load+Math.max(1,load*.05))*2)/2;}
    else if(!isBody&&load>0)load=Math.max(0,Math.floor(load*.925*2)/2);
    else if(isBody&&load>0)load=0;
    reps=Math.max(1,seconds?Math.min(high,Math.floor(last.reps*.85)):Math.min(low,last.reps));
    reason='Last session was too hard. Ease back, rest as needed, and stop if form breaks or pain occurs.';
  }else if(rating===4){
    kind='hold';
    reps=Math.max(1,Math.min(last.reps,seconds?high:low));
    reason='Last session was hard. Keep the load or choose a lighter one; do not force extra reps.';
  }else if(!validRating(rating)||!last.all||!last.uniform){
    reps=Math.max(1,Math.min(last.reps,high));
    reason=!validRating(rating)?'Rate the previous exercise to unlock progression.':!last.all?'Complete and log all your working sets before increasing.':'Loads varied across sets. Use your lightest working load (most assistance for pull-ups) as the baseline.';
  }else if(rating===3){
    reps=Math.max(1,Math.min(last.reps,seconds?high:high+1));
    reason='Good productive effort. Repeat until it feels comfortably easier.';
  }else if(rating<=m.minRating){
    // Repetitions/duration first; then a small weight increase after successful repeats.
    // Never increase load and reps in the same suggestion. Keep foundation weeks conservative.
    const inc=Math.floor(load*m.fraction*2)/2;
    const canRaise=!isBody&&ready&&weekN(last.date)>=2&&inc>=.5&&load>0;
    if(canRaise){
      const candidate=assist?Math.max(0,load-inc):load+inc;
      if(candidate!==load){
        load=candidate;reps=Math.max(1,Math.min(low,last.reps));kind='increase';
        reason=assist?'Two good easy sessions at this assistance. Try slightly less assistance only if available.':'Two good easy sessions at the same load. Try the small available increase; otherwise repeat the previous load.';
      }
    }
    if(kind==='hold'){
      const step=seconds?(intensity==='easy'||intensity==='medium'?3:5):(intensity==='insane'&&rating<=2||intensity==='hard'&&rating===1?m.repStep:1);
      const cap=seconds?Math.max(high+5,last.reps):Math.max(high+2,last.reps);
      reps=Math.min(cap,last.reps+step);
      if(reps>last.reps){kind='increase';reason=seconds?'Keep the load unchanged and add a little time, stopping before form fades.':'Keep the load unchanged and try the additional reps only if they stay controlled.'}
      else{reason='Repeat the comfortable target. If the next weight increment is too large, do not round up.'}
    }
  }else{
    reps=Math.max(1,Math.min(last.reps,high+1));reason='Your selected mode favors repeating this effort before pushing further.';
  }
  // Insane is only a preference, never a maximal-effort prescription.
  return {load,reps,kind,reason,rating,date:last.date,seconds,assist,isBody,lastLoad:last.load,lastReps:last.reps};
}
function suggestionMarkup(ex,rec,heading){
  if(!rec)return '';
  const load=rec.assist?(rec.load===0?'Body weight (no assistance)':rec.load+' lb assistance'):rec.load===0?(rec.isBody?'Body weight':'No added load / same setup'):rec.load+' lb';
  const effort=rec.reps+(rec.seconds?' sec':ex.unit==='Reps / side'?' reps / side':' reps');
  const glyph=rec.kind==='increase'?'↗':rec.kind==='reduce'?'↘':'→';
  return '<div class="coach-tip '+rec.kind+'"><div class="coach-head"><span>'+h(heading)+'</span><span class="coach-mode">'+h(MODES[mode()].label)+'</span></div><strong>'+glyph+' '+h(load)+' × '+h(effort)+'</strong><div class="coach-meta">Per working set · Based on '+h(fmt(rec.date,{month:'short',day:'numeric'}))+(validRating(rec.rating)?' · Difficulty '+rec.rating+'/5':' · Unrated')+'</div><p>'+h(rec.reason)+'</p></div>';
}
function ratingMarkup(d,ex){
 const r=existing(d).ratings?.[ex.id],valid=validRating(r);
 const row='<div class="rating-panel"><div class="rating-head"><span>Exercise difficulty</span><strong>'+ (valid?r+'/5 · '+RATING_LABELS[r-1]:'Not rated')+'</strong></div><div class="rating-options" role="group" aria-label="'+h(ex.name+' difficulty, 1 to 5')+'">'+RATING_LABELS.map((name,i)=>'<button type="button" class="rating-button '+(r===i+1?'chosen':'')+'" aria-pressed="'+(r===i+1)+'" aria-label="'+(i+1)+' — '+h(name)+'" title="'+h(RATING_NOTES[i])+'" data-action="rate-exercise" data-value="'+ex.id+':'+(i+1)+'">'+(i+1)+'</button>').join('')+'</div><div class="rating-caption"><span>Very easy</span><span>Too hard</span></div><div class="small muted">'+(valid?h(RATING_NOTES[r-1]):'Rate how the working sets felt after you finish.')+'</div></div>';
 const history=exerciseHistory(d,ex.id,true);
 const rec=valid&&history[0]?.date===d?nextSuggestion(ex,history):null;
 return row+(rec?suggestionMarkup(ex,rec,'Next-session suggestion'):valid?'<div class="small muted coach-unavailable">Log actual reps/load and check off working sets to receive a suggestion.</div>':'');
}
function suggestionSettings(){
 return '<div class="settings-row"><h3>Progression intensity</h3><p class="small muted">Suggestions use your most recent completed sets and 1–5 difficulty rating. They never require a max attempt.</p><div class="mode-grid" role="group" aria-label="Progression intensity">'+Object.entries(MODES).map(([id,m])=>'<button type="button" class="mode-card '+(id===mode()?'chosen':'')+'" aria-pressed="'+(id===mode())+'" data-action="set-intensity" data-value="'+id+'"><strong>'+h(m.label)+(id===mode()?' ✓':'')+'</strong><span>'+h(m.description)+'</span></button>').join('')+'</div><p class="small muted">All modes recommend easing back when difficulty is 5, hold or scale back at 4, and only suggest small increases after comfortable completed sets. Use the nearest smaller available load and keep 2–3 reps in reserve. Stop if an exercise causes pain. These are optional targets, not instructions to train through fatigue.</p></div>';
}

function nav(t){tab=t;render();window.scrollTo({top:0,behavior:'instant'})}
function selectDate(d){if(!validDate(d))return;selected=d;calMonth=month(d);nav('training')}
const btn=(label,act,cls='',val='')=>'<button class="btn '+cls+'" data-action="'+act+'"'+(val?' data-value="'+h(val)+'"':'')+'>'+label+'</button>';
const input=(type,field,value,placeholder='',extra='')=>'<input type="'+type+'" data-field="'+field+'" value="'+h(value??'')+'" placeholder="'+h(placeholder)+'" '+extra+'>';
const num=(field,value,placeholder='',extra='')=>input('number',field,value,placeholder,'min="0" step="any" inputmode="decimal" '+extra);
const check=(field,checked,aria,extra='')=>'<input type="checkbox" class="check" data-field="'+field+'" '+(checked?'checked ':'')+'aria-label="'+h(aria)+'" '+extra+'>';
function section(title,content,extra=''){return '<section class="card '+extra+'"><div class="card-title"><h2>'+title+'</h2></div>'+content+'</section>'}
function datebar(){return '<div class="datebar">'+btn('‹','day-prev','ghost')+'<input type="date" id="selectDate" aria-label="Workout date" value="'+selected+'">'+btn('›','day-next','ghost')+btn('Today','day-today','ghost')+'</div>'}
function weekStrip(){return '<div class="week-strip">'+weeklyDates(selected).map(d=>'<button class="day '+(d===selected?'selected ':'')+(d===today()?'is-today ':'')+(complete(d)?'checked':'')+'" data-action="goto" data-value="'+d+'" aria-label="'+h(fmt(d)+' '+TYPES[type(d)].name+(complete(d)?' completed':''))+'"><span>'+fmt(d,{weekday:'short'})+'</span><strong>'+parse(d).getDate()+'</strong><em>'+(complete(d)?'✓ Done':h(TYPES[type(d)].short))+'</em></button>').join('')+'</div>'}
function stat(label,value,caption){return '<div class="stat"><small>'+label+'</small><strong>'+value+'</strong><span>'+caption+'</span></div>'}
function training(){
const d=selected,t=type(d),p=TYPES[t],s=existing(d),w=weeklyDates(d),done=w.filter(complete).length, weight=latestMetric('weight'),pull=latestMetric('pullups');
let total=0,doneSets=0;if(p.ex){total=p.ex.reduce((n,x)=>n+rowCount(d,x),0);doneSets=p.ex.reduce((n,x)=>n+setCount(d,x),0)}
const inStart=diff(d,state.start)>=0;const weekLabel=inStart?'WEEK '+(weekN(d)+1):'PREPARATION';
return '<div class="page-head"><div><div class="eyebrow">'+weekLabel+' · '+h(phase(d))+'</div><h1>TRAINING LOG</h1><p class="subtitle">'+h(fmt(d,{weekday:'long',month:'long',day:'numeric',year:'numeric'}))+'</p></div>'+datebar()+'</div>'+
'<div class="stats">'+stat('THIS WEEK',done+'/7','Sessions logged')+stat('BODY WEIGHT',weight?h(weight.value)+' <small style="display:inline;font-size:12px">lb</small>':'—',weight?'Last recorded':'Add a check-in')+stat('PULL-UPS',pull?h(pull.value):'—','Best at last check-in')+'</div>'+
weekStrip()+
'<section class="card"><div class="work-head"><div><div class="eyebrow">'+h(t==='A'||t==='B'?'Strength':t==='mobility'||t==='rest'?'Recovery':'Conditioning')+'</div><h2>'+h(p.name)+'</h2><p class="subtitle">'+h(p.desc)+(p.mins?' · '+p.mins+' min':'')+'</p></div><select id="workoutType" aria-label="Change workout for selected date">'+Object.entries(TYPES).map(([k,v])=>'<option value="'+k+'" '+(k===t?'selected':'')+'>'+h(v.name)+'</option>').join('')+'</select></div>'+
(t!==planned(d)?'<p class="small muted">Schedule adjusted for this day. '+btn('Use scheduled','reset-type','ghost')+'</p>':'')+
(p.ex?'<div class="profile-line section-gap"><span class="field-label">Working sets completed</span><span class="tag" id="setProgress">'+doneSets+' / '+total+'</span></div><div class="progress-line"><div class="green" style="width:'+((doneSets/total)*100)+'%"></div></div>'+
'<p class="small muted">'+(weekN(d)<2?'Start with two working sets; leave 2–3 good reps in reserve.':'Warm up first. Leave 2–3 reps in reserve and progress only when ready.')+' Log actual load and reps; for assisted pull-ups, enter assistance (lower is harder). Dumbbells: log weight per hand.</p>'+p.ex.map(x=>renderExercise(d,x)).join(''):t==='rest'?'<div class="notice section-gap">It’s okay to fully rest. Choose mobility below if you feel up to it.</div>':t==='mobility'?'<p class="small muted">Move gently and stop before pain. No need to force range of motion.</p>':cardioFields(s))+
'<div class="section-gap">'+btn(s.complete?'✓ Session complete — undo':'Mark session complete','toggle-complete','full '+(s.complete?'done':'primary'))+'</div>'+
'</section>'+
((t!=='A'&&t!=='B')?mobility(d):'')+
section('Session notes','<label class="field-label" for="notes">How did it feel? Adjustments, effort or recovery.</label><textarea id="notes" data-field="notes" placeholder="Add a note…">'+h(s.notes||'')+'</textarea><label class="routine-row">'+check('sauna',s.sauna,'Sauna completed')+'<span class="description"><div>Optional sauna</div><small>Recovery only; skip if dizzy, dehydrated, or unwell.</small></span></label>')+
'<div class="footer-note">'+(storageOK?'Saved automatically on this device.':'Storage is unavailable. Export a backup from Program.')+' &nbsp;·&nbsp; You can select any date and edit its log.</div>';
}
function renderExercise(d,x){let n=rowCount(d,x),arr=existing(d).exercises?.[x.id]||[],finished=setCount(d,x)===n,prev=previous(d,x.id),recommendation=nextSuggestion(x,exerciseHistory(d,x.id));
return '<div class="exercise '+(finished?'complete':'')+'"><div class="exercise-top">'+check('exercise',finished,'Complete '+x.name,'data-ex="'+x.id+'"')+'<div class="exercise-name"><strong>'+h(x.name)+'</strong><span class="muted">'+n+' × '+h(x.target)+'</span>'+(prev?'<span class="muted">Last: '+h(prev)+'</span>':'')+'</div></div>'+suggestionMarkup(x,recommendation,'Suggested working target')+'<div class="set-table"><div class="set-row set-header"><span>Set</span><span>'+h(x.unit)+'</span><span>'+h(x.weight)+'</span><span>Done</span></div>'+
Array.from({length:n},(_,i)=>{const r=arr[i]||{};const meta='data-ex="'+x.id+'" data-set="'+i+'"';return '<div class="set-row"><span class="set-label">Set '+(i+1)+'</span>'+num('reps',r.reps,'—',meta+' aria-label="'+h(x.name+' set '+(i+1)+' '+x.unit)+'"')+num('weight',r.weight,'—',meta+' aria-label="'+h(x.name+' set '+(i+1)+' '+x.weight)+'"')+check('setdone',r.done,'Complete '+x.name+' set '+(i+1),meta)+'</div>'}).join('')+
'<div class="buttons">'+(n<12?btn('+ Add set','add-set','ghost',x.id):'')+(n>((weekN(d)<2)?Math.min(2,x.sets):x.sets)?btn('Remove last','remove-set','ghost',x.id):'')+'</div></div>'+ratingMarkup(d,x)+'</div>'}
function cardioFields(s){return '<div class="notice section-gap">Keep a conversational pace. Increase time or intensity gradually, not both at once.</div><div class="form-grid section-gap"><label class="field-wrap"><span class="field-label">Actual minutes</span>'+num('minutes',s.minutes,'30','aria-label="Actual minutes"')+'</label><label class="field-wrap"><span class="field-label">Distance (mi)</span>'+num('distance',s.distance,'Optional','aria-label="Distance in miles"')+'</label><label class="field-wrap"><span class="field-label">Average heart rate (bpm)</span>'+num('hr',s.hr,'Optional','aria-label="Average heart rate"')+'</label><label class="field-wrap"><span class="field-label">Effort (1–10)</span>'+num('rpe',s.rpe,'Optional','max="10" aria-label="Effort 1 to 10"')+'</label></div>'}
function mobility(d){const s=existing(d),count=MOB.filter(x=>s.mob?.[x[0]]).length;return section('Mobility & stretching <span class="tag">'+count+'/'+MOB.length+'</span>','<p class="small muted">10–15 minutes, easy range of motion. Breathe normally; never push through sharp pain.</p><div class="progress-line"><div class="green" style="width:'+count/MOB.length*100+'%"></div></div>'+MOB.map(([id,n,duration,desc])=>'<label class="routine-row">'+check('mob',s.mob?.[id],'Complete '+n,'data-mob="'+id+'"')+'<span class="description"><div>'+h(n)+'</div><small>'+h(desc)+'</small></span><span class="duration">'+duration+'</span></label>').join('')+'<p class="small muted">For cardio days, do a few before or after the session, or complete the full sequence on your recovery day.</p>')}
function calendar(){
const dates=monthDates(calMonth),records=Object.keys(state.days).filter(d=>d.startsWith(calMonth)&&hasData(d)).sort().reverse();
return '<div class="page-head"><div><div class="eyebrow">Your schedule</div><h1>CALENDAR</h1><p class="subtitle">Tap any day to log or review training.</p></div></div><section class="card"><div class="calendar-head">'+btn('‹','cal-prev','ghost')+'<h2>'+h(monthTitle(calMonth))+'</h2>'+btn('›','cal-next','ghost')+'</div><div class="calendar-grid">'+['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map(x=>'<div class="weekday">'+x+'</div>').join('')+
dates.map(d=>'<button class="datecell '+(d.startsWith(calMonth)?'':'outside ')+(complete(d)?'complete ':'')+(d===today()?'today-cell':'')+'" data-action="goto" data-value="'+d+'" aria-label="'+h(fmt(d)+' '+TYPES[type(d)].name+(complete(d)?', complete':''))+'"><strong>'+parse(d).getDate()+'</strong><small>'+(complete(d)?'✓ ':'')+h(TYPES[type(d)].short)+'</small></button>').join('')+'</div><div class="profile-line section-gap"><span class="small muted">'+checkedSessions(calMonth).length+' sessions completed this month</span>'+btn('This month','cal-now','ghost')+'</div></section>'+
section('Training history',records.length?'<div class="month-list">'+records.map(d=>'<button class="history-row" data-action="goto" data-value="'+d+'"><div><strong>'+h(TYPES[type(d)].name)+'</strong><small>'+h(fmt(d,{weekday:'short',month:'short',day:'numeric'}))+'</small></div><span class="'+(complete(d)?'success-text':'muted')+'">'+(complete(d)?'✓ Complete':'In progress')+'</span></button>').join('')+'</div>':'<div class="empty">No sessions recorded this month.</div>');
}
const fields=[['weight','Body weight (lb)','Enter weight'],['waist','Waist at navel (in)','Optional'],['pullups','Strict pull-ups','0'],['pushups','Strict push-ups','Optional'],['hang','Dead hang (sec)','Optional'],['resthr','Resting heart rate (bpm)','Optional']];
const goalDefaults={
 '2027-01':{title:'Build consistency',weight:229,pullups:0,workouts:10,cardio:90,focus:'Learn good form; establish a baseline; practice assisted pull-ups.'},
 '2027-02':{title:'Build strength',weight:224,pullups:1,workouts:11,cardio:120,focus:'Progress resistance when ready and gradually reduce pull-up assistance.'},
 '2027-03':{title:'Improve work capacity',weight:219,pullups:2,workouts:12,cardio:150,focus:'Practice strict singles if ready; keep cardio comfortable.'},
 '2027-04':{title:'Refine and sustain',weight:215,pullups:4,workouts:12,cardio:150,focus:'Prioritize consistent workouts, recovery, and steady progress.'},
 '2027-05':{title:'Project May check-in',weight:215,pullups:5,workouts:12,cardio:150,focus:'Celebrate progress; review strength, waist and conditioning. Choose your next sustainable goal.'}
};
function getGoal(m){const fallback=m<'2027-01'?{title:'Establish baseline',weight:'',pullups:'',workouts:0,cardio:60,focus:'Record your starting measurements, set up a routine, and start gradually.'}:{title:'Maintain & build',weight:'',pullups:'',workouts:12,cardio:150,focus:'Maintain consistency, set a personal performance goal, and adjust to recovery.'};return {...(goalDefaults[m]||fallback),...(state.goals[m]||{})}}
function actualStrength(m){return checkedSessions(m).filter(d=>type(d)==='A'||type(d)==='B').length}
function actualCardio(m){const ds=Object.keys(state.days).filter(d=>d.startsWith(m)),mins=ds.reduce((n,d)=>n+(Number(existing(d).minutes)||0),0);const [y,mo]=m.split('-').map(Number);const daysInMonth=new Date(y,mo,0).getDate();const end=m===month(today())?Math.max(1,parse(today()).getDate()):m>month(today())?0:daysInMonth;return end?Math.round(mins/(end/7)):0}
function benchmark(label,target,actual,unit='',direction='up'){const valid=target!==''&&target!=null,has=actual!==null&&actual!==''&&actual!==undefined,met=valid&&has&&(direction==='down'?Number(actual)<=Number(target):Number(actual)>=Number(target));return '<div class="benchmark-row"><div><span>'+h(label)+'</span><strong>'+ (valid?h(target)+' '+unit:'Set your own')+'</strong></div><div class="right"><span>Recorded</span><strong class="'+(met?'success-text':'')+'">'+(has?h(actual)+' '+unit:'—')+(met?' ✓':'')+'</strong></div></div>'}
function weightChart(){
const points=metricRecords().filter(d=>latestMetric('weight')&&state.metrics[d].weight!==''&&state.metrics[d].weight!=null&&Number.isFinite(Number(state.metrics[d].weight))).slice(-35);
if(points.length<2)return '<div class="chart-empty">Record at least two weight check-ins to see your trend.</div>';
const values=points.map(d=>Number(state.metrics[d].weight)),lo=Math.floor((Math.min(...values)-2)/5)*5,hi=Math.ceil((Math.max(...values)+2)/5)*5,from=points[0],to=points.at(-1),span=Math.max(1,diff(to,from)),X=d=>45+diff(d,from)/span*265,Y=v=>137-(v-lo)/(hi-lo)*114;
return '<svg class="chart" viewBox="0 0 330 160" role="img" aria-label="Weight trend from '+h(values[0])+' to '+h(values.at(-1))+' pounds">'+Array.from({length:4},(_,i)=>{const v=lo+(hi-lo)*i/3,y=Y(v);return '<line x1="45" y1="'+y+'" x2="310" y2="'+y+'" stroke="#3a3d3e" stroke-width="1"/><text x="39" y="'+(y+4)+'" font-size="10" text-anchor="end" fill="#a8aaac">'+Math.round(v)+'</text>'}).join('')+'<polyline points="'+points.map((d,i)=>X(d)+','+Y(values[i])).join(' ')+'" stroke="#dedede" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" fill="none"/>'+points.map((d,i)=>'<circle cx="'+X(d)+'" cy="'+Y(values[i])+'" r="3" fill="#dedede"><title>'+d+': '+values[i]+' lb</title></circle>').join('')+'<text x="45" y="154" font-size="10" fill="#aaa">'+h(fmt(from,{month:'short',day:'numeric'}))+'</text><text x="310" y="154" font-size="10" text-anchor="end" fill="#aaa">'+h(fmt(to,{month:'short',day:'numeric'}))+'</text></svg>';
}
function performanceSummary(m){
  const dates=checkedSessions(m), sessions=dates.length, strength=dates.filter(d=>['A','B'].includes(type(d))).length;
  const cardio=Object.keys(state.days).filter(d=>d.startsWith(m)).reduce((n,d)=>n+(Number(existing(d).minutes)||0),0);
  const completedSets=dates.reduce((n,d)=>n+Object.values(existing(d).exercises||{}).reduce((a,rows)=>a+rows.filter(r=>r.done).length,0),0);
  const lifts={};
  for(const d of Object.keys(state.days).sort()){
    if(!d.startsWith(m))continue;
    for(const [t,ss] of Object.entries(state.days[d].sessions||{})){
      for(const ex of TYPES[t]?.ex||[]){
        if(['pullup','carry','plank','kneeraise'].includes(ex.id))continue;
        const list=ss.exercises?.[ex.id]||[];
        for(const r of list){
          if(!r.done||r.weight===''||r.weight==null||Number(r.reps)<=0||!Number.isFinite(Number(r.weight)))continue;
          const w=Number(r.weight),old=lifts[ex.id];
          if(!old||w>old.weight||w===old.weight&&Number(r.reps)>old.reps)lifts[ex.id]={name:ex.name,weight:w,reps:Number(r.reps),day:d};
        }
      }
    }
  }
  const rows=Object.values(lifts);
  const ratings=Object.keys(state.days).filter(d=>d.startsWith(m)).flatMap(d=>Object.values(existing(d).ratings||{}).filter(validRating));
  const avg=ratings.length?(ratings.reduce((a,b)=>a+b,0)/ratings.length).toFixed(1)+'/5':'—';
  return '<section class="card"><div class="card-title"><h2>Training statistics</h2><span class="tag">'+h(monthTitle(m))+'</span></div><div class="stats performance-stats">'+stat('SESSIONS',sessions,'Completed')+stat('STRENGTH',strength,'Workouts')+stat('CARDIO',Math.round(cardio),'Minutes')+'</div><div class="benchmark-row"><span>Completed working sets</span><strong>'+completedSets+'</strong></div><div class="benchmark-row"><span>Average exercise difficulty · '+ratings.length+' rated</span><strong>'+avg+'</strong></div><h3 class="section-gap">Heaviest logged sets</h3><p class="small muted">For completed sets with weight and reps entered. Dumbbell loads are per hand; compare like for like.</p>'+ (rows.length?rows.map(x=>'<div class="benchmark-row"><div><strong>'+h(x.name)+'</strong><span>'+h(fmt(x.day,{month:'short',day:'numeric'}))+'</span></div><div class="right"><strong>'+h(x.weight)+' lb × '+h(x.reps)+'</strong></div></div>').join(''):'<div class="empty">Log and check off weighted sets to see your lifts here.</div>')+'</section>';
}
function progress(){
const g=getGoal(progressMonth),current=state.metrics[selected]||{},wt=latestMetric('weight'),waist=latestMetric('waist'),pull=latestMetric('pullups'),base=Number(state.metrics[metricRecords().find(d=>state.metrics[d].weight!==''&&state.metrics[d].weight!=null)]?.weight??NaN),delta=wt&&Number.isFinite(base)?Number(wt.value)-base:null;
let recent=metricRecords().reverse().slice(0,12);
return '<div class="page-head"><div><div class="eyebrow">Measure what matters</div><h1>STATS</h1><p class="subtitle">Train for performance, not just the scale.</p></div></div><div class="stats">'+stat('WEIGHT CHANGE',delta===null?'—':(delta>0?'+':'')+Math.round(delta*10)/10+' lb','Since first check-in')+stat('WAIST',waist?h(waist.value)+' in':'—','Latest measurement')+stat('PULL-UPS',pull?h(pull.value):'—','Latest strict test')+'</div>'+
performanceSummary(progressMonth)+section('Weight trend',weightChart()+'<div class="small muted">Weight can fluctuate. Review the overall trend alongside strength and waist measurements.</div>')+
'<section class="card goal-card"><div class="calendar-head">'+btn('‹','goal-prev','ghost')+'<h2>'+h(monthTitle(progressMonth))+'</h2>'+btn('›','goal-next','ghost')+'</div><div class="eyebrow">Monthly benchmark</div><h2>'+h(g.title)+'</h2><p>'+h(g.focus)+'</p>'+benchmark('Optional body weight goal',g.weight,latestMetric('weight',progressMonth)?.value??null,'lb','down')+benchmark('Strict pull-ups',g.pullups,latestMetric('pullups',progressMonth)?.value??null,'reps')+benchmark('Strength sessions',g.workouts,actualStrength(progressMonth),'sessions')+benchmark('Average cardio per week',g.cardio,actualCardio(progressMonth),'min')+
'<details><summary>Edit this month’s benchmarks</summary><p>These are adjustable guideposts, not deadlines or requirements. Leave a goal blank if not relevant.</p><div class="form-grid">'+[['weight','Weight (lb)'],['pullups','Pull-ups'],['workouts','Strength sessions'],['cardio','Cardio min / week']].map(([id,label])=>'<label class="field-wrap"><span class="field-label">'+label+'</span>'+num('goal-'+id,g[id],'Optional')+'</label>').join('')+'</div><label class="field-wrap section-gap"><span class="field-label">Focus for this month</span><textarea data-field="goal-focus" placeholder="Your goal…">'+h(g.focus)+'</textarea></label>'+btn('Save benchmarks','save-goals','primary full section-gap')+'</details></section>'+
'<section class="card"><div class="card-title"><h2>Record a check-in</h2></div><label class="field-wrap"><span class="field-label">Check-in date</span><input type="date" id="checkinDate" value="'+selected+'"></label><div class="form-grid section-gap">'+fields.map(([id,label,ph])=>'<label class="field-wrap"><span class="field-label">'+label+'</span>'+num('metric-'+id,current[id],ph)+'</label>').join('')+'</div>'+btn('Save check-in','save-checkin','primary full section-gap')+'<p class="small muted">Measure under similar conditions. Test maximum reps occasionally, only when rested and comfortable.</p></section>'+
section('Check-in history',recent.length?'<div class="month-list">'+recent.map(d=>{const r=state.metrics[d];return '<button class="history-row" data-action="edit-checkin" data-value="'+d+'"><div><strong>'+h(fmt(d,{month:'short',day:'numeric',year:'numeric'}))+'</strong><small>'+fields.filter(([id])=>r[id]!==''&&r[id]!=null).map(([id,l])=>h(l)+': '+h(r[id])).join(' · ')+'</small></div><span class="muted">Edit</span></button>'}).join('')+'</div>':'<div class="empty">No check-ins yet.</div>');
}
function program(){
return '<div class="page-head"><div><div class="eyebrow">The long game</div><h1>PROGRAM</h1><p class="subtitle">A repeatable plan. No finish line.</p></div></div>'+
section('Weekly training split','<div class="plan-list">'+[['Monday','Strength A / B'],['Tuesday','Peloton bike + mobility'],['Wednesday','Strength B / A'],['Thursday','Incline treadmill + mobility'],['Friday','Strength A / B'],['Saturday','Endurance ride or walk + mobility'],['Sunday','Recovery & mobility']].map(([d,n])=>'<div class="plan-row"><span>'+d+'</span><strong>'+n+'</strong></div>').join('')+'</div><p class="small muted">Alternate A/B/A and B/A/B every week. Change any date’s workout from Training if your schedule shifts.</p>')+
section('Strength progression','<details><summary>Weeks 1–2 · Ease in</summary><p>Two working sets per exercise. Practice form and use a load that leaves 2–3 good repetitions in reserve. Warm up before working sets.</p></details><details><summary>Weeks 3–18 · Build steadily</summary><p>Increase to the planned working sets when recovery allows. When you can complete every target rep with good form, use the smallest available increase. If you feel under-recovered, reduce load or volume.</p></details><details><summary>Pull-up progression</summary><ul><li>Weeks 1–4: dead hangs, scapular pull-ups, assisted pull-ups and pulldowns.</li><li>Weeks 5–8: reduce assistance when ready. Add controlled negatives if comfortable.</li><li>Weeks 9–12: attempt a strict rep when fresh, continue assistance as needed.</li><li>Weeks 13+: accumulate quality reps. Aim for five consecutive reps if ready.</li></ul></details><details><summary>Beyond May · Maintain & build</summary><p>Keep the A/B cycle rolling indefinitely. Set new benchmarks each month. Take lighter weeks whenever fatigue builds. Consistency, recovery and quality reps matter more than aggressive progression.</p></details><div class="notice">This is a general training plan, not medical treatment. If you have a medical condition or take prescribed medication, discuss changes in exercise intensity with your clinician. Stop for chest pain, faintness, or unusual shortness of breath; seek medical help if necessary.</div>')+
section('Program settings',suggestionSettings()+'<label class="field-wrap"><span class="field-label">Program start date (rotation anchor)</span><input type="date" id="startDate" value="'+state.start+'"></label><p class="small muted">Changing the start date changes the suggested A/B rotation for dates without a saved workout. Historical sessions retain their workout types.</p>'+btn('Save start date','save-start','primary')+'<p class="small muted">Current program: '+h(fmt(state.start,{month:'long',day:'numeric',year:'numeric'}))+' onward.</p>')+
section('Your data & backups','<p class="small muted">All entries autosave in this browser’s local storage. Nothing you type is sent to a fitness server. Data does not automatically sync between devices and can be lost if browser data is cleared. Export regular backups; import them to restore your log.</p><div class="buttons">'+btn('Export backup','export-json','primary')+btn('Import backup','import-json')+btn('Export CSV','export-csv')+'</div><p class="small muted">For iPhone: open the published app in Safari, use Share, then Add to Home Screen. Keep using the same installed app/browser and back it up before changing devices.</p>');
}
function render(){
$('#todayLabel').textContent=fmt(today(),{weekday:'short',month:'short',day:'numeric'});
document.querySelectorAll('[data-tab]').forEach(b=>{b.classList.toggle('active',b.dataset.tab===tab);b.setAttribute('aria-current',b.dataset.tab===tab?'page':'false')});
$('#app').innerHTML=({training,calendar,progress,plan:program})[tab]();
}
function updateSessionField(field,value){const s=session(selected,type(selected),true);s[field]=value;save(false)}
function preserveHistorical(){for(const [d,day] of Object.entries(state.days))if(!day.override&&Object.keys(day.sessions||{}).length)day.override=type(d)}
document.addEventListener('click',ev=>{
const b=ev.target.closest('button');if(!b)return;
if(b.dataset.tab){nav(b.dataset.tab);return}
const a=b.dataset.action,v=b.dataset.value;if(!a)return;
if(a==='goto')selectDate(v);
else if(a==='day-prev')selectDate(add(selected,-1));
else if(a==='day-next')selectDate(add(selected,1));
else if(a==='day-today')selectDate(today());
else if(a==='toggle-complete'){const s=session(selected,type(selected),true);s.complete=!s.complete;save(false);render();toast(s.complete?'Session marked complete.':'Session reopened.')}
else if(a==='set-intensity'){if(!Object.hasOwn(MODES,v))return;(state.settings??={}).intensity=v;save(false);render();toast('Progression mode: '+MODES[v].label)}
else if(a==='rate-exercise'){const [id,raw]=v.split(':');const rating=Number(raw);if(!TYPES[type(selected)].ex?.some(x=>x.id===id)||!validRating(rating))return;const ss=session(selected,type(selected),true);ss.ratings??={};if(ss.ratings[id]===rating)delete ss.ratings[id];else ss.ratings[id]=rating;save(false);render()}
else if(a==='reset-type'){if(state.days[selected])state.days[selected].override=planned(selected);save(false);render()}
else if(a==='add-set'||a==='remove-set'){const ex=TYPES[type(selected)].ex?.find(x=>x.id===v);if(!ex)return;const n=rowCount(selected,ex);if(a==='add-set'&&n<12)setEntry(selected,v,n);else if(a==='remove-set'){const row=existing(selected).exercises?.[v];if(row?.length&&(!row.at(-1)||!Object.values(row.at(-1)).some(x=>x!==''&&x!==false&&x!=null)||confirm('Remove the last logged set?'))){row.pop();}}save(false);render()}
else if(a==='cal-prev'||a==='cal-next'||a==='cal-now'){calMonth=a==='cal-now'?month(today()):moveMonth(calMonth,a==='cal-prev'?-1:1);render()}
else if(a==='goal-prev'||a==='goal-next'){progressMonth=moveMonth(progressMonth,a==='goal-prev'?-1:1);render()}
else if(a==='save-goals'){save(false);render();toast('Benchmarks saved.')}
else if(a==='save-checkin'){save(false);render();toast('Check-in saved.')}
else if(a==='edit-checkin'){selected=v;nav('progress')}
else if(a==='save-start'){const val=$('#startDate').value;if(!validDate(val)){toast('Choose a valid start date.');return}preserveHistorical();state.start=val;save(false);render();toast('Program start updated.')}
else if(a==='export-json')download('Conquer-backup-'+today()+'.json',JSON.stringify(state,null,2),'application/json')
else if(a==='export-csv')exportCSV()
else if(a==='import-json')$('#importFile').click()
});
document.addEventListener('input',ev=>{
const el=ev.target,f=el.dataset.field;if(!f||el.type==='checkbox')return;
if(el.type==='number'&&el.value!==''&&(!Number.isFinite(+el.value)||+el.value<0||f==='rpe'&&+el.value>10)){return}
const value=el.type==='number'?(el.value===''?'':Number(el.value)):el.value;
if(f==='reps'||f==='weight'){setEntry(selected,el.dataset.ex,+el.dataset.set)[f]=value;save(false)}
else if(f.startsWith('metric-')){(state.metrics[selected]??={})[f.slice(7)]=value;save(false)}
else if(f.startsWith('goal-')){(state.goals[progressMonth]??={})[f.slice(5)]=value;save(false)}
else updateSessionField(f,value)
});
document.addEventListener('change',ev=>{
const el=ev.target,f=el.dataset.field;if(el.id==='selectDate'){selectDate(el.value);return}
if(el.id==='checkinDate'){if(validDate(el.value)){selected=el.value;render()}return}
if(el.id==='workoutType'){if(Object.hasOwn(TYPES,el.value)){(state.days[selected]??={sessions:{}}).override=el.value;save(false);render()}return}
if((f==='reps'||f==='weight')&&el.type==='number'){const ss=existing(selected);if(validRating(ss.ratings?.[el.dataset.ex])){const ex=TYPES[type(selected)].ex?.find(x=>x.id===el.dataset.ex);if(ex){const panel=el.closest('.exercise');const existingRatings=panel?.querySelector('.rating-panel');if(existingRatings){let ending=existingRatings.nextElementSibling;if(ending?.classList.contains('coach-tip')||ending?.classList.contains('coach-unavailable'))ending.remove();const hist=exerciseHistory(selected,ex.id,true);const rec=hist[0]?.date===selected?nextSuggestion(ex,hist):null;existingRatings.insertAdjacentHTML('afterend',rec?suggestionMarkup(ex,rec,'Next-session suggestion'):'<div class="small muted coach-unavailable">Log actual reps/load and check off working sets to receive a suggestion.</div>');}}}return}
if(el.type!=='checkbox'||!f)return;
if(f==='exercise'){const ex=TYPES[type(selected)].ex?.find(x=>x.id===el.dataset.ex);if(ex)checkAll(selected,ex);return}
if(f==='setdone'){setEntry(selected,el.dataset.ex,+el.dataset.set).done=el.checked;save(false);render();return}
if(f==='mob'){const s=session(selected,type(selected),true);(s.mob??={})[el.dataset.mob]=el.checked;save(false);render();return}
if(f==='sauna'){updateSessionField('sauna',el.checked)}
});
function download(name,data,mime){let u=URL.createObjectURL(new Blob([data],{type:mime})),a=document.createElement('a');a.href=u;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),1500);toast('Export prepared.')}
function exportCSV(){
 const header=['Date','Session','Completed','Exercise','Set','Reps/seconds','Weight or assistance (lb)','Set complete','Difficulty (1–5)','Cardio minutes','Distance mi','Avg HR','Effort','Notes','Weight lb','Waist in','Pull-ups','Push-ups','Hang seconds','Resting HR','Mobility movements completed','Sauna'];
 const cells=[header],row=(columns={})=>{const r=Array(header.length).fill('');for(const [i,v] of Object.entries(columns))r[+i]=v??'';cells.push(r)};
 for(const d of Object.keys(state.days).sort()){
   for(const [t,s] of Object.entries(state.days[d].sessions||{})){
     const base={0:d,1:TYPES[t]?.name||t,2:!!s.complete};
     row({...base,9:s.minutes,10:s.distance,11:s.hr,12:s.rpe,13:s.notes,20:Object.keys(s.mob||{}).filter(k=>s.mob[k]).map(k=>MOB.find(x=>x[0]===k)?.[1]||k).join('; '),21:s.sauna?'Yes':''});
     const ids=new Set([...Object.keys(s.exercises||{}),...Object.keys(s.ratings||{})]);
     for(const ex of ids){
       const common={...base,3:(TYPES[t]?.ex||[]).find(x=>x.id===ex)?.name||ex,8:s.ratings?.[ex]};
       const entries=s.exercises?.[ex]||[];
       if(!entries.length)row(common);
       for(const [i,r] of entries.entries())row({...common,4:i+1,5:r.reps,6:r.weight,7:!!r.done});
     }
   }
 }
 for(const d of metricRecords()){
   const r=state.metrics[d];row({0:d,1:'Check-in',14:r.weight,15:r.waist,16:r.pullups,17:r.pushups,18:r.hang,19:r.resthr});
 }
 const safe=x=>{let s=String(x??'');if(/^[=+@-]/.test(s))s="'"+s;return '"'+s.replaceAll('"','""')+'"'};
 download('Conquer-log-'+today()+'.csv',cells.map(r=>r.map(safe).join(',')).join('\r\n'),'text/csv;charset=utf-8');
}
function validBackup(p){if(!p||p.version!==1||!validDate(p.start)||!plain(p.days)||!plain(p.metrics)||!plain(p.goals)||p.settings!==undefined&&(!plain(p.settings)||p.settings.intensity!==undefined&&!Object.hasOwn(MODES,p.settings.intensity)))return false;for(const [d,b] of Object.entries(p.days)){if(!validDate(d)||!plain(b)||!plain(b.sessions)||b.override&&!Object.hasOwn(TYPES,b.override))return false;for(const [t,s] of Object.entries(b.sessions)){if(!Object.hasOwn(TYPES,t)||!plain(s)||s.exercises&&!plain(s.exercises)||s.mob&&!plain(s.mob)||s.ratings!==undefined&&(!plain(s.ratings)||Object.entries(s.ratings).some(([id,r])=>!TYPES[t].ex?.some(x=>x.id===id)||!validRating(r))))return false;for(const rows of Object.values(s.exercises||{}))if(!Array.isArray(rows)||rows.length>12||rows.some(r=>!plain(r)))return false}}for(const [d,m] of Object.entries(p.metrics)){if(!validDate(d)||!plain(m)||Object.values(m).some(v=>typeof v!=='number'&&typeof v!=='string'))return false}for(const [m,g] of Object.entries(p.goals)){if(!/^\d{4}-\d{2}$/.test(m)||!plain(g)||Object.values(g).some(v=>typeof v!=='number'&&typeof v!=='string'))return false}return true}
function plain(x){return !!x&&typeof x==='object'&&!Array.isArray(x)}
$('#importFile').addEventListener('change',async ev=>{const f=ev.target.files[0];ev.target.value='';if(!f)return;try{const p=JSON.parse(await f.text());if(!validBackup(p))throw Error('Invalid backup');if(!confirm('Replace this device’s current training log with this backup? Export your current data first if needed.'))return;state=p;save(false);render();toast('Backup restored.')}catch{toast('Could not import: choose a valid CONQUER backup.')}});
render();
