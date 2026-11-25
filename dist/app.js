import {listTrialLogs,trialLogFilename} from './study-logs.js';
import {DeliverySimulation} from './simulation/engine.js';
import {PEOPLE,deliveryPerson,SCENARIOS,SIMULATION_CONFIG,clockLabel,clockMinutes,LOCATIONS,deliveryPickup,DEFAULT_STUDY_ROOM,STUDY_ROOMS,SESSION_SCRIPTS} from './simulation/scenarios.js';
import {PixelOfficeMap} from './map/pixel-map.js';
import {portraitDataUrl,createRobotCanvas} from './map/art.js';

const $=selector=>document.querySelector(selector);
const $$=selector=>[...document.querySelectorAll(selector)];
const params=new URLSearchParams(location.search);
const trialId=params.get('trial');
const studyMode=params.get('study')==='1'||trialId!==null;
let condition=params.get('condition')==='baseline'?'baseline':'enhanced';
let scenarioId=SCENARIOS[params.get('scenario')]?params.get('scenario'):'urgency';
let participantId=(params.get('participant')||'').slice(0,40);
let studyRoom=STUDY_ROOMS.includes(params.get('room'))?params.get('room'):DEFAULT_STUDY_ROOM;
let scriptId=params.get('session')==='B'?'B':'A';
let speed=1,playing=true,selected='you',explanationOpen=true,map,simulation;
let renderedQueueKey='',uiTime=0,lastFrame=performance.now(),deliveredAt=null;
let confirmingHandoff=false;
let startedAtMs=null,currentSessionId='',lastRevision=0,wasExplanationVisible=false,explanationInView=false;
const portraits=Object.fromEntries(Object.keys(PEOPLE).map(id=>[id,portraitDataUrl(id)]));
const robotImage=createRobotCanvas().toDataURL('image/png');
let log=[];
try{const existing=JSON.parse(localStorage.getItem('mochi-events-v1')||'[]');if(Array.isArray(existing))log=existing.slice(-2000);}catch{}
function saveLog(){try{localStorage.setItem('mochi-events-v1',JSON.stringify(log.slice(-2000)));}catch{}}
function record(type,data={}){
  log.push({sessionId:currentSessionId,participantId,scenarioId,scriptId,studyRoom,condition,recordedAt:new Date().toISOString(),elapsedSeconds:simulation?.state.time||0,type,...data});
  if(log.length>2500)log=log.slice(-2000);
}
function announce(text){$('[data-announcement]').textContent=text;}
function ordinal(n){return n===1?'1st':n===2?'2nd':n===3?'3rd':`${n}th`;}
function minutesAt(seconds){return clockMinutes(seconds,{ceil:true,startedAtMs});}
function clock(seconds,options){return clockLabel(seconds,{...options,startedAtMs});}
function explanationVisibility(){
  const visible=!!simulation?.state.change&&condition==='enhanced'&&explanationOpen&&
    explanationInView&&document.visibilityState==='visible'&&!document.body.classList.contains('map-expanded');
  if(visible!==wasExplanationVisible){
    record(visible?'explanation_entered_viewport':'explanation_left_viewport',{minimumVisibleFraction:0.25});
    wasExplanationVisible=visible;saveLog();
  }
}
function collectEvents(){
  for(const event of simulation.drainEvents()){
    lastRevision=event.revision;record('simulation_event',{event});
    if(event.type==='delivery_arrived'&&event.orderId==='you'){
      announce(`Your ${itemName('you').toLowerCase()} has arrived at ${studyRoom}. Confirm once you’ve taken it.`);
      saveLog();
    }
    if(event.type==='queue_reordered'||event.type==='arrival_updated'){
      $('[data-delay-notice]').hidden=false;$('[data-delay-notice]').textContent=`Arrival updated · ${clock(event.newEta,{ceil:true})}`;
      const added=minutesAt(event.newEta)-minutesAt(event.previousEta);
      announce(condition==='enhanced'?`${event.title}. You moved from ${ordinal(event.previousPosition)} to ${ordinal(event.newPosition)}. Updated arrival ${clock(event.newEta,{ceil:true})}, ${added} minute${added===1?'':'s'} later.`:`Your estimated arrival has updated to ${clock(event.newEta,{ceil:true})}.`);
      saveLog();
    }
    if(event.type==='delivery_completed'&&event.orderId==='you'){
      deliveredAt=event.simulationSeconds;
      announce('Pickup confirmed. Delibird is continuing its deliveries.');
      saveLog();
    }
    if(event.type==='session_completed'){playing=false;announce('The delivery scenario is complete.');saveLog();}
  }
  explanationVisibility();
}
function resetScenario(id=scenarioId){
  if(trialId!==null)return;
  if(simulation)record('scenario_restarted');
  const runId=globalThis.crypto?.randomUUID?.().slice(0,8)||Math.random().toString(36).slice(2,10);
  scenarioId=id;currentSessionId=`delibird-${Date.now().toString(36)}-${runId}`;
  startedAtMs=studyMode?Date.now():null;
  simulation=new DeliverySimulation({scenarioId,sessionId:currentSessionId,scriptId,studyRoom});
  confirmingHandoff=false;$('[data-handoff-error]').hidden=true;
  playing=true;$('[data-delay-notice]').hidden=true;selected='you';deliveredAt=null;renderedQueueKey='';lastRevision=0;wasExplanationVisible=false;
  explanationOpen=true;$('[data-reason-body]').hidden=false;$('[data-reason-toggle]').setAttribute('aria-expanded','true');$('[data-reason-toggle]').textContent='−';
  $('[data-study-script]').value=scriptId;$('[data-study-room]').value=studyRoom;$('[data-scenario]').value=scenarioId;$('[data-link-output]').hidden=true;
  collectEvents();render(simulation.getSnapshot());map?.select('you');lastFrame=performance.now();saveLog();
}
function selectPerson(id,source='queue'){
  if(!simulation||!PEOPLE[id])return;selected=id;map?.select(id);
  record('destination_selected',{orderId:id,source});render(simulation.getSnapshot());
}
function itemName(id){
  const script=SESSION_SCRIPTS[scriptId];
  if(id==='you')return script.item;
  return deliveryPerson(id,scriptId).item;
}
function renderQueue(s){
  const key=`${studyRoom}|${s.queue.join(',')}|${s.robot.mode}|${s.activeOrderId}`;
  if(key!==renderedQueueKey){
    const focused=document.activeElement?.dataset?.select;
    $('[data-queue]').innerHTML=s.queue.length?s.queue.map((id,index)=>{
      const p=deliveryPerson(id,scriptId),item=itemName(id),active=index===0,urgent=id==='alex'||id==='erin';
      const tag=active?(s.robot.mode==='collecting'?'Collecting':s.robot.mode==='handoff'?'At destination':!s.itemCollected?'To pickup':'Delivering'):urgent?'Urgent':id==='you'?'Your request':index===1?'Up next':'';
      return `<li><button type="button" class="queue-item ${id==='you'?'is-you':''} ${active?'is-active':''}" data-select="${id}" aria-label="${index+1}. ${p.name}, ${item}, ${id==='you'?studyRoom:p.room}. ${tag}"><span class="queue-number">${String(index+1).padStart(2,'0')}</span><img class="queue-person" src="${portraits[id]}" alt="" width="28" height="31"><span class="queue-copy"><span class="queue-name">${p.name}${tag?`<span class="queue-item-tag ${urgent?'urgent':''}">${tag}</span>`:''}</span><span class="queue-item-name">${item}</span><span class="queue-room">${p.pickupLabel??LOCATIONS[deliveryPickup(id,scriptId)].name} → ${id==='you'?studyRoom:p.room}</span></span><span class="queue-eta" data-queue-eta="${id}"></span></button></li>`;
    }).join(''):'<li class="queue-empty">All parcels delivered. A little quieter, for now.</li>';
    if(focused)$(`[data-select="${focused}"]`)?.focus({preventScroll:true});
    renderedQueueKey=key;
  }
  for(const el of $$('[data-select]')){el.classList.toggle('is-selected',el.dataset.select===selected);el.setAttribute('aria-pressed',String(el.dataset.select===selected));}
  for(const el of $$('[data-queue-eta]'))el.textContent=s.activeOrderId===el.dataset.queueEta&&s.robot.mode==='handoff'?'Now':s.awaitingConfirmation?'On hold':clock(s.forecast[el.dataset.queueEta],{ceil:true});
  $('[data-queue-count]').textContent=`${Math.max(0,s.queue.length-1)} waiting`;
  $('[data-completed-note]').hidden=!s.completed.length;
  $('[data-completed-note]').textContent=`✓ ${s.completed.length} deliver${s.completed.length===1?'y':'ies'} completed`;
}
function render(s){
  const baseline=condition==='baseline';
  document.body.classList.toggle('baseline-mode',baseline);
  const delivered=s.completed.includes('you'),atDesk=s.activeOrderId==='you'&&s.robot.mode==='handoff';
  $$('[data-study-destination]').forEach(el=>el.textContent=studyRoom);
  const alert=$('[data-arrival-confirmation]');
  if(alert.hidden&&s.awaitingConfirmation&&document.body.classList.contains('map-expanded'))setMapExpanded(false);
  alert.hidden=!s.awaitingConfirmation;
  $('[data-confirm-handoff]').disabled=confirmingHandoff;
  if(delivered){
    confirmingHandoff=false;
    $('[data-handoff-error]').hidden=true;
  }
  const item=itemName('you');
  $$('[data-study-item]').forEach(el=>el.textContent=item);
  const yourEta=s.forecast.you;
  if(!studyMode)$('[data-clock]').textContent=clock(s.time);
  $('[data-eta-label]').textContent=delivered?'Delivered at':atDesk?`Delibird is at ${studyRoom}`:'Estimated arrival';
  $('[data-eta]').textContent=delivered?clock(deliveredAt??s.time):atDesk?'Here now':clock(yourEta,{ceil:true});
  const place=s.queue.indexOf('you')+1;
  $('[data-position]').textContent=`${ordinal(place)} in line`;
  $('[data-position]').hidden=condition==='baseline'||delivered||atDesk;
  $('[data-wait]').hidden=delivered||atDesk;
  $('[data-wait]').textContent=delivered||atDesk?'':`About ${Math.max(1,Math.ceil((yourEta-s.time)/60))} min`;
  if(condition==='enhanced')renderQueue(s);
  if(s.awaitingConfirmation||delivered)$('[data-delay-notice]').hidden=true;
  $('[data-reason-card]').hidden=!s.change||condition==='baseline';
  if(s.change){
    const c=s.change,added=minutesAt(c.newEta)-minutesAt(c.previousEta);
    $('[data-reason-title]').textContent=c.title;$('[data-reason-text]').textContent=c.summary;
    $('[data-position-change]').textContent=`Your position: ${ordinal(c.previousPosition)} → ${ordinal(c.newPosition)}`;
    $('[data-eta-change]').textContent=`ETA: ${clock(c.previousEta,{ceil:true})} → ${clock(c.newEta,{ceil:true})} (+${added} min)`;
    $('[data-change-time]').textContent=`Changed at ${clock(c.at)} · ${delivered?'Your parcel is now delivered':'Your request remains scheduled'}`;
  }
  const collecting=!s.finished&&!s.itemCollected;
  const status=$('[data-map-status]');
  status.hidden=!baseline;
  if(baseline){
    const phase=s.activeOrderId==='you'
      ? atDesk?`Delibird is at ${studyRoom}`:s.itemCollected?'Delibird is delivering your item':'Delibird is preparing your delivery'
      : 'Delibird is making other deliveries';
    status.textContent=s.finished?'All deliveries complete':!playing?'Simulation paused':phase;
  }
  if(!baseline){
    const current=deliveryPerson(s.activeOrderId,scriptId),pickup=LOCATIONS[deliveryPickup(s.activeOrderId,scriptId)];
    const recipient=s.activeOrderId==='you'?'you':current?.name;
    $('[data-next-stop]').textContent=s.finished?'All done, for now.':collecting?(current.pickupLabel??pickup.name):s.activeOrderId==='you'?studyRoom:current.room;
    $('[data-next-description]').textContent=s.finished?'Every parcel has found its person.':collecting?`${s.robot.mode==='collecting'?'Collecting':'Picking up'} ${itemName(s.activeOrderId).toLowerCase()}`:s.robot.mode==='handoff'?`Handing over ${itemName(s.activeOrderId).toLowerCase()} to ${recipient}`:`Delivering ${itemName(s.activeOrderId).toLowerCase()} to ${recipient}`;
    $('[data-robot-state]').textContent=s.finished?'Taking a break':!playing?'Paused':s.robot.mode==='collecting'?'Collecting item':s.robot.mode==='handoff'?'At the delivery point':'On the move';
  }
  $('[data-play-label]').textContent=s.finished?'Replay':playing?'Pause':'Play';$('[data-play-icon]').textContent=playing?'Ⅱ':'▶';
  $('[data-trigger]').disabled=s.eventApplied||s.finished||s.canTriggerIncident===false;
  $('[data-trigger]').textContent=s.eventApplied?'Change applied ✓':'Next change ↗';
  $('[data-event-status]').textContent=s.finished?'Scenario complete · Restart to explore again':s.nextIncidentAt===null?'Scripted change applied':`Script ${scriptId} · Next change at ${clock(s.nextIncidentAt)}`;
  $('[data-selected-location]').textContent=selected==='you'?`Your delivery point · ${studyRoom}`:`${deliveryPerson(selected,scriptId).name} · ${deliveryPerson(selected,scriptId).room}`;
  $$('[data-enhanced]').forEach(el=>el.hidden=baseline);
  $$('[data-condition]').forEach(el=>el.setAttribute('aria-pressed',String(el.dataset.condition===condition)));
}
function changeCondition(next){
  if(trialId!==null||next===condition)return;const previous=condition;condition=next;record('condition_changed',{previousCondition:previous});
  render(simulation.getSnapshot());map?.update(simulation.getSnapshot(),condition);explanationVisibility();saveLog();
  announce(condition==='baseline'?'Map-only view selected.':'View with explanations selected.');
}
function setZoom(value){
  if(!map?.ready)return;
  const zoom=map.setZoom(value);$('[data-zoom-out]').disabled=zoom<=1;$('[data-zoom-in]').disabled=zoom>=3;
  $('[data-pan-hint]').hidden=zoom<=1;
  record('map_zoom_changed',{zoom});
}

$$('[data-robot-image]').forEach(img=>img.src=robotImage);
document.body.classList.toggle('study-mode',studyMode);
if(studyMode){
  const headerClock=$('[data-clock]');
  const updateHeaderClock=()=>{headerClock.textContent=clockLabel(0,{startedAtMs:Date.now()});};
  headerClock.nextElementSibling.textContent='Current time · KST';
  updateHeaderClock();
  setInterval(updateHeaderClock,1000);
  document.addEventListener('visibilitychange',updateHeaderClock);
}
$('[data-participant]').value=participantId;
$('[data-queue]').addEventListener('click',event=>{const button=event.target.closest('[data-select]');if(button)selectPerson(button.dataset.select);});
$('[data-play]').addEventListener('click',()=>{
  if(trialId!==null)return;
  if(simulation.state.finished){resetScenario();return;}
  playing=!playing;record(playing?'playback_resumed':'playback_paused');render(simulation.getSnapshot());lastFrame=performance.now();saveLog();
});
$('[data-restart]').addEventListener('click',()=>resetScenario());
$('[data-study-script]').addEventListener('change',event=>{scriptId=event.target.value;resetScenario();});
$('[data-study-room]').addEventListener('change',event=>{studyRoom=event.target.value;resetScenario();});
$('[data-scenario]').addEventListener('change',event=>resetScenario(event.target.value));
$('[data-speed]').addEventListener('change',event=>{speed=Number(event.target.value);record('playback_speed_changed',{speed});});
$('[data-trigger]').addEventListener('click',()=>{if(trialId!==null)return;simulation.applyPriorityEvent();collectEvents();render(simulation.getSnapshot());map?.update(simulation.getSnapshot(),condition);});
$('[data-reason-toggle]').addEventListener('click',()=>{
  explanationOpen=!explanationOpen;$('[data-reason-body]').hidden=!explanationOpen;
  $('[data-reason-toggle]').setAttribute('aria-expanded',String(explanationOpen));$('[data-reason-toggle]').setAttribute('aria-label',explanationOpen?'Collapse explanation':'Expand explanation');$('[data-reason-toggle]').textContent=explanationOpen?'−':'+';
  record('explanation_toggled',{expanded:explanationOpen});explanationVisibility();
});
$$('[data-settings-open]').forEach(el=>el.addEventListener('click',()=>{
  updateLogPicker();
  $('[data-settings-dialog]').showModal();
  record('study_options_opened');
}));
$('[data-settings-close]').addEventListener('click',()=>$('[data-settings-dialog]').close());
$$('[data-condition]').forEach(el=>el.addEventListener('click',()=>changeCondition(el.dataset.condition)));
$('[data-participant]').addEventListener('change',event=>{participantId=event.target.value.trim().slice(0,40);record('participant_code_changed');});
$('[data-study-link]').addEventListener('click',()=>{
  const url=new URL(location.href);url.search='';url.searchParams.set('study','1');url.searchParams.set('condition',condition);url.searchParams.set('scenario',scenarioId);url.searchParams.set('session',scriptId);url.searchParams.set('room',studyRoom);if(participantId)url.searchParams.set('participant',participantId);
  const output=$('[data-link-output]');output.hidden=false;output.value=url.href;output.focus();output.select();record('study_link_created');
});
function updateLogPicker(){
  const select=$('[data-log-trial]');
  const selectedTrial=select.value;
  const trials=listTrialLogs(log);
  select.replaceChildren(...trials.map(trial=>{
    const option=document.createElement('option');
    option.value=trial.sessionId;
    option.textContent=`${trial.participantId||'Demo'} · ${trial.scriptId} · ${trial.condition} · ${trial.studyRoom||'Room unknown'} · ${trial.sessionId.slice(0,8)}`;
    return option;
  }));
  if(trials.some(trial=>trial.sessionId===selectedTrial))select.value=selectedTrial;
  $('[data-export]').disabled=!trials.length;
}
$('[data-export]').addEventListener('click',()=>{
  const trial=listTrialLogs(log).find(entry=>entry.sessionId===$('[data-log-trial]').value);
  if(!trial)return;
  const {records,shared,...metadata}=trial;
  const payload={schemaVersion:2,exportedAt:new Date().toISOString(),trial:metadata,records};
  const url=URL.createObjectURL(new Blob([JSON.stringify(payload,null,2)],{type:'application/json'}));
  const a=document.createElement('a');a.href=url;a.download=trialLogFilename(trial);a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
});
$('[data-zoom-in]').addEventListener('click',()=>setZoom((map?.zoom||1)+.25));
$('[data-zoom-out]').addEventListener('click',()=>setZoom((map?.zoom||1)-.25));
$('[data-zoom-fit]').addEventListener('click',()=>setZoom(1));
$('[data-locate]').addEventListener('click',()=>{selectPerson('you','find_my_room');map?.focusLocation('you');setZoom(1.5);});
function setMapExpanded(expanded){
  document.body.classList.toggle('map-expanded',expanded);
  $('[data-map-expand]').setAttribute('aria-pressed',String(expanded));
  $('[data-map-expand]').setAttribute('aria-label',expanded?'Show delivery panel':'Hide delivery panel');
  map?.resize();
  explanationVisibility();
}
$('[data-map-expand]').addEventListener('click',()=>{
  const expanded=!document.body.classList.contains('map-expanded');
  setMapExpanded(expanded);
  record('map_expansion_changed',{expanded});
});
$('[data-confirm-handoff]').addEventListener('click',async event=>{
  if(confirmingHandoff||!simulation?.state.awaitingConfirmation)return;
  confirmingHandoff=true;
  const button=event.currentTarget,errorNotice=$('[data-handoff-error]');
  button.disabled=true;errorNotice.hidden=true;
  record('handoff_confirmation_clicked');saveLog();
  try{
    if(trialId===null){
      simulation.confirmHandoff();
      collectEvents();render(simulation.getSnapshot());
    }else{
      const response=await fetch(`/api/trials/${encodeURIComponent(trialId)}/confirm-handoff`,{
        method:'POST',headers:{'Content-Type':'application/json'},signal:AbortSignal.timeout(5000)
      });
      if(!response.ok)throw new Error('Confirmation failed');
    }
  }catch{
    confirmingHandoff=false;
    button.disabled=false;
    errorNotice.textContent='Pickup couldn’t be confirmed. Try again.';
    errorNotice.hidden=false;
  }
});
if(typeof IntersectionObserver!=='undefined'){
  const explanationObserver=new IntersectionObserver(([entry])=>{
    explanationInView=entry.isIntersecting&&entry.intersectionRatio>=0.25;
    explanationVisibility();
  },{threshold:0.25});
  explanationObserver.observe($('[data-reason-body]'));
}
document.addEventListener('visibilitychange',()=>{record('page_visibility_changed',{visibility:document.visibilityState});explanationVisibility();saveLog();});
window.addEventListener('pagehide',saveLog);

function applyTrialState({config,snapshot,events,notifications=[]}){
  const status=$('[data-map-status]');
  if(!currentSessionId){
    ({condition,participantId,scenarioId,scriptId}=config);
    studyRoom=config.studyRoom??DEFAULT_STUDY_ROOM;
    currentSessionId=trialId;
    record('trial_map_opened',{elapsedSeconds:snapshot?.time??0,startedAtMs:config.startedAtMs});
    saveLog();
  }
  if(snapshot){
    startedAtMs=config.startedAtMs;
    simulation={state:snapshot,getSnapshot:()=>snapshot,drainEvents:()=>events};
    playing=!snapshot.finished;
    collectEvents();
    for(const notification of notifications){
      if(log.some(entry=>entry.notificationId===notification.eventId))continue;
      record('slack_notification_accepted',{
        notificationId:notification.eventId,kind:notification.kind,
        acceptedAt:notification.acceptedAt,acceptedElapsedSeconds:notification.elapsedSeconds
      });
      saveLog();
    }
    render(snapshot);
    map?.update(snapshot,condition,{smooth:true});
    $('[data-eta]').closest('.your-delivery').hidden=false;
  }else{
    status.hidden=false;
    status.textContent='Waiting for trial to start';
  }
  return !!snapshot?.finished;
}

function connectTrialStream(){
  if(typeof EventSource==='undefined'){syncTrial();return;}
  const source=new EventSource(`/api/trials/${encodeURIComponent(trialId)}/stream?after=${lastRevision}`);
  let timeout;
  const fallback=()=>{
    clearTimeout(timeout);
    source.close();
    syncTrial();
  };
  function watchStream(){
    clearTimeout(timeout);
    timeout=setTimeout(fallback,4000);
  }
  source.onmessage=message=>{
    try{
      if(applyTrialState(JSON.parse(message.data))){
        clearTimeout(timeout);
        source.close();
      }else{
        watchStream();
      }
    }catch{
      fallback();
    }
  };
  source.onerror=()=>{
    if(source.readyState===EventSource.CLOSED)fallback();
  };
  watchStream();
}

async function syncTrial(){
  const status=$('[data-map-status]');
  try{
    const response=await fetch(`/api/trials/${encodeURIComponent(trialId)}?after=${lastRevision}`,{signal:AbortSignal.timeout(5000)});
    if(response.status===404){
      status.hidden=false;
      status.textContent='Trial link unavailable';
      announce('This trial link is unavailable. Ask the researcher for a new link.');
      return;
    }
    if(!response.ok)throw new Error('Trial request failed');
    if(applyTrialState(await response.json()))return;
  }catch{
    status.hidden=false;
    status.textContent='Reconnecting to trial…';
  }
  // Schedule after completion so slow reads cannot overwrite newer snapshots.
  setTimeout(syncTrial,100);
}

if(trialId!==null){
  $('[data-eta]').closest('.your-delivery').hidden=true;
  $$('[data-enhanced]').forEach(el=>el.hidden=true);
  $('[data-map-status]').hidden=false;
  $('[data-map-status]').textContent='Connecting to trial…';
  connectTrialStream();
}else{
  resetScenario();
}

async function bootMap(){
  try{
    if(!window.PIXI&&document.readyState!=='complete')await new Promise(resolve=>window.addEventListener('load',resolve,{once:true}));
    map=new PixelOfficeMap($('[data-map-host]'),{onSelect:id=>selectPerson(id,'map'),onPan:camera=>record('map_panned',{camera})});await map.init();
    $('[data-map-loading]').hidden=true;if(simulation)map.update(simulation.getSnapshot(),condition);setZoom(1);
    record('map_ready',{renderer:map.rendererName,version:window.PIXI?.VERSION||'compatibility'});
  }catch(error){
    playing=false;const loading=$('[data-map-loading]');loading.classList.add('map-error');loading.replaceChildren();
    const title=document.createElement('strong');title.textContent='The office map could not start.';
    const detail=document.createElement('span');detail.textContent='Try a browser with WebGL enabled. The delivery queue is still available.';
    const retry=document.createElement('button');retry.className='secondary-button';retry.textContent='Reload map';retry.addEventListener('click',()=>location.reload());loading.append(title,detail,retry);
    record('map_initialization_error',{message:error.message});console.error('Delibird map:',error);if(simulation)render(simulation.getSnapshot());
  }
}
bootMap();
function frame(now){
  const delta=Math.max(0,(now-lastFrame)/1000);lastFrame=now;
  if(playing&&!simulation.state.finished)simulation.advance(delta*(studyMode?1:SIMULATION_CONFIG.secondsPerRealSecond)*speed);
  collectEvents();const snapshot=simulation.getSnapshot();map?.update(snapshot,condition);
  if(now-uiTime>180){render(snapshot);uiTime=now;}
  requestAnimationFrame(frame);
}
if(trialId===null)requestAnimationFrame(frame);

// Narrow development adapter. A real integration must keep the authoritative clock on the server.
if(trialId===null)window.delibirdDemo=Object.freeze({
  getSnapshot:()=>simulation.getSnapshot(),
  getState:()=>({scriptId,condition,scenarioId,playing,speed,selected,revision:lastRevision}),
  triggerPriorityChange:()=>{const changed=simulation.applyPriorityEvent();collectEvents();render(simulation.getSnapshot());return changed;},
  reset:(id=scenarioId)=>resetScenario(id),
  setCondition:next=>{if(!['baseline','enhanced'].includes(next))throw new Error('Unknown condition');changeCondition(next);},
  getEventLog:()=>JSON.parse(JSON.stringify(log))
});

// Compatibility for the original development adapter name.
window.mochiDemo=window.delibirdDemo;
