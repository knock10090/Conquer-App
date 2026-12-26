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
const defaultState=()=>({version:1,start:'2026-12-28',days:{},metrics:{},goals:{},hydration:{},clothing:{},nutrition:{},medications:{},medDetails:{},settings:{intensity:'medium',waterTarget:128}});
let state=defaultState(),storageOK=true;
try{const saved=localStorage.getItem(KEY);if(saved){const p=JSON.parse(saved);if(p.version===1&&p.days&&p.metrics&&p.goals&&validDate(p.start))state=p;}}catch{storageOK=false}
function save(silent=true){try{localStorage.setItem(KEY,JSON.stringify(state));storageOK=true;return true}catch{storageOK=false;if(!silent)toast('Could not save on this device. Export a backup now.');return false}}
let toastTimer;
function toast(s){const t=$('#toast');t.textContent=s;t.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.classList.remove('show'),2400)}
let tab='training',selected=today(),calMonth=month(selected),progressMonth=month(selected),waterDate=today();
const e=(id,name,sets,target,unit='Reps',weight='Weight (lb)')=>({id,name,sets,target,unit,weight});
const A=[e('squat','Goblet or barbell squat',3,'8 reps'),e('bench','Bench press',3,'8–10 reps'),e('pulldown','Lat pulldown',3,'10 reps'),e('rdl','Romanian deadlift',3,'10 reps'),e('pullup','Pull-ups (strict / assisted)',3,'5 reps','Reps','Assist (lb)'),e('carry','Farmer’s carry',3,'40 sec','Seconds','Weight (lb)'),e('plank','Plank',3,'30 sec','Seconds','Added (lb)')];
const B=[e('deadlift','Trap bar or conventional deadlift',3,'5 reps'),e('shoulder','Dumbbell shoulder press',3,'10 reps'),e('row','Seated cable row',3,'10 reps'),e('split','Bulgarian split squat',3,'8 reps / side','Reps / side','Weight (lb)'),e('pullup','Pull-ups (strict / assisted)',3,'5 reps','Reps','Assist (lb)'),e('curl','Dumbbell curls',2,'12 reps'),e('kneeraise','Hanging knee raises',3,'10 reps','Reps','Added (lb)')];
// Keep the original A/B definitions for older logs and imported backups.
const body=(id,name,target,unit='Reps')=>({...e(id,name,2,target,unit,''),body:true});
const SA=[e('barbellSquat','Barbell squat',3,'10 reps'),e('bench','Barbell bench press',3,'8–10 reps'),e('pulldown','Lat pulldown',3,'10 reps'),e('rdl','Romanian deadlift',3,'10 reps'),e('pullup','Pull-ups (strict / assisted)',3,'5 reps','Reps','Assist (lb)'),e('plank','Plank',3,'30 sec','Seconds','Added (lb)')];
const SB=[e('trapDeadlift','Trap bar deadlift',3,'6–8 reps'),e('shoulder','Dumbbell shoulder press',3,'10 reps'),e('row','Seated cable row',3,'10 reps'),e('split','Bulgarian split squat',3,'8 reps / side','Reps / side','Weight (lb)'),e('pullup','Pull-ups (strict / assisted)',3,'5 reps','Reps','Assist (lb)'),e('curl','Dumbbell bicep curls',3,'12 reps')];
const SC=[e('inclineDB','Incline dumbbell bench press',3,'10 reps'),e('gobletSquat','Goblet squat',3,'10 reps'),e('oneArmRow','Single-arm dumbbell row',3,'10 reps / side','Reps / side'),e('hipThrust','Barbell hip thrust',3,'10 reps'),e('pullup','Pull-ups (strict / assisted)',3,'5 reps','Reps','Assist (lb)'),e('carry','Farmer’s carry',3,'45 sec','Seconds','Weight (lb)')];
const CA=[body('pushup','Push-ups (incline if needed)','10–15 reps'),body('bwSquat','Bodyweight squats','15 reps'),body('climber','Mountain climbers','20 reps total'),body('reverseLunge','Reverse lunges','10 reps / side','Reps / side'),body('jack','Jumping jacks or step jacks','25 reps'),body('deadBug','Dead bugs','10 reps / side','Reps / side'),body('circuitPlank','Plank','30 sec','Seconds')];
const CB=[body('burpee','Modified burpees (no jump)','8 reps'),body('pushup','Push-ups (incline if needed)','10–15 reps'),body('stepup','Alternating step-ups','20 reps total'),body('climber','Mountain climbers','20 reps total'),body('flutter','Flutter kicks','20 reps total'),body('birdDog','Bird dogs','10 reps / side','Reps / side'),body('sidePlank','Side plank','20 sec / side','Seconds')];
const MOB=[
['catcow','Cat–cow','8–10 slow reps','Move gently through spinal flexion and extension.'],
['openbook','Open-book rotation','6 / side','Side-lying, rotate upper back; keep knees stacked.'],
['hipflexor','Half-kneeling hip flexor stretch','30 sec / side','Tuck pelvis gently, shift forward without arching.'],
['hamstring','Supine hamstring stretch','30 sec / side','Use a strap or towel; keep your knee soft.'],
['calf','Wall calf stretch','30 sec / side','Keep heel down and back knee comfortable.'],
['pec','Doorway chest stretch','30 sec / side','Step gently forward; keep shoulders relaxed.'],
['ankle','Ankle rocks','10 / side','Knee moves forward over toes with heel down.'],
['glute','Figure-four stretch','30 sec / side','Lie on your back and draw the legs toward you.'],
['wallslide','Shoulder wall slides','8–10 slow reps','Keep shoulders relaxed and work in a comfortable range.'],
['deadhang','Gentle dead hang (optional)','10–20 sec','Keep feet supported as needed; skip if shoulder discomfort.']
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
const block=(id,device,label,mins,desc)=>({id,device,label,mins,desc});
const bike=(id,label,mins,desc)=>block(id,'bike',label,mins,desc);
const tread=(id,label,mins,desc)=>block(id,'tread',label,mins,desc);
const easyBike=bike('warmup','Warm-up',10,'Easy spin');
const easyTread=tread('warmup','Warm-up',10,'Comfortable walk');
const finishTread=tread('finisher','Finisher',10,'Comfortable incline walk');
const finishBike=bike('finisher','Finisher',10,'Easy to moderate resistance');
Object.assign(TYPES,{
 strengthA:{name:'Strength A',short:'Lift A',desc:'Full body · foundation & upper-body strength',mins:60,ex:SA,strength:true,before:[easyBike],after:[finishTread]},
 strengthB:{name:'Strength B',short:'Lift B',desc:'Full body · posterior chain & pulling strength',mins:60,ex:SB,strength:true,before:[easyTread],after:[finishBike]},
 strengthC:{name:'Strength C',short:'Lift C',desc:'Full body · functional strength & athletic conditioning',mins:60,ex:SC,strength:true,before:[easyBike],after:[finishTread]},
 militaryBike:{name:'Military calisthenics + Bike',short:'PT Bike',desc:'Endurance ride + bodyweight circuit',mins:45,ex:CA,circuit:true,before:[bike('main','Endurance ride',20,'Conversational pace')]},
 militaryTread:{name:'Military calisthenics + Tread',short:'PT Tread',desc:'Power walk or incline walk + bodyweight circuit',mins:45,ex:CB,circuit:true,before:[tread('main','Power / incline walk',20,'Comfortable pace and incline')]},
 enduranceMix:{name:'Endurance conditioning',short:'Cardio',desc:'Bike + Tread · optional light calisthenics',mins:40,ex:CA,circuit:true,optionalCircuit:true,before:[bike('bike','Endurance ride',20,'Easy to moderate'),tread('tread','Endurance walk',20,'Easy to moderate')]}
});
const SCHEDULE=['strengthA','militaryBike','strengthB','militaryTread','strengthC','enduranceMix','mobility'];
const LEGACY=['A','B','bike','tread','endurance'];
const isStrength=t=>!!TYPES[t]?.strength||t==='A'||t==='B';
const plannedBlocks=p=>[...(p.before||[]),...(p.after||[])];
function weekN(d){return Math.max(0,Math.floor(diff(monday(d),monday(state.start))/7))}
function planned(d){return SCHEDULE[(parse(d).getDay()+6)%7]}
function type(d){const x=state.days[d];return Object.hasOwn(TYPES,x?.override)?x.override:Object.keys(x?.sessions||{}).find(t=>Object.hasOwn(TYPES,t))||planned(d)}
function session(d,t=type(d),create=false){if(!create)return state.days[d]?.sessions?.[t]||{};const day=state.days[d]??=( {sessions:{}} );day.override??=t;day.sessions??={};return day.sessions[t]??={exercises:{},mob:{}}}
function existing(d){return session(d)}
function complete(d){return !!existing(d).complete}
function plannedSets(d,ex,t=type(d),ss=session(d,t)){
 if(TYPES[t]?.circuit)return TYPES[t].optionalCircuit?1:ss.circuitRounds===3?3:2;
 return weekN(d)<2?Math.min(2,ex.sets):ex.sets;
}
function rowCount(d,ex){return Math.max(1,Math.min(12,Math.max(existing(d).exercises?.[ex.id]?.length||0,plannedSets(d,ex))))}
function activeExercises(p,s){return p.optionalCircuit&&!s.circuitEnabled?[]:p.ex||[]}
function cardioRecords(s){return s?.cardioBlocks||{}}
function cardioMinutes(s){return (Number(s?.minutes)||0)+Object.values(cardioRecords(s)).reduce((n,r)=>n+(Number(r.minutes)||0),0)}
function cardioField(d,id,field,value){const t=type(d);if(!plannedBlocks(TYPES[t]).some(b=>b.id===id))return;const s=session(d,t,true);const r=(s.cardioBlocks??={})[id]??={};r[field]=value;save(false)}

function setEntry(d,ex,i){const ss=session(d,type(d),true);ss.exercises??={};const arr=ss.exercises[ex]??=[];while(arr.length<=i)arr.push({});return arr[i]??=( {})}
function setCount(d,ex){return Array.from({length:rowCount(d,ex)},(_,i)=>!!existing(d).exercises?.[ex.id]?.[i]?.done).filter(Boolean).length}
function checkAll(d,ex){const n=rowCount(d,ex);const now=setCount(d,ex)!==n;for(let i=0;i<n;i++)setEntry(d,ex.id,i).done=now;save(false);render()}
function metricRecords(filter=''){return Object.keys(state.metrics).filter(x=>x.startsWith(filter)&&Object.values(state.metrics[x]||{}).some(v=>v!==''&&v!=null)).sort()}
function latestMetric(field,filter=''){const x=metricRecords(filter).filter(d=>state.metrics[d][field]!==''&&state.metrics[d][field]!=null).at(-1);return x?{date:x,value:state.metrics[x][field]}:null}
function weeklyDates(d){const start=monday(d);return Array.from({length:7},(_,i)=>add(start,i))}
function monthDates(m){const first=m+'-01';const start=monday(first);return Array.from({length:42},(_,i)=>add(start,i))}
function checkedSessions(filter=''){return Object.keys(state.days).filter(d=>d.startsWith(filter)&&complete(d)).sort()}
function hasData(d){const x=existing(d);return !!(x.complete||x.notes||Object.values(x.ratings||{}).some(validRating)||x.minutes||x.distance||x.rpe||Object.values(cardioRecords(x)).some(r=>r.done||Object.values(r).some(v=>v!==''&&v!==false&&v!=null))||x.sauna||x.mob&&Object.values(x.mob).some(Boolean)||x.exercises&&Object.values(x.exercises).some(rows=>Array.isArray(rows)&&rows.some(s=>s.done||s.reps!==''&&s.reps!=null||s.weight!==''&&s.weight!=null)))}
function phase(d){const n=weekN(d)+1;return n<=4?'Foundation':n<=8?'Strength & conditioning':n<=12?'Athletic development':n<=18?'Refinement':'Maintain & build'}
function previous(d,id){const ds=Object.keys(state.days).filter(x=>x<d).sort().reverse();for(const date of ds){for(const ss of Object.values(state.days[date]?.sessions||{})){const list=ss.exercises?.[id];if(Array.isArray(list)){let sets=list.filter(s=>s.weight!==''&&s.weight!=null||s.reps!==''&&s.reps!=null);if(sets.length&&id==='pullup')return fmt(date,{month:'short',day:'numeric'})+': '+sets.map(r=>(r.reps??'—')+' reps · '+pullLabel(r)).join(', ');if(sets.length)return fmt(date,{month:'short',day:'numeric'})+': '+sets.map(s=>[s.weight!==''&&s.weight!=null?s.weight+' lb':null,s.reps!==''&&s.reps!=null?s.reps:null].filter(v=>v!=null).join(' × ')).join(', ');}}}return ''}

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
    // Saturday is intentionally light, not a progression benchmark for the weekday circuit.
    if(!ss||TYPES[t]?.optionalCircuit)continue;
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
  const isBody=ex.body||['plank','kneeraise'].includes(ex.id),assist=ex.id==='pullup';
  const performed=rec.rows.filter(r=>r.done&&finiteEntry(r.reps)&&Number(r.reps)>0&&(finiteEntry(r.weight)||isBody));
  if(!performed.length)return null;
  const loads=performed.map(r=>finiteEntry(r.weight)?Number(r.weight):0);
  const load=assist?Math.max(...loads):Math.min(...loads);
  const reps=Math.floor(Math.min(...performed.map(r=>Number(r.reps))));
  const expectedSets=plannedSets(rec.date,ex,rec.type);
  const all=performed.length>=expectedSets&&performed.length===rec.rows.length&&rec.rows.every(r=>r.done);
  return {load,reps,all,uniform:loads.every(x=>x===load),rating:rec.rating,date:rec.date,assist,isBody};
}
function nextSuggestion(ex,history,intensity=mode()){
  if(ex.id==='pullup')return nextPullupSuggestion(ex,history,intensity);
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
  const load=rec.assistanceLabel??(rec.assist?(rec.load===0?'Body weight (no assistance)':rec.load+' lb assistance'):rec.load===0?(rec.isBody?'Body weight':'No added load / same setup'):rec.load+' lb');
  const effort=rec.reps+(rec.seconds?(ex.target.includes('/ side')?' sec / side':' sec'):ex.unit==='Reps / side'?' reps / side':' reps');
  const glyph=rec.kind==='increase'?'↗':rec.kind==='reduce'?'↘':'→';
  return '<div class="coach-tip '+rec.kind+'"><div class="coach-head"><span>'+h(heading)+'</span><span class="coach-mode">'+h(MODES[mode()].label)+'</span></div><strong>'+glyph+' '+h(load)+' × '+h(effort)+'</strong><div class="coach-meta">Per set / round · Based on '+h(fmt(rec.date,{month:'short',day:'numeric'}))+(validRating(rec.rating)?' · Difficulty '+rec.rating+'/5':' · Unrated')+'</div><p>'+h(rec.reason)+'</p></div>';
}
function ratingMarkup(d,ex){
 const r=existing(d).ratings?.[ex.id],valid=validRating(r);
 const row='<div class="rating-panel"><div class="rating-head"><span>Exercise difficulty</span><strong>'+ (valid?r+'/5 · '+RATING_LABELS[r-1]:'Not rated')+'</strong></div><div class="rating-options" role="group" aria-label="'+h(ex.name+' difficulty, 1 to 5')+'">'+RATING_LABELS.map((name,i)=>'<button type="button" class="rating-button '+(r===i+1?'chosen':'')+'" aria-pressed="'+(r===i+1)+'" aria-label="'+(i+1)+' — '+h(name)+'" title="'+h(RATING_NOTES[i])+'" data-action="rate-exercise" data-value="'+ex.id+':'+(i+1)+'">'+(i+1)+'</button>').join('')+'</div><div class="rating-caption"><span>Very easy</span><span>Too hard</span></div><div class="small muted">'+(valid?h(RATING_NOTES[r-1]):'Rate how the working sets felt after you finish.')+'</div></div>';
 if(TYPES[type(d)]?.optionalCircuit)return row+'<p class="small muted">Optional recovery circuit: keep effort light; no progression target today.</p>';
 const history=exerciseHistory(d,ex.id,true);
 const rec=valid&&history[0]?.date===d?nextSuggestion(ex,history):null;
 return row+(rec?suggestionMarkup(ex,rec,'Next-session suggestion'):valid?'<div class="small muted coach-unavailable">Log actual reps/time (load where applicable) and check off sets to receive a suggestion.</div>':'');
}
function suggestionSettings(){
 return '<div class="settings-row"><h3>Progression intensity</h3><p class="small muted">Suggestions use your most recent completed sets and 1–5 difficulty rating. They never require a max attempt.</p><div class="mode-grid" role="group" aria-label="Progression intensity">'+Object.entries(MODES).map(([id,m])=>'<button type="button" class="mode-card '+(id===mode()?'chosen':'')+'" aria-pressed="'+(id===mode())+'" data-action="set-intensity" data-value="'+id+'"><strong>'+h(m.label)+(id===mode()?' ✓':'')+'</strong><span>'+h(m.description)+'</span></button>').join('')+'</div><p class="small muted">All modes recommend easing back when difficulty is 5, hold or scale back at 4, and only suggest small increases after comfortable completed sets. Use the nearest smaller available load and keep 2–3 reps in reserve. Stop if an exercise causes pain. These are optional targets, not instructions to train through fatigue.</p></div>';
}


const PULL_METHODS={strict:'Strict (unassisted)',band:'Band-assisted',machine:'Machine-assisted',other:'Other assisted'};
const BANDS={yellow:['Yellow','#ecd35f'],red:['Red','#e36565'],black:['Black','#111111'],purple:['Purple','#b785e5'],green:['Green','#73ce8a'],blue:['Blue','#73adf5'],orange:['Orange','#ea9855'],gray:['Gray','#a2a5a6'],white:['White','#f5f5f5'],pink:['Pink','#ef98c3'],other:['Other / multiple','#93979a']};
const FITS=['Very tight','Snug','Comfortable','Loose','Very loose'];
function pullMethod(r){
 if(Object.hasOwn(PULL_METHODS,r?.assistMethod))return r.assistMethod;
 return finiteEntry(r?.weight)&&Number(r.weight)>0?'legacy':'unknown';
}
function bandLabel(r){
 if(r?.band==='other'&&r.bandNote)return String(r.bandNote);
 return BANDS[r?.band]?.[0]||'Unspecified color';
}
function bandDot(r){const color=pullMethod(r)==='band'?BANDS[r?.band]?.[1]:null;return color?'<span class="band-dot" style="background:'+color+'" aria-hidden="true"></span>':''}
function pullLabel(r){
 const m=pullMethod(r);
 if(m==='strict')return 'Strict — no assistance';
 if(m==='band')return bandLabel(r)+' band · assisted';
 if(m==='machine')return finiteEntry(r.weight)?Number(r.weight)+' lb machine assist':'Machine-assisted';
 if(m==='other')return finiteEntry(r.weight)&&Number(r.weight)>0?Number(r.weight)+' lb other assistance':'Other assisted';
 if(m==='legacy')return Number(r.weight)+' lb assisted (legacy)';
 return 'Assistance not specified';
}
function pullSetup(r){const m=pullMethod(r);return m==='band'?'band:'+String(r.band||'')+':'+String(r.bandNote||''):m==='machine'||m==='legacy'?m+':'+(finiteEntry(r.weight)?Number(r.weight):''):m}
function pullSummary(rec,ex){
 if(!rec)return null;
 const rows=rec.rows.filter(r=>r.done&&finiteEntry(r.reps)&&Number(r.reps)>0);
 if(!rows.length)return null;
 const first=rows[0],method=pullMethod(first),reps=Math.floor(Math.min(...rows.map(r=>Number(r.reps))));
 const uniform=rows.every(r=>pullSetup(r)===pullSetup(first)),all=rows.length>=(weekN(rec.date)<2?Math.min(ex.sets,2):ex.sets)&&rows.length===rec.rows.length&&rec.rows.every(r=>r.done);
 const identified=method!=='unknown'&&(method!=='band'||Object.hasOwn(BANDS,first.band)&&(first.band!=='other'||String(first.bandNote||'').trim()))&&(method!=='machine'||finiteEntry(first.weight));
 return {first,method,reps,all,uniform,identified,rating:rec.rating,date:rec.date};
}
function nextPullupSuggestion(ex,history,intensity=mode()){
 const m=MODES[intensity]||MODES.medium,last=pullSummary(history[0],ex);if(!last)return null;
 const previous=pullSummary(history[1],ex),{low,high}=targetRange(ex),rating=last.rating;
 let reps=last.reps,kind='hold',assistanceLabel=last.uniform?pullLabel(last.first):'Same assistance setup(s)',reason='Keep the same assistance and repeat controlled reps.';
 const numeric=last.method==='machine'||last.method==='legacy';let load=finiteEntry(last.first.weight)?Number(last.first.weight):0;
 if(rating===5){
   kind='reduce';reps=Math.max(1,Math.min(low,last.reps)-1);
   if(numeric&&load>0){load=Math.ceil((load+Math.max(1,load*.05))*2)/2;assistanceLabel=load+' lb assistance'}else assistanceLabel=last.method==='band'?'Use more band assistance':last.method==='strict'?'Use assistance if needed':'More assistance if needed';
   reason='Last sets were too hard. Use easier assistance or fewer reps; stop if form breaks.';
 }else if(rating===4){reps=Math.max(1,Math.min(low,last.reps));reason='Keep or increase assistance as needed. Do not force extra reps.'}
 else if(!validRating(rating)||!last.all||!last.uniform||!last.identified){
   reason=!validRating(rating)?'Rate the previous sets to unlock progression.':!last.identified?'Record the assistance method and band color or machine weight first.':!last.uniform?'Different assistance setups were used. Repeat comparable sets before progressing.':'Log and complete all working sets before progressing.';
   reps=Math.max(1,Math.min(last.reps,high));
 }else if(rating===3||rating>m.minRating){reps=Math.max(1,Math.min(last.reps,high+1));reason='Repeat until it feels easier with consistent form.'}
 else{
   const ready=previous?.all&&previous.uniform&&previous.identified&&validRating(previous.rating)&&previous.rating<=2&&previous.reps>=high+1&&last.reps>=high+1&&pullSetup(previous.first)===pullSetup(last.first)&&weekN(last.date)>=2;
   const inc=Math.floor(load*m.fraction*2)/2;
   if(numeric&&ready&&inc>=.5&&load>0){load=Math.max(0,load-inc);assistanceLabel=load+' lb assistance';reps=low;kind='increase';reason='Two comfortable sessions at the same assistance. Slightly reduce assistance only if the increment is available.'}
   else if(last.method==='band'&&ready){reps=low;kind='increase';assistanceLabel='Same band or slightly less assistance';reason='Two comfortable sessions at the same band. You may try a slightly lighter-assistance band from the same brand if ready; band colors are not standardized.'}
   else{
     const step=(intensity==='insane'||intensity==='hard'&&rating===1)?m.repStep:1;
     reps=Math.min(Math.max(high+2,last.reps),last.reps+step);
     if(reps>last.reps){kind='increase';reason='Keep the same assistance and add controlled reps only if comfortable.'}
   }
 }
 return {load,reps,kind,reason,rating,date:last.date,seconds:false,assist:true,assistanceLabel};
}
function pullupRow(r,i,meta){
 const method=pullMethod(r),selection=Object.hasOwn(PULL_METHODS,r.assistMethod)?r.assistMethod:'';
 let detail='';
 if(method==='band'){
   detail='<label class="field-wrap pull-band"><span class="field-label">Band color '+bandDot(r)+'</span><select data-field="pull-band" '+meta+' aria-label="Pull-up band color, set '+(i+1)+'"><option value="">Select color</option>'+Object.entries(BANDS).map(([k,v])=>'<option value="'+k+'" '+(r.band===k?'selected':'')+'>'+h(v[0])+'</option>').join('')+'</select></label>';
   if(r.band==='other')detail+='<label class="field-wrap pull-extra"><span class="field-label">Band description (optional)</span>'+input('text','pull-bandnote',r.bandNote,'Color / combined bands',meta+' maxlength="80"')+'</label>';
 }else if(method==='machine'||method==='other'||method==='legacy'){
   detail='<label class="field-wrap"><span class="field-label">Assistance (lb)'+(method==='other'?' · optional':'')+'</span>'+num('weight',r.weight,'—',meta+' aria-label="Pull-up assistance, set '+(i+1)+'"')+'</label>';
 }
 return '<div class="pullup-set"><div class="pullup-setline"><span class="set-label">Set '+(i+1)+'</span><label class="field-wrap"><span class="field-label">Reps</span>'+num('reps',r.reps,'—',meta+' aria-label="Pull-ups set '+(i+1)+' reps"')+'</label>'+check('setdone',r.done,'Complete pull-up set '+(i+1),meta)+'</div><div class="form-grid assist-grid"><label class="field-wrap"><span class="field-label">Pull-up type</span><select data-field="pull-method" '+meta+' aria-label="Pull-up type, set '+(i+1)+'"><option value="">'+(method==='legacy'?'Legacy assisted (lb)':'Choose type')+'</option>'+Object.entries(PULL_METHODS).map(([k,v])=>'<option value="'+k+'" '+(selection===k?'selected':'')+'>'+v+'</option>').join('')+'</select></label>'+detail+'</div></div>';
}
function pullupStats(m){
 const entries=[];
 for(const d of Object.keys(state.days).filter(x=>x.startsWith(m)).sort().reverse()){
   for(const [t,s] of Object.entries(state.days[d].sessions||{})){
     for(const [i,r] of (s.exercises?.pullup||[]).entries())if(r.done&&finiteEntry(r.reps)&&Number(r.reps)>0)entries.push({...r,date:d,i,method:pullMethod(r)});
   }
 }
 const strict=entries.filter(r=>r.method==='strict'),assisted=entries.filter(r=>['band','machine','other','legacy'].includes(r.method)),unknown=entries.filter(r=>r.method==='unknown');
 const best=strict.length?Math.max(...strict.map(r=>Number(r.reps))):null;
 const bestAssisted=assisted.length?assisted.reduce((a,b)=>Number(a.reps)>=Number(b.reps)?a:b):null;
 const total=rows=>rows.reduce((n,r)=>n+Number(r.reps),0);
 return section('Pull-up progress · '+h(monthTitle(m)),'<div class="stats performance-stats pull-stats">'+stat('BEST STRICT SET',best??'—','Unassisted reps')+stat('STRICT REPS',total(strict),'Completed sets')+stat('ASSISTED REPS',total(assisted),'Completed sets')+'</div>'+(bestAssisted?'<div class="benchmark-row"><div><span>Best assisted set this month</span><strong>'+bandDot(bestAssisted)+h(pullLabel(bestAssisted))+'</strong></div><div class="right"><strong>'+h(bestAssisted.reps)+' reps</strong></div></div>':'')+'<p class="small muted">Only sets explicitly marked strict count toward unassisted pull-up progress. Assisted reps are tracked separately.'+(unknown.length?' '+unknown.length+' older set(s) are unclassified; edit their pull-up type in Training.':'')+'</p>'+(entries.length?entries.slice(0,15).map(r=>'<button class="history-row pull-history" data-action="goto" data-value="'+r.date+'"><div><strong>'+bandDot(r)+h(pullLabel(r))+'</strong><small>'+h(fmt(r.date,{month:'short',day:'numeric'}))+' · Set '+(r.i+1)+'</small></div><strong>'+h(r.reps)+' reps</strong></button>').join(''):'<div class="empty">No completed pull-up sets logged this month.</div>'));
}
function bestStrictRecorded(m){
 const manual=metricRecords(m).filter(d=>finiteEntry(state.metrics[d]?.pullups)).map(d=>Number(state.metrics[d].pullups));
 const sets=Object.keys(state.days).filter(d=>d.startsWith(m)).flatMap(d=>Object.values(state.days[d].sessions||{}).flatMap(s=>(s.exercises?.pullup||[]).filter(r=>r.done&&pullMethod(r)==='strict'&&finiteEntry(r.reps)).map(r=>Number(r.reps))));
 const all=manual.concat(sets);return all.length?Math.max(...all):null;
}
function isMonday(d){return parse(d).getDay()===1}
function firstMonthlyMonday(m){
 const first=m+'-01',offset=(8-parse(first).getDay())%7;let d=add(first,offset);
 if(month(state.start)===m&&d<state.start){d=add(monday(state.start),isMonday(state.start)?0:7);if(month(d)!==m)d=state.start}
 return d;
}
function weightOn(d){const v=state.metrics[d]?.weight;return finiteEntry(v)&&Number(v)>0?Number(v):null}
function weighInCard(d){
 if(!isMonday(d))return '';
 const value=weightOn(d),clothesDue=d===firstMonthlyMonday(month(d));
 return '<section class="card weigh-card"><div class="card-title"><h2>Monday weigh-in</h2><span class="tag '+(value!==null?'weigh-done':'')+'">'+(value!==null?'✓ Recorded':'Weekly check-in')+'</span></div><p class="small muted">Record your morning weight under similar conditions each week.</p><div class="weigh-form"><label class="field-wrap"><span class="field-label">Body weight (lb)</span><input type="number" id="mondayWeight" value="'+h(value??'')+'" min="1" step="0.1" placeholder="Enter weight" inputmode="decimal"></label>'+btn('Save weigh-in','save-weighin','primary')+'</div>'+(clothesDue?'<div class="monthly-due"><div><strong>Monthly clothing fitment</strong><div class="small muted">'+(state.clothing?.[month(d)]?'✓ Recorded this month':'Check how the same clothing fits.')+'</div></div>'+btn('Open','goto-clothing','ghost')+'</div>':'')+'</section>';
}
function mondayHistory(){
 const ds=metricRecords().filter(d=>isMonday(d)&&weightOn(d)!==null).reverse().slice(0,10);
 return section('Monday weigh-ins',ds.length?ds.map(d=>'<button class="history-row" data-action="goto" data-value="'+d+'"><span>'+h(fmt(d,{weekday:'short',month:'short',day:'numeric',year:'numeric'}))+'</span><strong>'+weightOn(d)+' lb</strong></button>').join(''):'<div class="empty">Your weekly Monday weight will appear here.</div>');
}
function fitSelect(id,value,label){return '<label class="field-wrap"><span class="field-label">'+label+'</span><select id="'+id+'"><option value="">Select fit</option>'+FITS.map(f=>'<option value="'+h(f)+'" '+(value===f?'selected':'')+'>'+h(f)+'</option>').join('')+'</select></label>'}
function clothingCard(m){
 const r=state.clothing?.[m]||{},current=month(selected)===m?selected:month(today())===m?today():firstMonthlyMonday(m);
 const lastDay=moveMonth(m,1)+'-01',history=Object.keys(state.clothing||{}).sort().reverse().slice(0,12);
 const row=(id,label,value,ph)=>'<label class="field-wrap"><span class="field-label">'+label+'</span><input type="text" id="'+id+'" value="'+h(value||'')+'" placeholder="'+ph+'" maxlength="80"></label>';
 const list=history.length?'<h3 class="section-gap">Fitment history</h3>'+history.map(k=>{const x=state.clothing[k];return '<button class="history-row clothing-history" data-action="open-clothing-month" data-value="'+k+'"><div><strong>'+h(monthTitle(k))+'</strong><small>'+h([x.pantsSize,x.pantsFit,x.shirtSize,x.shirtFit].filter(Boolean).join(' · ')||'Notes saved')+'</small></div><span class="muted">Edit</span></button>'}).join(''):'';
 return '<section class="card" id="clothingCard"><div class="card-title"><h2>Monthly clothing fitment</h2><span class="tag">'+h(monthTitle(m))+'</span></div><p class="small muted">Try the same pair of pants and shirt each month. Fit matters more than the size on the label.</p><label class="field-wrap"><span class="field-label">Check-in date</span><input type="date" id="clothingDate" min="'+m+'-01" max="'+add(lastDay,-1)+'" value="'+h(r.date||current)+'"></label><div class="form-grid section-gap">'+row('pantsSize','Pants size',r.pantsSize,'Waist / inseam')+fitSelect('pantsFit',r.pantsFit,'Pants fit')+row('shirtSize','Shirt size',r.shirtSize,'Size')+fitSelect('shirtFit',r.shirtFit,'Shirt fit')+row('beltNotch','Belt notch (optional)',r.beltNotch,'Notch or change')+'</div><label class="field-wrap section-gap"><span class="field-label">Fitment notes</span><textarea id="clothingNotes" maxlength="500" placeholder="Waist, chest, sleeves, shoulders…">'+h(r.notes||'')+'</textarea></label>'+btn('Save clothing check-in','save-clothing','primary full section-gap')+(r.date?'<p class="small success-text">✓ Recorded '+h(fmt(r.date,{month:'short',day:'numeric'}))+'</p>':'')+list+'</section>';
}
function waterTarget(){const t=state.settings?.waterTarget;return finiteEntry(t)&&Number(t)>0&&Number(t)<=128?Number(t):128}
function waterEntries(d){return Array.isArray(state.hydration?.[d])?state.hydration[d]:[]}
function waterTotal(d){return Math.round(waterEntries(d).reduce((n,x)=>n+(Number(x.oz)||0),0)*10)/10}
function logWater(d,oz){if(!validDate(d)||d>today()||!Number.isFinite(oz)||oz<.1||oz>256)return false;(state.hydration??={})[d]??=[];state.hydration[d].push({oz:Math.round(oz*10)/10,at:new Date().toISOString()});return true}
function hydration(){
 const d=waterDate,entries=waterEntries(d),total=waterTotal(d),target=waterTarget(),pct=Math.min(100,Math.round(total/target*100)),week=Array.from({length:7},(_,i)=>add(d,i-6));
 return '<div class="page-head"><div><div class="eyebrow">Daily hydration log</div><h1>HYDRATION</h1><p class="subtitle">'+h(fmt(d,{weekday:'long',month:'long',day:'numeric',year:'numeric'}))+'</p></div><div class="datebar">'+btn('‹','water-prev','ghost')+'<input type="date" id="waterDate" aria-label="Hydration date" max="'+today()+'" value="'+d+'"><button class="btn ghost" data-action="water-next" '+(d>=today()?'disabled':'')+'>›</button>'+btn('Today','water-today','ghost')+'</div></div>'+
 '<section class="card water-card"><div class="card-title"><h2>Water intake</h2><span class="tag water-tag">'+(target===128?'1 gallon target':target+' fl oz target')+'</span></div><div class="water-meter-layout"><div class="water-tank" role="meter" aria-label="Water intake toward target" aria-valuemin="0" aria-valuemax="'+target+'" aria-valuenow="'+Math.min(total,target)+'"><div class="water-fill" style="height:'+pct+'%"></div><div class="water-marks"><span></span><span></span><span></span></div><div class="water-tank-label">'+pct+'%</div></div><div class="water-readout"><div class="water-number">'+h(total)+' <small>fl oz</small></div><div class="muted">of '+h(target)+' fl oz</div><div class="water-progress"><div style="width:'+pct+'%"></div></div><p class="small muted">'+(total>=target?'Target recorded. No need to force extra water.':h(Math.round((target-total)*10)/10)+' fl oz below your chosen target.')+'</p></div></div><div class="water-quick"><h3>Log water already consumed</h3><div class="water-buttons">'+[8,12,16,20,24,32].map(n=>btn('+'+n+' oz','water-add','water-btn',String(n))).join('')+'</div><div class="water-custom"><label class="field-wrap"><span class="field-label">Custom amount (fl oz)</span><input type="number" id="waterCustom" min="0.1" max="256" step="0.1" inputmode="decimal" placeholder="Enter amount"></label>'+btn('Add','water-custom','primary')+'</div></div><p class="small muted">Fluid needs vary with activity, health, weather and other food or drinks. Spread your intake through the day, don’t chug or force the goal, and follow any clinician-directed fluid limit. Adjust your target in Program.</p></section>'+
 nutritionCard(d)+section('Recent 7 days','<div class="water-week">'+week.map(x=>{const oz=waterTotal(x);return '<button class="water-day '+(x===d?'selected-water':'')+'" data-action="water-goto" data-value="'+x+'"><span>'+h(fmt(x,{weekday:'short'}))+'</span><div class="mini-water"><div style="height:'+Math.min(100,oz/target*100)+'%"></div></div><strong>'+h(oz)+'</strong><small>oz</small></button>'}).join('')+'</div>')+
 section('Daily entries',entries.length?'<div class="buttons">'+btn('Undo last','water-undo','ghost')+'</div>'+entries.map((x,i)=>'<div class="benchmark-row"><div><strong>'+h(x.oz)+' fl oz</strong><span>'+h(new Date(x.at).toLocaleTimeString('en-US',{hour:'numeric',minute:'2-digit'}))+'</span></div>'+btn('Remove','water-remove','ghost',String(i))+'</div>').join(''):'<div class="empty">No water logged for this date.</div>');
}
function hydrationSettings(){
 return '<div class="settings-row"><h3>Daily hydration target</h3><p class="small muted">Default: one US gallon (128 fl oz). This is an adjustable tracking target, not a medical prescription.</p><div class="weigh-form"><label class="field-wrap"><span class="field-label">Target (fl oz)</span><input type="number" id="waterTarget" min="1" max="128" step="1" inputmode="decimal" value="'+waterTarget()+'"></label>'+btn('Save target','save-water-target','primary')+'</div></div>';
}


function nutritionEntry(d){return state.nutrition?.[d]||{}}
function nutritionCard(d){
 const r=nutritionEntry(d);
 return section('Nutrition, supplements & medication','<p class="small muted">Enter the total amount actually consumed today. Edit these fields as needed.</p><div class="form-grid nutrition-fields"><label class="field-wrap"><span class="field-label">Creatine (g)</span>'+num('nutrition-creatine',r.creatine,'Grams','data-date="'+d+'" aria-label="Creatine total grams"')+'</label><label class="field-wrap"><span class="field-label">Protein (g)</span>'+num('nutrition-protein',r.protein,'Grams','data-date="'+d+'" aria-label="Protein total grams"')+'</label></div><p class="small muted">Protein can include food and shakes. Values are optional daily totals, not prescribed doses or targets.</p>'+medicationFields(d),'daily-health-card');
}
function saunaRounds(s){return Array.isArray(s?.saunaRounds)?s.saunaRounds:[]}
function loggedRounds(s){return s?.sauna?saunaRounds(s).filter(r=>finiteEntry(r.minutes)&&Number(r.minutes)>0):[]}
function saunaMinutes(s){return Math.round(loggedRounds(s).reduce((n,r)=>n+Number(r.minutes),0)*10)/10}
function saunaDateTotals(d){
 const ss=Object.values(state.days[d]?.sessions||{});
 return ss.reduce((out,s)=>({rounds:out.rounds+loggedRounds(s).length,minutes:Math.round((out.minutes+saunaMinutes(s))*10)/10,days:out.days||!!s.sauna?1:0}),{rounds:0,minutes:0,days:0});
}
function saunaPeriodTotals(dates){
 return dates.reduce((out,d)=>{const x=saunaDateTotals(d);return {rounds:out.rounds+x.rounds,minutes:Math.round((out.minutes+x.minutes)*10)/10,days:out.days+x.days}}, {rounds:0,minutes:0,days:0});
}
function saunaWeek(d){return saunaPeriodTotals(weeklyDates(d))}
function saunaCard(d,s){
 const rows=saunaRounds(s),w=saunaWeek(d);
 const row=(r,i)=>{
   const meta='data-round="'+i+'"';
   return '<div class="sauna-round"><div class="card-title"><h3>Session '+(i+1)+'</h3>'+btn('Remove','sauna-remove','ghost',String(i))+'</div><div class="form-grid"><label class="field-wrap"><span class="field-label">Duration (minutes)</span>'+num('sauna-minutes',r.minutes,'Minutes',meta+' aria-label="Sauna session '+(i+1)+' duration"')+'</label><label class="field-wrap"><span class="field-label">Start time (optional)</span>'+input('time','sauna-start',r.start,'',meta+' aria-label="Sauna session '+(i+1)+' start time"')+'</label><label class="field-wrap"><span class="field-label">Temperature (°F, optional)</span>'+num('sauna-temperature',r.temperature,'°F',meta+' aria-label="Sauna session '+(i+1)+' temperature"')+'</label><label class="field-wrap"><span class="field-label">Cool-down (minutes, optional)</span>'+num('sauna-cooldown',r.cooldown,'Minutes',meta+' aria-label="Sauna session '+(i+1)+' cooldown"')+'</label></div></div>';
 };
 const details=s.sauna?'<div class="sauna-summary"><div><span class="field-label">Daily total</span><strong id="saunaTotal">'+saunaDateTotals(d).minutes+' min</strong></div><div><span class="field-label">This week · recorded</span><strong id="saunaWeekTotal">'+w.minutes+' min</strong><small id="saunaWeekRounds">'+w.rounds+' sessions logged</small></div></div>'+rows.map(row).join('')+(rows.length<50?btn('+ Add sauna session','sauna-add','ghost full section-gap'):'')+'<p class="small muted">Log actual heat exposure and cool-downs rather than trying to hit a required time. End a session if you feel unwell, dizzy or weak; cool down and hydrate as appropriate.</p>':'<p class="small muted">Check the box to enter one or more sauna sessions. '+(rows.length?'Your saved entries are retained if you check it again.':'Sauna is optional.')+'</p>';
 return section('Sauna & recovery','<label class="routine-row sauna-toggle">'+check('sauna',s.sauna,'Sauna completed')+'<span class="description"><div>Sauna selected</div><small>Record multiple sessions and actual time spent.</small></span></label>'+details,'sauna-card');
}
function updateSaunaTotals(){
 const t=$('#saunaTotal'),w=$('#saunaWeekTotal'),r=$('#saunaWeekRounds'),week=saunaWeek(selected);
 if(t)t.textContent=saunaDateTotals(selected).minutes+' min';
 if(w)w.textContent=week.minutes+' min';
 if(r)r.textContent=week.rounds+' sessions logged';
}
function recoveryStats(m){
 const nd=Object.keys(state.nutrition||{}).filter(d=>d.startsWith(m)).sort();
 const values=k=>nd.filter(d=>finiteEntry(nutritionEntry(d)[k])).map(d=>Number(nutritionEntry(d)[k]));
 const pr=values('protein'),cr=values('creatine'),avg=a=>a.length?Math.round(a.reduce((x,y)=>x+y,0)/a.length*10)/10:'—';
 const ds=Object.keys(state.days).filter(d=>d.startsWith(m)&&saunaDateTotals(d).days).sort(),tot=saunaPeriodTotals(ds);
 return section('Nutrition & recovery · '+h(monthTitle(m)),'<div class="benchmark-row"><div><span>Average protein per logged day</span><small class="muted">'+pr.length+' days recorded</small></div><strong>'+h(avg(pr))+(pr.length?' g':'')+'</strong></div><div class="benchmark-row"><div><span>Average creatine per logged day</span><small class="muted">'+cr.length+' days recorded</small></div><strong>'+h(avg(cr))+(cr.length?' g':'')+'</strong></div><div class="benchmark-row"><div><span>Sauna days</span><small class="muted">Includes earlier yes/no logs</small></div><strong>'+tot.days+'</strong></div><div class="benchmark-row"><span>Sauna rounds with logged duration</span><strong>'+tot.rounds+'</strong></div><div class="benchmark-row"><span>Recorded sauna time</span><strong>'+tot.minutes+' min</strong></div>'+(ds.length?'<h3 class="section-gap">Recent sauna days</h3>'+ds.slice(-5).reverse().map(d=>{const x=saunaDateTotals(d);return '<button class="history-row recovery-history" data-action="goto" data-value="'+d+'"><div><strong>'+h(fmt(d,{month:'short',day:'numeric'}))+'</strong><small>'+x.rounds+' rounds · '+(x.rounds?x.minutes+' min':'duration not recorded')+'</small></div><span class="muted">View</span></button>'}).join(''):'')+(nd.length?'<h3 class="section-gap">Recent protein & creatine entries</h3>'+nd.slice(-5).reverse().map(d=>{const r=nutritionEntry(d);return '<button class="history-row recovery-history" data-action="goto" data-value="'+d+'"><div><strong>'+h(fmt(d,{month:'short',day:'numeric'}))+'</strong><small>Protein '+h(finiteEntry(r.protein)?r.protein+' g':'—')+' · Creatine '+h(finiteEntry(r.creatine)?r.creatine+' g':'—')+'</small></div><span class="muted">View</span></button>'}).join(''):''));
}


function isSunday(d){return parse(d).getDay()===0}
function medEntry(d){return state.medications?.[d]||{}}
function medDetails(d,k){return state.medDetails?.[d]?.[k]||{}}
function medicationFields(d){
 const r=medEntry(d);
 const line=(k,name,schedule)=>{
   const taken=r[k]===true,detail=medDetails(d,k),meta='data-date="'+d+'" data-med="'+k+'"';
   return '<div class="medication-entry"><label class="routine-row med-row">'+check('med-'+k,taken,'Record '+name+' taken','data-date="'+d+'"')+'<span class="description"><div>'+h(name)+' taken</div><small>'+schedule+'</small></span></label>'+
   (taken?'<div class="form-grid med-detail"><label class="field-wrap"><span class="field-label">Dose taken (amount + unit)</span>'+input('text','med-detail-dose',detail.dose,'Amount and unit',meta+' maxlength="80" aria-label="'+h(name+' dose taken')+'"')+'</label><label class="field-wrap"><span class="field-label">Time taken (optional)</span>'+input('time','med-detail-time',detail.time,'',meta+' aria-label="'+h(name+' time taken')+'"')+'</label><label class="field-wrap med-note"><span class="field-label">Notes (optional)</span>'+input('text','med-detail-notes',detail.notes,'Additional details / split doses',meta+' maxlength="240" aria-label="'+h(name+' notes')+'"')+'</label></div>':'')+'</div>';
 };
 return '<div class="medication-section"><h3>Medication log</h3>'+line('metformin','Metformin','Daily')+(isSunday(d)?line('trt','TRT','Sunday'):'')+'<p class="small muted">Enter your actual prescribed medication dose and time if desired. Check only after taking it; no doses are suggested or prefilled.</p></div>';
}
function medDescription(d,k,label){
 if(medEntry(d)[k]!==true)return null;
 const r=medDetails(d,k);
 return [label,r.dose,r.time].filter(Boolean).join(' · ');
}
function medicationStats(m){
 const dates=Object.keys(state.medications||{}).filter(d=>d.startsWith(m)).sort();
 const met=dates.filter(d=>medEntry(d).metformin===true),trt=dates.filter(d=>medEntry(d).trt===true);
 const last=dates.filter(d=>medEntry(d).metformin===true||medEntry(d).trt===true).slice(-7).reverse();
 return section('Medication records · '+h(monthTitle(m)),'<div class="benchmark-row"><span>Metformin entries marked taken</span><strong>'+met.length+'</strong></div><div class="benchmark-row"><span>TRT entries marked taken</span><strong>'+trt.length+'</strong></div>'+(last.length?last.map(d=>'<button class="history-row med-history" data-action="goto" data-value="'+d+'"><div><strong>'+h(fmt(d,{month:'short',day:'numeric'}))+'</strong><small>'+h([medDescription(d,'metformin','Metformin'),medDescription(d,'trt','TRT')].filter(Boolean).join(' | '))+'</small></div><span class="success-text">✓ Taken</span></button>').join(''):'<p class="small muted">No medication entries recorded this month.</p>')+'<p class="small muted">Unchecked dates are unrecorded, not a determination that a dose was missed.</p>');
}


const EXAMPLES={
 squat:[['Goblet squat','https://www.muscleandstrength.com/exercises/dumbbell-goblet-squat'],['Barbell squat','https://www.muscleandstrength.com/exercises/squat.html']],
 bench:[['Barbell bench press','https://www.muscleandstrength.com/exercises/barbell-bench-press.html']],
 pulldown:[['Lat pulldown','https://cdn.muscleandstrength.com/exercises/wide-grip-pull-down']],
 rdl:[['Romanian deadlift','https://www.muscleandstrength.com/exercises/romanian-deadlift']],
 pullup:[['Strict pull-up','https://www.youtube.com/watch?v=9yVGh3XbJ34'],['Band-assisted pull-up','https://www.youtube.com/watch?v=B_VkNQS5YLs'],['Machine-assisted pull-up','https://www.youtube.com/watch?v=BOqrRMjxkj8']],
 carry:[['Dumbbell farmer’s carry','https://www.muscleandstrength.com/exercises/farmers-walk']],
 plank:[['Forearm plank','https://www.muscleandstrength.com/node/3628']],
 deadlift:[['Trap bar deadlift','https://www.muscleandstrength.com/exercises/trap-bar-deadlift'],['Barbell deadlift','https://www.nasm.org/resource-center/exercise-library/barbell-deadlift']],
 shoulder:[['Seated dumbbell shoulder press','https://cdn.muscleandstrength.com/exercises/seated-dumbbell-press.html']],
 row:[['Seated cable row','https://cdn.muscleandstrength.com/exercises/seated-row.html']],
 split:[['Bulgarian split squat','https://www.youtube.com/watch?v=EC-8WL5y3GY']],
 curl:[['Standing dumbbell curl','https://www.muscleandstrength.com/exercises/standing-dumbbell-curl.html']],
 kneeraise:[['Hanging knee raise','https://cdn.muscleandstrength.com/exercises/hanging-knee-raise.html']],
 catcow:[['Cat–cow stretch','https://health.clevelandclinic.org/cat-cow-stretch']],
 openbook:[['Open-book rotation','https://www.youtube.com/watch?v=OW6YHlxY6JI']],
 hipflexor:[['Half-kneeling hip flexor stretch','https://www.southtees.nhs.uk/resources/hip-stretch-in-half-kneeling/']],
 hamstring:[['Supine hamstring stretch','https://johnshopkinsbmcib.staywellsolutionsonline.com/Library/Encyclopedia/3%2C90608']],
 calf:[['Wall calf stretch','https://ruh.nhs.uk/patients/services/physiotherapy/documents/PHY054_Plantar_heel_pain.pdf#page=5']],
 pec:[['Doorway chest stretch','https://healthlibrary.overlakehospital.org/orthopedics/management/doorway-pectoral-stretch-flexibility']],
 ankle:[['Knee-to-wall ankle rocks','https://us.physitrack.com/home-exercise-video/knee-to-wall---ankle-dorsiflexion']],
 glute:[['Supine figure-four stretch','https://us.physitrack.com/home-exercise-video/supine-figure-4-stretch']],
 bike:[['Peloton cycling form and setup','https://www.onepeloton.com/en-CA/blog/correct-cycling-form']],
 tread:[['Treadmill walking guide','https://www.onepeloton.com/blog/treadmill-workouts-for-beginners']],
 endurance:[['Peloton cycling form and setup','https://www.onepeloton.com/en-CA/blog/correct-cycling-form'],['Treadmill walking guide','https://www.onepeloton.com/blog/treadmill-workouts-for-beginners']]
};
const searchExample=(label,query=label)=>[label+' · video examples','https://www.youtube.com/results?search_query='+encodeURIComponent(query+' proper form exercise demonstration')];
Object.assign(EXAMPLES,{
 barbellSquat:[EXAMPLES.squat[1]],gobletSquat:[EXAMPLES.squat[0]],trapDeadlift:[EXAMPLES.deadlift[0]],
 inclineDB:[['Incline dumbbell bench press','https://www.muscleandstrength.com/exercises/incline-dumbbell-bench-press.html']],
 oneArmRow:[['One-arm dumbbell row','https://www.muscleandstrength.com/exercises/one-arm-dumbbell-row.html']],
 hipThrust:[['Barbell hip thrust','https://www.muscleandstrength.com/exercises/barbell-hip-thrust']],
 pushup:[searchExample('Push-up'),searchExample('Incline push-up')],bwSquat:[searchExample('Bodyweight squat')],
 climber:[searchExample('Slow mountain climber')],reverseLunge:[searchExample('Reverse lunge')],
 jack:[searchExample('Jumping jack'),searchExample('Low-impact step jack')],
 deadBug:[['Dead bug','https://www.muscleandstrength.com/exercises/dead-bug']],circuitPlank:EXAMPLES.plank,
 burpee:[searchExample('Low impact modified burpee no jump')],stepup:[searchExample('Bodyweight step-up')],
 flutter:[searchExample('Flutter kicks')],birdDog:[searchExample('Bird dog opposite arm leg')],
 sidePlank:[searchExample('Side plank')],wallslide:[searchExample('Shoulder wall slide')],deadhang:[searchExample('Supported dead hang')]
});
function exerciseReference(id,name){
 const refs=EXAMPLES[id];if(!refs?.length)return '';
 const label='Exercise example: '+name;
 const link=(r,iconOnly=false)=>'<a class="'+(iconOnly?'exercise-link':'example-option')+'" href="'+h(r[1])+'" target="_blank" rel="noopener noreferrer" aria-label="'+h('View '+r[0]+' example (opens a new tab)')+'" title="'+h('View '+r[0]+' example')+'">'+(iconOnly?'↗':h(r[0])+' <span aria-hidden="true">↗</span>')+'</a>';
 if(refs.length===1)return link(refs[0],true);
 return '<details class="exercise-reference"><summary class="exercise-link" aria-label="'+h(label)+'" title="'+h(label)+'">↗</summary><div class="example-options">'+refs.map(r=>link(r)).join('')+'</div></details>';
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
function workoutOptions(t){
 const option=k=>'<option value="'+k+'" '+(k===t?'selected':'')+'>'+h(TYPES[k].name)+(LEGACY.includes(k)?' (previous plan)':'')+'</option>';
 return '<optgroup label="Current plan">'+[...SCHEDULE,'rest'].map(option).join('')+'</optgroup><optgroup label="Previous program">'+LEGACY.map(option).join('')+'</optgroup>';
}
function cardioBlockMarkup(b,s){
 const r=cardioRecords(s)[b.id]||{},name=b.device==='bike'?'Peloton Bike':'Peloton Tread',meta='data-cardio="'+b.id+'"';
 return '<div class="conditioning-block"><div class="exercise-top">'+check('cardio-done',r.done,'Complete '+name+' '+b.label,meta)+'<div class="exercise-name"><div class="exercise-heading"><strong>'+h(name)+' · '+h(b.label)+'</strong>'+exerciseReference(b.device,name)+'</div><span class="muted">'+b.mins+' min planned · '+h(b.desc)+'</span></div></div><div class="form-grid section-gap">'+[['minutes','Actual minutes',String(b.mins)],['distance','Distance (mi)','Optional'],['hr','Average heart rate (bpm)','Optional'],['rpe','Effort (1–10)','Optional']].map(([f,l,ph])=>'<label class="field-wrap"><span class="field-label">'+l+'</span>'+num('cardio-'+f,r[f],ph,meta+(f==='rpe'?' max="10"':'')+' aria-label="'+h(name+' '+b.label+' '+l)+'"')+'</label>').join('')+'</div></div>';
}
function circuitSettings(p,s,d){
 const optional=p.optionalCircuit,enabled=!optional||s.circuitEnabled;
 return '<div class="section-gap"><div class="profile-line"><h3>Military calisthenics'+(optional?' · optional':'')+'</h3>'+(optional?'<label class="circuit-toggle">'+check('circuit-enabled',enabled,'Enable optional circuit')+' Include circuit</label>':'')+'</div>'+(enabled?'<p class="small muted">Perform each exercise once in order to complete a round, then repeat if planned. Rest as needed and about 90 seconds between rounds. Stay controlled; use low-impact variations, and skip a movement if uncomfortable.</p>'+(!optional?'<div class="profile-line circuit-rounds"><span class="field-label">Circuit rounds</span><div class="buttons">'+[2,3].map(n=>'<button class="btn '+(plannedSets(d,p.ex[0])===n?'done':'ghost')+'" data-action="circuit-rounds" data-value="'+n+'" aria-pressed="'+(plannedSets(d,p.ex[0])===n)+'">'+n+'</button>').join('')+'</div></div><p class="small muted">Start with two rounds. Add a third only when recovered and comfortable.</p>':'<p class="small muted">One light round, only if well recovered. Skip if tired.</p>'):'')+'</div>';
}
function training(){
const d=selected,t=type(d),p=TYPES[t],s=existing(d),w=weeklyDates(d),done=w.filter(complete).length, weight=latestMetric('weight'),pull=latestMetric('pullups');
const exercises=activeExercises(p,s);let total=exercises.reduce((n,x)=>n+rowCount(d,x),0),doneSets=exercises.reduce((n,x)=>n+setCount(d,x),0);
const inStart=diff(d,state.start)>=0;const weekLabel='WEEK '+(weekN(d)+1);
return '<div class="page-head"><div>'+(inStart?'<div class="eyebrow">'+weekLabel+' · '+h(phase(d))+'</div>':'')+'<h1>TRAINING LOG</h1><p class="subtitle">'+h(fmt(d,{weekday:'long',month:'long',day:'numeric',year:'numeric'}))+'</p></div>'+datebar()+'</div>'+
'<div class="stats">'+stat('THIS WEEK',done+'/7','Sessions logged')+stat('BODY WEIGHT',weight?h(weight.value)+' <small style="display:inline;font-size:12px">lb</small>':'—',weight?'Last recorded':'Add a check-in')+stat('STRICT PULL-UPS',bestStrictRecorded('')??'—','Best recorded strict set/test')+'</div>'+
weekStrip()+weighInCard(d)+
'<section class="card"><div class="work-head"><div><div class="eyebrow">'+h(isStrength(t)?'Strength':t==='mobility'||t==='rest'?'Recovery':'Conditioning')+'</div><div class="exercise-heading workout-heading"><h2>'+h(p.name)+'</h2>'+exerciseReference(t,p.name)+'</div><p class="subtitle">'+h(p.desc)+(p.mins?' · '+p.mins+' min':'')+'</p></div><select id="workoutType" aria-label="Change workout for selected date">'+workoutOptions(t)+'</select></div>'+
(t!==planned(d)?'<p class="small muted">Schedule adjusted for this day. '+btn('Use scheduled','reset-type','ghost')+'</p>':'')+
(p.before?'<p class="small muted">Keep Peloton conditioning comfortable and conversational. Shorten or skip a block if recovery or time requires it; log only actual minutes.</p>':'')+
(p.before||[]).map(b=>cardioBlockMarkup(b,s)).join('')+
(p.circuit?circuitSettings(p,s,d):'')+
(exercises.length?'<div class="profile-line section-gap"><span class="field-label">'+(p.circuit?'Circuit movements completed':'Working sets completed')+'</span><span class="tag" id="setProgress">'+doneSets+' / '+total+'</span></div><div class="progress-line"><div class="green" style="width:'+((doneSets/total)*100)+'%"></div></div>'+
'<p class="small muted">'+(p.circuit?'Log actual reps or seconds for each round and rate each movement after the circuit.':(weekN(d)<2?'Start with two working sets; leave 2–3 good reps in reserve.':'Warm up first. Leave 2–3 reps in reserve and progress only when ready.')+' Log actual load and reps; for pull-ups, choose strict or the assistance method for each set. Dumbbells: log weight per hand.')+' Tap ↗ by an exercise for a form example.</p>'+exercises.map(x=>renderExercise(d,x)).join(''):t==='rest'?'<div class="notice section-gap">It’s okay to fully rest. Choose mobility below if you feel up to it.</div>':t==='mobility'?'<p class="small muted">Move gently and stop before pain. No need to force range of motion.</p>':p.before?'':cardioFields(s))+
(p.after||[]).map(b=>cardioBlockMarkup(b,s)).join('')+
'<div class="section-gap">'+btn(s.complete?'✓ Session complete — undo':'Mark session complete','toggle-complete','full '+(s.complete?'done':'primary'))+'</div>'+
'</section>'+
(!isStrength(t)?mobility(d):'')+
nutritionCard(d)+saunaCard(d,s)+section('Session notes','<label class="field-label" for="notes">How did it feel? Adjustments, effort or recovery.</label><textarea id="notes" data-field="notes" placeholder="Add a note…">'+h(s.notes||'')+'</textarea>')+
'<div class="footer-note">'+(storageOK?'Saved automatically on this device.':'Storage is unavailable. Export a backup from Program.')+' &nbsp;·&nbsp; You can select any date and edit its log.</div>';
}
function renderExercise(d,x){let n=rowCount(d,x),arr=existing(d).exercises?.[x.id]||[],finished=setCount(d,x)===n,prev=previous(d,x.id),recommendation=TYPES[type(d)].optionalCircuit?null:nextSuggestion(x,exerciseHistory(d,x.id)),circuit=TYPES[type(d)].circuit,label=circuit?'Round':'Set';
return '<div class="exercise '+(finished?'complete':'')+'"><div class="exercise-top">'+check('exercise',finished,'Complete '+x.name,'data-ex="'+x.id+'"')+'<div class="exercise-name"><div class="exercise-heading"><strong>'+h(x.name)+'</strong>'+exerciseReference(x.id,x.name)+'</div><span class="muted">'+n+' × '+h(x.target)+'</span>'+(prev?'<span class="muted">Last: '+h(prev)+'</span>':'')+'</div></div>'+suggestionMarkup(x,recommendation,'Suggested working target')+'<div class="set-table">'+(x.id==='pullup'?'':'<div class="set-row set-header '+(x.body?'bodyweight-row':'')+'"><span>'+label+'</span><span>'+h(x.unit)+'</span>'+(x.body?'':'<span>'+h(x.weight)+'</span>')+'<span>Done</span></div>')+
Array.from({length:n},(_,i)=>{const r=arr[i]||{};const meta='data-ex="'+x.id+'" data-set="'+i+'"';if(x.id==='pullup')return pullupRow(r,i,meta);return '<div class="set-row '+(x.body?'bodyweight-row':'')+'"><span class="set-label">'+label+' '+(i+1)+'</span>'+num('reps',r.reps,'—',meta+' aria-label="'+h(x.name+' '+label+' '+(i+1)+' '+x.unit)+'"')+(x.body?'':num('weight',r.weight,'—',meta+' aria-label="'+h(x.name+' set '+(i+1)+' '+x.weight)+'"'))+check('setdone',r.done,'Complete '+x.name+' '+label+' '+(i+1),meta)+'</div>'}).join('')+
(circuit?'':'<div class="buttons">'+(n<12?btn('+ Add set','add-set','ghost',x.id):'')+(n>plannedSets(d,x)?btn('Remove last','remove-set','ghost',x.id):'')+'</div>')+'</div>'+ratingMarkup(d,x)+'</div>'}
function cardioFields(s){return '<div class="notice section-gap">Keep a conversational pace. Increase time or intensity gradually, not both at once.</div><div class="form-grid section-gap"><label class="field-wrap"><span class="field-label">Actual minutes</span>'+num('minutes',s.minutes,'30','aria-label="Actual minutes"')+'</label><label class="field-wrap"><span class="field-label">Distance (mi)</span>'+num('distance',s.distance,'Optional','aria-label="Distance in miles"')+'</label><label class="field-wrap"><span class="field-label">Average heart rate (bpm)</span>'+num('hr',s.hr,'Optional','aria-label="Average heart rate"')+'</label><label class="field-wrap"><span class="field-label">Effort (1–10)</span>'+num('rpe',s.rpe,'Optional','max="10" aria-label="Effort 1 to 10"')+'</label></div>'}
function mobility(d){const s=existing(d),count=MOB.filter(x=>s.mob?.[x[0]]).length;return section('Mobility & stretching <span class="tag">'+count+'/'+MOB.length+'</span>','<p class="small muted">15–20 minutes, easy range of motion. Breathe normally; never push through sharp pain.</p><div class="progress-line"><div class="green" style="width:'+count/MOB.length*100+'%"></div></div>'+MOB.map(([id,n,duration,desc])=>'<div class="routine-row mobility-row">'+check('mob',s.mob?.[id],'Complete '+n,'data-mob="'+id+'" id="mob-'+id+'"')+'<div class="description"><div class="exercise-heading"><label for="mob-'+id+'">'+h(n)+'</label>'+exerciseReference(id,n)+'</div><label for="mob-'+id+'"><small>'+h(desc)+'</small></label></div><span class="duration">'+duration+'</span></div>').join('')+'<p class="small muted">For cardio days, do a few before or after the session, or complete the full sequence on your recovery day.</p>')}
function calendar(){
const dates=monthDates(calMonth),records=Object.keys(state.days).filter(d=>d.startsWith(calMonth)&&hasData(d)).sort().reverse();
return '<div class="page-head"><div><div class="eyebrow">Your schedule</div><h1>CALENDAR</h1><p class="subtitle">Tap any day to log or review training.</p></div></div><section class="card"><div class="calendar-head">'+btn('‹','cal-prev','ghost')+'<h2>'+h(monthTitle(calMonth))+'</h2>'+btn('›','cal-next','ghost')+'</div><div class="calendar-grid">'+['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map(x=>'<div class="weekday">'+x+'</div>').join('')+
dates.map(d=>'<button class="datecell '+(d.startsWith(calMonth)?'':'outside ')+(complete(d)?'complete ':'')+(d===today()?'today-cell':'')+'" data-action="goto" data-value="'+d+'" aria-label="'+h(fmt(d)+' '+TYPES[type(d)].name+(complete(d)?', complete':'')+(isMonday(d)?', weigh-in '+(weightOn(d)!==null?'recorded':'scheduled') :''))+'"><strong>'+parse(d).getDate()+'</strong><small>'+(complete(d)?'✓ ':'')+h(TYPES[type(d)].short)+'</small>'+(isMonday(d)?'<span class="calendar-weigh '+(weightOn(d)!==null?'weigh-done':'')+'">'+(weightOn(d)!==null?'✓ Weight':'Weigh-in')+'</span>':'')+(d===firstMonthlyMonday(month(d))?'<span class="calendar-weigh">Fit check</span>':'')+'</button>').join('')+'</div><div class="profile-line section-gap"><span class="small muted">'+checkedSessions(calMonth).length+' sessions completed this month</span>'+btn('This month','cal-now','ghost')+'</div></section>'+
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
function actualStrength(m){return checkedSessions(m).filter(d=>isStrength(type(d))).length}
function actualCardio(m){const ds=Object.keys(state.days).filter(d=>d.startsWith(m)),mins=ds.reduce((n,d)=>n+cardioMinutes(existing(d)),0);const [y,mo]=m.split('-').map(Number);const daysInMonth=new Date(y,mo,0).getDate();const end=m===month(today())?Math.max(1,parse(today()).getDate()):m>month(today())?0:daysInMonth;return end?Math.round(mins/(end/7)):0}
function benchmark(label,target,actual,unit='',direction='up'){const valid=target!==''&&target!=null,has=actual!==null&&actual!==''&&actual!==undefined,met=valid&&has&&(direction==='down'?Number(actual)<=Number(target):Number(actual)>=Number(target));return '<div class="benchmark-row"><div><span>'+h(label)+'</span><strong>'+ (valid?h(target)+' '+unit:'Set your own')+'</strong></div><div class="right"><span>Recorded</span><strong class="'+(met?'success-text':'')+'">'+(has?h(actual)+' '+unit:'—')+(met?' ✓':'')+'</strong></div></div>'}
function weightChart(){
const points=metricRecords().filter(d=>latestMetric('weight')&&state.metrics[d].weight!==''&&state.metrics[d].weight!=null&&Number.isFinite(Number(state.metrics[d].weight))).slice(-35);
if(points.length<2)return '<div class="chart-empty">Record at least two weight check-ins to see your trend.</div>';
const values=points.map(d=>Number(state.metrics[d].weight)),lo=Math.floor((Math.min(...values)-2)/5)*5,hi=Math.ceil((Math.max(...values)+2)/5)*5,from=points[0],to=points.at(-1),span=Math.max(1,diff(to,from)),X=d=>45+diff(d,from)/span*265,Y=v=>137-(v-lo)/(hi-lo)*114;
return '<svg class="chart" viewBox="0 0 330 160" role="img" aria-label="Weight trend from '+h(values[0])+' to '+h(values.at(-1))+' pounds">'+Array.from({length:4},(_,i)=>{const v=lo+(hi-lo)*i/3,y=Y(v);return '<line x1="45" y1="'+y+'" x2="310" y2="'+y+'" stroke="#3a3d3e" stroke-width="1"/><text x="39" y="'+(y+4)+'" font-size="10" text-anchor="end" fill="#a8aaac">'+Math.round(v)+'</text>'}).join('')+'<polyline points="'+points.map((d,i)=>X(d)+','+Y(values[i])).join(' ')+'" stroke="#dedede" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" fill="none"/>'+points.map((d,i)=>'<circle cx="'+X(d)+'" cy="'+Y(values[i])+'" r="3" fill="#dedede"><title>'+d+': '+values[i]+' lb</title></circle>').join('')+'<text x="45" y="154" font-size="10" fill="#aaa">'+h(fmt(from,{month:'short',day:'numeric'}))+'</text><text x="310" y="154" font-size="10" text-anchor="end" fill="#aaa">'+h(fmt(to,{month:'short',day:'numeric'}))+'</text></svg>';
}
function performanceSummary(m){
  const dates=checkedSessions(m), sessions=dates.length, strength=dates.filter(d=>isStrength(type(d))).length;
  const cardio=Object.keys(state.days).filter(d=>d.startsWith(m)).reduce((n,d)=>n+cardioMinutes(existing(d)),0);
  const completedSets=dates.reduce((n,d)=>n+Object.values(existing(d).exercises||{}).reduce((a,rows)=>a+rows.filter(r=>r.done).length,0),0);
  const lifts={};
  for(const d of Object.keys(state.days).sort()){
    if(!d.startsWith(m))continue;
    for(const [t,ss] of Object.entries(state.days[d].sessions||{})){
      for(const ex of TYPES[t]?.ex||[]){
        if(ex.body||['pullup','carry','plank','kneeraise'].includes(ex.id))continue;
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
  const calisthenics=dates.filter(d=>TYPES[type(d)].circuit&&activeExercises(TYPES[type(d)],existing(d)).some(x=>(existing(d).exercises?.[x.id]||[]).some(r=>r.done))).length;
  const machineTotals={bike:0,tread:0};
  for(const d of Object.keys(state.days).filter(d=>d.startsWith(m))){
    const t=type(d),ss=existing(d);
    for(const b of plannedBlocks(TYPES[t]))machineTotals[b.device]+=Number(cardioRecords(ss)[b.id]?.minutes)||0;
    if(t==='bike'||t==='tread')machineTotals[t]+=Number(ss.minutes)||0;
  }
  const ratings=Object.keys(state.days).filter(d=>d.startsWith(m)).flatMap(d=>Object.values(existing(d).ratings||{}).filter(validRating));
  const avg=ratings.length?(ratings.reduce((a,b)=>a+b,0)/ratings.length).toFixed(1)+'/5':'—';
  return '<section class="card"><div class="card-title"><h2>Training statistics</h2><span class="tag">'+h(monthTitle(m))+'</span></div><div class="stats performance-stats">'+stat('SESSIONS',sessions,'Completed')+stat('STRENGTH',strength,'Workouts')+stat('CARDIO',Math.round(cardio),'Minutes')+'</div><div class="benchmark-row"><span>Military calisthenics sessions</span><strong>'+calisthenics+'</strong></div><div class="benchmark-row"><span>Peloton Bike minutes</span><strong>'+Math.round(machineTotals.bike)+'</strong></div><div class="benchmark-row"><span>Peloton Tread minutes</span><strong>'+Math.round(machineTotals.tread)+'</strong></div><div class="benchmark-row"><span>Completed sets / rounds</span><strong>'+completedSets+'</strong></div><div class="benchmark-row"><span>Average exercise difficulty · '+ratings.length+' rated</span><strong>'+avg+'</strong></div><h3 class="section-gap">Heaviest logged sets</h3><p class="small muted">For completed sets with weight and reps entered. Dumbbell loads are per hand; compare like for like.</p>'+ (rows.length?rows.map(x=>'<div class="benchmark-row"><div><strong>'+h(x.name)+'</strong><span>'+h(fmt(x.day,{month:'short',day:'numeric'}))+'</span></div><div class="right"><strong>'+h(x.weight)+' lb × '+h(x.reps)+'</strong></div></div>').join(''):'<div class="empty">Log and check off weighted sets to see your lifts here.</div>')+'</section>';
}
function progress(){
const g=getGoal(progressMonth),current=state.metrics[selected]||{},wt=latestMetric('weight'),waist=latestMetric('waist'),pull=latestMetric('pullups'),base=Number(state.metrics[metricRecords().find(d=>state.metrics[d].weight!==''&&state.metrics[d].weight!=null)]?.weight??NaN),delta=wt&&Number.isFinite(base)?Number(wt.value)-base:null;
let recent=metricRecords().reverse().slice(0,12);
return '<div class="page-head"><div><div class="eyebrow">Measure what matters</div><h1>STATS</h1><p class="subtitle">Train for performance, not just the scale.</p></div></div><div class="stats">'+stat('WEIGHT CHANGE',delta===null?'—':(delta>0?'+':'')+Math.round(delta*10)/10+' lb','Since first check-in')+stat('WAIST',waist?h(waist.value)+' in':'—','Latest measurement')+stat('STRICT PULL-UPS',bestStrictRecorded('')??'—','Best recorded strict set/test')+'</div>'+
performanceSummary(progressMonth)+pullupStats(progressMonth)+recoveryStats(progressMonth)+medicationStats(progressMonth)+section('Weight trend',weightChart()+'<div class="small muted">Weight can fluctuate. Review the overall trend alongside strength and waist measurements.</div>')+mondayHistory()+
'<section class="card goal-card"><div class="calendar-head">'+btn('‹','goal-prev','ghost')+'<h2>'+h(monthTitle(progressMonth))+'</h2>'+btn('›','goal-next','ghost')+'</div><div class="eyebrow">Monthly benchmark</div><h2>'+h(g.title)+'</h2><p>'+h(g.focus)+'</p>'+benchmark('Optional body weight goal',g.weight,latestMetric('weight',progressMonth)?.value??null,'lb','down')+benchmark('Strict pull-ups',g.pullups,bestStrictRecorded(progressMonth),'reps')+benchmark('Strength sessions',g.workouts,actualStrength(progressMonth),'sessions')+benchmark('Average cardio per week',g.cardio,actualCardio(progressMonth),'min')+
'<details><summary>Edit this month’s benchmarks</summary><p>These are adjustable guideposts, not deadlines or requirements. Leave a goal blank if not relevant.</p><div class="form-grid">'+[['weight','Weight (lb)'],['pullups','Pull-ups'],['workouts','Strength sessions'],['cardio','Cardio min / week']].map(([id,label])=>'<label class="field-wrap"><span class="field-label">'+label+'</span>'+num('goal-'+id,g[id],'Optional')+'</label>').join('')+'</div><label class="field-wrap section-gap"><span class="field-label">Focus for this month</span><textarea data-field="goal-focus" placeholder="Your goal…">'+h(g.focus)+'</textarea></label>'+btn('Save benchmarks','save-goals','primary full section-gap')+'</details></section>'+clothingCard(progressMonth)+
'<section class="card"><div class="card-title"><h2>Record a check-in</h2></div><label class="field-wrap"><span class="field-label">Check-in date</span><input type="date" id="checkinDate" value="'+selected+'"></label><div class="form-grid section-gap">'+fields.map(([id,label,ph])=>'<label class="field-wrap"><span class="field-label">'+label+'</span>'+num('metric-'+id,current[id],ph)+'</label>').join('')+'</div>'+btn('Save check-in','save-checkin','primary full section-gap')+'<p class="small muted">Measure under similar conditions. Test maximum reps occasionally, only when rested and comfortable.</p></section>'+
section('Check-in history',recent.length?'<div class="month-list">'+recent.map(d=>{const r=state.metrics[d];return '<button class="history-row" data-action="edit-checkin" data-value="'+d+'"><div><strong>'+h(fmt(d,{month:'short',day:'numeric',year:'numeric'}))+'</strong><small>'+fields.filter(([id])=>r[id]!==''&&r[id]!=null).map(([id,l])=>h(l)+': '+h(r[id])).join(' · ')+'</small></div><span class="muted">Edit</span></button>'}).join('')+'</div>':'<div class="empty">No check-ins yet.</div>');
}
function program(){
return '<div class="page-head"><div><div class="eyebrow">The long game</div><h1>PROGRAM</h1><p class="subtitle">A repeatable plan. No finish line.</p></div></div>'+
section('Weekly training split','<div class="plan-list">'+[['Monday','Strength A · Bike warm-up + Tread finisher · weigh-in'],['Tuesday','Bike + military calisthenics A'],['Wednesday','Strength B · Tread warm-up + Bike finisher'],['Thursday','Tread + military calisthenics B'],['Friday','Strength C · Bike warm-up + Tread finisher'],['Saturday','Bike + Tread · optional light calisthenics'],['Sunday','Recovery & mobility']].map(([d,n])=>'<div class="plan-row"><span>'+d+'</span><strong>'+n+'</strong></div>').join('')+'</div><p class="small muted">Repeat this weekly split indefinitely. Change any date’s workout from Training if your schedule shifts; previous workout types remain available for historical logs.</p>')+
section('Strength progression','<details><summary>Weeks 1–2 · Ease in</summary><p>Two working sets per strength exercise and two easy circuit rounds. Practice form and use a load that leaves 2–3 good repetitions in reserve. Warm up before working sets.</p></details><details><summary>Weeks 3–18 · Build steadily</summary><p>Increase to three working sets when recovery allows. A third calisthenics round is optional; keep cardio at conversational effort. When you can complete every target rep with good form, use the smallest available increase. If you feel under-recovered, reduce load or volume.</p></details><details><summary>Pull-up progression</summary><ul><li>Weeks 1–4: dead hangs, scapular pull-ups, assisted pull-ups and pulldowns.</li><li>Weeks 5–8: reduce assistance when ready. Add controlled negatives if comfortable.</li><li>Weeks 9–12: attempt a strict rep when fresh, continue assistance as needed.</li><li>Weeks 13+: accumulate quality reps. Aim for five consecutive reps if ready.</li></ul></details><details><summary>Beyond May · Maintain & build</summary><p>Keep the A/B/C strength and military conditioning split rolling indefinitely. Set new benchmarks each month. Take lighter weeks whenever fatigue builds. Consistency, recovery and quality reps matter more than aggressive progression.</p></details><div class="notice">This is a general training plan, not medical treatment. If you have a medical condition or take prescribed medication, discuss changes in exercise intensity with your clinician. Stop for chest pain, faintness, or unusual shortness of breath; seek medical help if necessary.</div>')+
section('Program settings',suggestionSettings()+hydrationSettings()+'<label class="field-wrap"><span class="field-label">Program start date</span><input type="date" id="startDate" value="'+state.start+'"></label><p class="small muted">Changing the start date adjusts the training phase and foundation weeks. The Monday–Sunday split remains fixed. Historical sessions retain their workout types.</p>'+btn('Save start date','save-start','primary')+'<p class="small muted">Current program: '+h(fmt(state.start,{month:'long',day:'numeric',year:'numeric'}))+' onward.</p>')+
section('Your data & backups','<p class="small muted">All entries autosave in this browser’s local storage. Nothing you type is sent to a fitness server. Data does not automatically sync between devices and can be lost if browser data is cleared. Export regular backups; import them to restore your log.</p><div class="buttons">'+btn('Export backup','export-json','primary')+btn('Import backup','import-json')+btn('Export CSV','export-csv')+'</div><p class="small muted">For iPhone: open the published app in Safari, use Share, then Add to Home Screen. Keep using the same installed app/browser and back it up before changing devices.</p>');
}
function render(){
$('#todayLabel').textContent=fmt(today(),{weekday:'short',month:'short',day:'numeric'});
document.querySelectorAll('[data-tab]').forEach(b=>{b.classList.toggle('active',b.dataset.tab===tab);b.setAttribute('aria-current',b.dataset.tab===tab?'page':'false')});
$('#app').innerHTML=({training,calendar,progress,hydration,plan:program})[tab]();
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
else if(a==='save-weighin'){const el=$('#mondayWeight'),v=Number(el.value);if(!isMonday(selected)||!el.value||!Number.isFinite(v)||v<=0){toast('Enter a valid weight.');return}(state.metrics[selected]??={}).weight=v;save(false);render();toast('Monday weigh-in saved.')}
else if(a==='goto-clothing'){progressMonth=month(selected);nav('progress');$('#clothingCard')?.scrollIntoView({behavior:'smooth'})}
else if(a==='open-clothing-month'){progressMonth=v;render();$('#clothingCard')?.scrollIntoView({behavior:'smooth'})}
else if(a==='save-clothing'){const d=$('#clothingDate').value;if(!validDate(d)||month(d)!==progressMonth){toast('Choose a date in this month.');return}const r={date:d,pantsSize:$('#pantsSize').value.trim(),pantsFit:$('#pantsFit').value,shirtSize:$('#shirtSize').value.trim(),shirtFit:$('#shirtFit').value,beltNotch:$('#beltNotch').value.trim(),notes:$('#clothingNotes').value.trim()};if(!Object.entries(r).some(([k,v])=>k!=='date'&&v)){toast('Enter at least one clothing detail.');return}(state.clothing??={})[progressMonth]=r;save(false);render();toast('Clothing check-in saved.')}
else if(a==='water-prev'||a==='water-next'||a==='water-today'||a==='water-goto'){const d=a==='water-today'?today():a==='water-goto'?v:add(waterDate,a==='water-prev'?-1:1);if(validDate(d)&&d<=today()){waterDate=d;render()}}
else if(a==='water-add'||a==='water-custom'){const n=Number(a==='water-add'?v:$('#waterCustom').value);if(!logWater(waterDate,n)){toast('Enter a positive amount already consumed.');return}save(false);render();toast(n+' fl oz recorded.')}
else if(a==='water-undo'||a==='water-remove'){const entries=state.hydration?.[waterDate];const i=a==='water-undo'?(entries?.length??0)-1:Number(v);if(Array.isArray(entries)&&Number.isInteger(i)&&i>=0&&i<entries.length){entries.splice(i,1);if(!entries.length)delete state.hydration[waterDate];save(false);render();toast('Entry removed.')}}
else if(a==='save-water-target'){const n=Number($('#waterTarget').value);if(!Number.isFinite(n)||n<=0||n>128){toast('Choose a target from 1–128 fl oz.');return}(state.settings??={}).waterTarget=n;save(false);render();toast('Water target saved.')}
else if(a==='sauna-add'){const s=session(selected,type(selected),true);s.sauna=true;s.saunaRounds??=[];if(s.saunaRounds.length<50){s.saunaRounds.push({});save(false);render()}}
else if(a==='sauna-remove'){const s=existing(selected);const i=Number(v);if(Number.isInteger(i)&&i>=0&&i<saunaRounds(s).length){if(Object.values(s.saunaRounds[i]).some(v=>v!==''&&v!=null)&&!confirm('Remove this sauna session?'))return;s.saunaRounds.splice(i,1);save(false);render()}}
else if(a==='circuit-rounds'){
 const p=TYPES[type(selected)],n=Number(v);if(!p.circuit||p.optionalCircuit||![2,3].includes(n))return;
 const s=existing(selected);
 if(n===2&&p.ex.some(x=>(s.exercises?.[x.id]||[]).slice(2).some(r=>Object.values(r).some(v=>v!==''&&v!==false&&v!=null)))){toast('Round 3 already has logged data; it will be retained.');return}
 const ss=session(selected,type(selected),true);ss.circuitRounds=n;
 if(n===2)for(const x of p.ex)if(ss.exercises?.[x.id]?.length>2)ss.exercises[x.id].length=2;
 save(false);render();
}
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
function saveMedDetail(el){
 const f=el.dataset.field,d=el.dataset.date,k=el.dataset.med,field=f.slice(11),value=el.value;
 if(!validDate(d)||!['metformin','trt'].includes(k)||k==='trt'&&!isSunday(d)||medEntry(d)[k]!==true)return;
 if(field==='time'&&value!==''&&!/^([01]\d|2[0-3]):[0-5]\d$/.test(value))return;
 const r=((state.medDetails??={})[d]??={})[k]??={};
 r[field]=String(value).slice(0,field==='notes'?240:80);save(false);
}
document.addEventListener('input',ev=>{
const el=ev.target,f=el.dataset.field;if(!f||el.type==='checkbox'||f==='pull-method'||f==='pull-band')return;
if(el.type==='number'&&el.value!==''&&(!Number.isFinite(+el.value)||+el.value<0||(f==='rpe'||f==='cardio-rpe')&&+el.value>10)){return}
const value=el.type==='number'?(el.value===''?'':Number(el.value)):el.value;
if(['med-detail-dose','med-detail-time','med-detail-notes'].includes(f)){saveMedDetail(el)}
else if(f==='nutrition-creatine'||f==='nutrition-protein'){
 const d=el.dataset.date;if(!validDate(d))return;
 const k=f.slice(10),r=(state.nutrition??={})[d]??={};r[k]=value;
 if(!finiteEntry(r.creatine)&&!finiteEntry(r.protein))delete state.nutrition[d];
 save(false);
}
else if(['sauna-minutes','sauna-start','sauna-temperature','sauna-cooldown'].includes(f)){
 const s=existing(selected),i=Number(el.dataset.round),rows=saunaRounds(s);if(!Number.isInteger(i)||i<0||i>=rows.length)return;
 if(f==='sauna-start'&&value!==''&&!/^([01]\d|2[0-3]):[0-5]\d$/.test(value))return;
 rows[i][f.slice(6)]=value;save(false);updateSaunaTotals();
}
else if(['cardio-minutes','cardio-distance','cardio-hr','cardio-rpe'].includes(f)){cardioField(selected,el.dataset.cardio,f.slice(7),value)}
else if(f==='pull-bandnote'){setEntry(selected,'pullup',+el.dataset.set).bandNote=value;save(false)}
else if(f==='reps'||f==='weight'){setEntry(selected,el.dataset.ex,+el.dataset.set)[f]=value;save(false)}
else if(f.startsWith('metric-')){(state.metrics[selected]??={})[f.slice(7)]=value;save(false)}
else if(f.startsWith('goal-')){(state.goals[progressMonth]??={})[f.slice(5)]=value;save(false)}
else updateSessionField(f,value)
});
document.addEventListener('change',ev=>{
const el=ev.target,f=el.dataset.field;if(['med-detail-dose','med-detail-time','med-detail-notes'].includes(f)){saveMedDetail(el);return}if(el.id==='selectDate'){selectDate(el.value);return}
if(el.id==='waterDate'){if(validDate(el.value)&&el.value<=today()){waterDate=el.value;render()}return}
if(f==='pull-method'||f==='pull-band'){
 const i=Number(el.dataset.set);if(!Number.isInteger(i)||i<0||i>=12)return;
 const r=setEntry(selected,'pullup',i);
 if(f==='pull-method'){
   if(el.value&&!Object.hasOwn(PULL_METHODS,el.value))return;
   if(el.value){const old=pullMethod(r);r.assistMethod=el.value;if((el.value==='machine'||el.value==='other')&&(old==='strict'||old==='band'))r.weight='';if(el.value==='strict')r.weight=0;if(el.value==='band'){r.weight='';if(r.band===undefined)r.band='';}}
   else delete r.assistMethod;
 }else {if(el.value&&!Object.hasOwn(BANDS,el.value))return;r.band=el.value}
 save(false);render();return;
}
if(el.id==='checkinDate'){if(validDate(el.value)){selected=el.value;render()}return}
if(el.id==='workoutType'){if(Object.hasOwn(TYPES,el.value)){(state.days[selected]??={sessions:{}}).override=el.value;save(false);render()}return}
if((f==='reps'||f==='weight')&&el.type==='number'){if(TYPES[type(selected)].optionalCircuit)return;const ss=existing(selected);if(validRating(ss.ratings?.[el.dataset.ex])){const ex=TYPES[type(selected)].ex?.find(x=>x.id===el.dataset.ex);if(ex){const panel=el.closest('.exercise');const existingRatings=panel?.querySelector('.rating-panel');if(existingRatings){let ending=existingRatings.nextElementSibling;if(ending?.classList.contains('coach-tip')||ending?.classList.contains('coach-unavailable'))ending.remove();const hist=exerciseHistory(selected,ex.id,true);const rec=hist[0]?.date===selected?nextSuggestion(ex,hist):null;existingRatings.insertAdjacentHTML('afterend',rec?suggestionMarkup(ex,rec,'Next-session suggestion'):'<div class="small muted coach-unavailable">Log actual reps/time (load where applicable) and check off sets to receive a suggestion.</div>');}}}return}
if(el.type!=='checkbox'||!f)return;
if(f==='med-metformin'||f==='med-trt'){
 const d=el.dataset.date;if(!validDate(d)||f==='med-trt'&&!isSunday(d))return;
 const k=f.slice(4),r=(state.medications??={})[d]??={};if(el.checked)r[k]=true;else delete r[k];
 if(!Object.keys(r).length)delete state.medications[d];save(false);render();return;
}
if(f==='cardio-done'){cardioField(selected,el.dataset.cardio,'done',el.checked);render();return}
if(f==='circuit-enabled'){const p=TYPES[type(selected)];if(!p.optionalCircuit)return;const s=session(selected,type(selected),true);s.circuitEnabled=el.checked;save(false);render();return}
if(f==='exercise'){const ex=TYPES[type(selected)].ex?.find(x=>x.id===el.dataset.ex);if(ex)checkAll(selected,ex);return}
if(f==='setdone'){setEntry(selected,el.dataset.ex,+el.dataset.set).done=el.checked;save(false);render();return}
if(f==='mob'){const s=session(selected,type(selected),true);(s.mob??={})[el.dataset.mob]=el.checked;save(false);render();return}
if(f==='sauna'){const s=session(selected,type(selected),true);s.sauna=el.checked;if(el.checked&&!saunaRounds(s).length)s.saunaRounds=[{}];save(false);render()}
});
function download(name,data,mime){let u=URL.createObjectURL(new Blob([data],{type:mime})),a=document.createElement('a');a.href=u;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),1500);toast('Export prepared.')}
function exportCSV(){
 const header=['Date','Session','Completed','Exercise','Set','Reps/seconds','Weight or assistance (lb)','Set complete','Difficulty (1–5)','Cardio minutes','Distance mi','Avg HR','Effort','Notes','Weight lb','Waist in','Pull-ups','Push-ups','Hang seconds','Resting HR','Mobility movements completed','Sauna','Pull-up assistance method','Band color / description','Water intake fl oz','Pants size','Pants fit','Shirt size','Shirt fit','Belt notch','Clothing notes','Creatine (g)','Protein (g)','Sauna session','Sauna start time','Sauna duration (min)','Sauna temperature (F)','Sauna cooldown (min)','Metformin marked taken','TRT marked taken','Metformin dose','Metformin time','Metformin notes','TRT dose','TRT time','TRT notes','Cardio equipment','Cardio block','Cardio block complete'];
 const cells=[header],row=(columns={})=>{const r=Array(header.length).fill('');for(const [i,v] of Object.entries(columns))r[+i]=v??'';cells.push(r)};
 for(const d of Object.keys(state.days).sort()){
   for(const [t,s] of Object.entries(state.days[d].sessions||{})){
     const base={0:d,1:TYPES[t]?.name||t,2:!!s.complete};
     row({...base,9:s.minutes,10:s.distance,11:s.hr,12:s.rpe,13:s.notes,20:Object.keys(s.mob||{}).filter(k=>s.mob[k]).map(k=>MOB.find(x=>x[0]===k)?.[1]||k).join('; '),21:s.sauna?'Yes':''});
     for(const b of plannedBlocks(TYPES[t])){const r=cardioRecords(s)[b.id];if(r&&Object.values(r).some(v=>v!==''&&v!==null&&v!==undefined))row({...base,3:b.device==='bike'?'Peloton Bike':'Peloton Tread',9:r.minutes,10:r.distance,11:r.hr,12:r.rpe,46:b.device,47:b.label,48:!!r.done});}
     if(s.sauna)for(const [i,r] of saunaRounds(s).entries())row({...base,3:'Sauna',21:'Yes',33:i+1,34:r.start,35:r.minutes,36:r.temperature,37:r.cooldown});
     const ids=new Set([...Object.keys(s.exercises||{}),...Object.keys(s.ratings||{})]);
     for(const ex of ids){
       const common={...base,3:(TYPES[t]?.ex||[]).find(x=>x.id===ex)?.name||ex,8:s.ratings?.[ex]};
       const entries=s.exercises?.[ex]||[];
       if(!entries.length)row(common);
       for(const [i,r] of entries.entries())row({...common,4:i+1,5:r.reps,6:r.weight,7:!!r.done,22:ex==='pullup'?pullLabel(r):'',23:ex==='pullup'&&pullMethod(r)==='band'?bandLabel(r):''});
     }
   }
 }
 for(const d of metricRecords()){
   const r=state.metrics[d];row({0:d,1:'Check-in',14:r.weight,15:r.waist,16:r.pullups,17:r.pushups,18:r.hang,19:r.resthr});
 }
 for(const d of Object.keys(state.hydration||{}).sort())row({0:d,1:'Hydration',24:waterTotal(d)});
 for(const [m,r] of Object.entries(state.clothing||{}).sort())row({0:r.date,1:'Monthly clothing fitment',25:r.pantsSize,26:r.pantsFit,27:r.shirtSize,28:r.shirtFit,29:r.beltNotch,30:r.notes});
 for(const [d,r] of Object.entries(state.nutrition||{}).sort())row({0:d,1:'Daily nutrition',31:r.creatine,32:r.protein});
 for(const [d,r] of Object.entries(state.medications||{}).sort()){const a=r.metformin===true?medDetails(d,'metformin'):{},b=r.trt===true?medDetails(d,'trt'):{};row({0:d,1:'Medication log',38:r.metformin===true?'Yes':'',39:r.trt===true?'Yes':'',40:a.dose,41:a.time,42:a.notes,43:b.dose,44:b.time,45:b.notes})}
 const safe=x=>{let s=String(x??'');if(/^[=+@-]/.test(s))s="'"+s;return '"'+s.replaceAll('"','""')+'"'};
 download('Conquer-log-'+today()+'.csv',cells.map(r=>r.map(safe).join(',')).join('\r\n'),'text/csv;charset=utf-8');
}
function validBackup(p){if(!p||p.version!==1||!validDate(p.start)||!plain(p.days)||!plain(p.metrics)||!plain(p.goals)||p.settings!==undefined&&(!plain(p.settings)||p.settings.intensity!==undefined&&!Object.hasOwn(MODES,p.settings.intensity)||p.settings.waterTarget!==undefined&&(!finiteEntry(p.settings.waterTarget)||Number(p.settings.waterTarget)<=0||Number(p.settings.waterTarget)>128)))return false;if(p.medDetails!==undefined&&(!plain(p.medDetails)||Object.entries(p.medDetails).some(([d,r])=>!validDate(d)||!plain(r)||Object.entries(r).some(([k,x])=>!['metformin','trt'].includes(k)||!plain(x)||Object.entries(x).some(([f,v])=>!['dose','time','notes'].includes(f)||typeof v!=='string'||(f==='time'&&v!==''&&!/^([01]\d|2[0-3]):[0-5]\d$/.test(v)))))))return false;if(p.medications!==undefined&&(!plain(p.medications)||Object.entries(p.medications).some(([d,r])=>!validDate(d)||!plain(r)||Object.keys(r).some(k=>!['metformin','trt'].includes(k))||Object.values(r).some(v=>typeof v!=='boolean'))))return false;if(p.nutrition!==undefined&&(!plain(p.nutrition)||Object.entries(p.nutrition).some(([d,r])=>!validDate(d)||!plain(r)||Object.keys(r).some(k=>!['creatine','protein'].includes(k))||Object.values(r).some(v=>v!==''&&!finiteEntry(v)))))return false;if(p.hydration!==undefined&&(!plain(p.hydration)||Object.entries(p.hydration).some(([d,rows])=>!validDate(d)||!Array.isArray(rows)||rows.some(x=>!plain(x)||!finiteEntry(x.oz)||Number(x.oz)<=0||Number(x.oz)>256||typeof x.at!=='string'||!Number.isFinite(Date.parse(x.at))))))return false;if(p.clothing!==undefined&&(!plain(p.clothing)||Object.entries(p.clothing).some(([m,r])=>!plain(r)||!validDate(r.date)||month(r.date)!==m||Object.values(r).some(v=>typeof v!=='string'))))return false;for(const [d,b] of Object.entries(p.days)){if(!validDate(d)||!plain(b)||!plain(b.sessions)||b.override&&!Object.hasOwn(TYPES,b.override))return false;for(const [t,s] of Object.entries(b.sessions)){if(!Object.hasOwn(TYPES,t)||!plain(s)||s.exercises&&!plain(s.exercises)||s.mob&&!plain(s.mob)||s.saunaRounds!==undefined&&(!Array.isArray(s.saunaRounds)||s.saunaRounds.length>50||s.saunaRounds.some(r=>!plain(r)||Object.keys(r).some(k=>!['minutes','start','temperature','cooldown'].includes(k))||Object.entries(r).some(([k,v])=>v!==''&&(k==='start'?!/^([01]\d|2[0-3]):[0-5]\d$/.test(v):!finiteEntry(v)))))||s.cardioBlocks!==undefined&&(!plain(s.cardioBlocks)||Object.entries(s.cardioBlocks).some(([id,r])=>!plannedBlocks(TYPES[t]).some(b=>b.id===id)||!plain(r)||Object.entries(r).some(([k,v])=>!['minutes','distance','hr','rpe','done'].includes(k)||(k==='done'?typeof v!=='boolean':v!==''&&(!finiteEntry(v)||k==='rpe'&&Number(v)>10)))))||s.circuitRounds!==undefined&&![2,3].includes(s.circuitRounds)||s.circuitEnabled!==undefined&&typeof s.circuitEnabled!=='boolean'||s.ratings!==undefined&&(!plain(s.ratings)||Object.entries(s.ratings).some(([id,r])=>!TYPES[t].ex?.some(x=>x.id===id)||!validRating(r))))return false;for(const rows of Object.values(s.exercises||{}))if(!Array.isArray(rows)||rows.length>12||rows.some(r=>!plain(r)||r.assistMethod!==undefined&&!Object.hasOwn(PULL_METHODS,r.assistMethod)||r.band!==undefined&&r.band!==''&&!Object.hasOwn(BANDS,r.band)||r.bandNote!==undefined&&typeof r.bandNote!=='string'))return false}}for(const [d,m] of Object.entries(p.metrics)){if(!validDate(d)||!plain(m)||Object.values(m).some(v=>typeof v!=='number'&&typeof v!=='string'))return false}for(const [m,g] of Object.entries(p.goals)){if(!/^\d{4}-\d{2}$/.test(m)||!plain(g)||Object.values(g).some(v=>typeof v!=='number'&&typeof v!=='string'))return false}return true}
function plain(x){return !!x&&typeof x==='object'&&!Array.isArray(x)}
$('#importFile').addEventListener('change',async ev=>{const f=ev.target.files[0];ev.target.value='';if(!f)return;try{const p=JSON.parse(await f.text());if(!validBackup(p))throw Error('Invalid backup');if(!confirm('Replace this device’s current training log with this backup? Export your current data first if needed.'))return;state=p;save(false);render();toast('Backup restored.')}catch{toast('Could not import: choose a valid CONQUER backup.')}});
render();
