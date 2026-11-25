import {WORLD,LOCATIONS,PEOPLE,deliveryPerson,deliveryDestination} from '../simulation/scenarios.js';
import {createOfficeCanvas,createPersonCanvas,createRobotCanvas} from './art.js';
import {HALLS,ROOMS,SEATS,DEFAULT_STUDY_ROOM} from '../simulation/floor.js';
const BACKGROUND_PEOPLE=[['leo',765,788],['alex',837,788],['nina',909,788],['sam',981,788],
  ['ivy',1053,826],['maya',833,392],['nina',944,445],['alex',833,498]];
const ROBOT_SIZE=26;
const floorRects=[...HALLS,...ROOMS.map(([,x,y,w,h])=>[x,y,w,h])];
const floorPadding=12;
const floorBounds={
  left:Math.min(...floorRects.map(([x])=>x))-floorPadding,
  top:Math.min(...floorRects.map(([,y])=>y))-floorPadding,
  right:Math.max(...floorRects.map(([x,,w])=>x+w))+floorPadding,
  bottom:Math.max(...floorRects.map(([,y,,h])=>y+h))+floorPadding
};
const floorCenter={x:(floorBounds.left+floorBounds.right)/2,y:(floorBounds.top+floorBounds.bottom)/2};

function cameraOffset(inset,available,min,max,focus,scale){
  const scaledSize=(max-min)*scale;
  const centered=(available-scaledSize)/2;
  const panned=Math.max(available-scaledSize,Math.min(0,available/2-(focus-min)*scale));
  return Math.round(inset-min*scale+(scaledSize>available?panned:centered));
}

/** Rendering adapter: PixiJS/WebGL when available, identical Canvas 2D art otherwise. */
export class PixelOfficeMap {
  constructor(host,{onSelect=()=>{},onPan=()=>{}}={}){
    this.positions={...Object.fromEntries(Object.keys(PEOPLE).filter(id=>id!=='you').map(id=>[id,SEATS[id]])),you:SEATS[DEFAULT_STUDY_ROOM]};
    this.host=host;this.onSelect=onSelect;this.onPan=onPan;this.zoom=1;this.selected='you';
    this.cameraFocus={...floorCenter};this.ready=false;
    this.reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  }
  async init(){
    this.officeArt=createOfficeCanvas();this.peopleArt={};this.robotArt={};
    for(const id of Object.keys(PEOPLE))this.peopleArt[id]=[0,1,2].map(f=>createPersonCanvas(id,f));
    for(const direction of ['down','up','left','right'])this.robotArt[direction]=[0,1,2,3].map(f=>createRobotCanvas(direction,f));
    this.handoffArt=[0,1].map(f=>createRobotCanvas('down',f,true));
    try{await this.initPixi();}
    catch(error){
      try{this.app?.destroy(true);}catch{}
      this.app=null;this.canvas=document.createElement('canvas');this.context=this.canvas.getContext('2d');
      if(!this.context)throw new Error('Neither WebGL nor Canvas 2D is available');
      this.rendererName='Canvas 2D compatibility';console.info('Delibird uses the Canvas 2D compatibility renderer:',error.message);
    }
    this.canvas.setAttribute('aria-label','Pixel-art map of Engineering Hall, second floor. Delibird follows the corridors. When zoomed, drag or use arrow keys to pan.');
    this.canvas.setAttribute('role','img');this.canvas.setAttribute('tabindex','0');
    this.host.prepend(this.canvas);this.createLabels();this.installControls();
    this.ready=true;this.observer=new ResizeObserver(()=>this.resize());this.observer.observe(this.host);this.resize();return this;
  }
  async initPixi(){
    const P=window.PIXI;if(!P)throw new Error('The local PixiJS bundle did not load');
    this.P=P;this.app=new P.Application();
    await this.app.init({width:WORLD.width,height:WORLD.height,antialias:false,backgroundAlpha:0,resolution:1,roundPixels:true,preference:'webgl',autoStart:false});
    this.canvas=this.app.canvas;this.rendererName='PixiJS WebGL';this.world=new P.Container();this.app.stage.addChild(this.world);
    const texture=canvas=>{const t=P.Texture.from(canvas);t.source.scaleMode='nearest';return t;};
    this.world.addChild(new P.Sprite(texture(this.officeArt)));
    this.routeGraphics=new P.Graphics();this.world.addChild(this.routeGraphics);this.selectionGraphics=new P.Graphics();this.world.addChild(this.selectionGraphics);
    for(const [id,x,y] of BACKGROUND_PEOPLE){const npc=new P.Sprite(texture(this.peopleArt[id][0]));npc.anchor.set(.5,1);npc.position.set(x,y);this.world.addChild(npc);}
    this.characters={};this.characterTextures={};this.robotTextures={};
    for(const id of Object.keys(PEOPLE)){
      this.characterTextures[id]=this.peopleArt[id].map(texture);const sprite=new P.Sprite(this.characterTextures[id][0]);sprite.anchor.set(.5,1);sprite.position.set(this.positions[id].x,this.positions[id].y);this.world.addChild(sprite);this.characters[id]=sprite;
    }
    for(const direction of Object.keys(this.robotArt))this.robotTextures[direction]=this.robotArt[direction].map(texture);
    this.handoffTextures=this.handoffArt.map(texture);this.robot=new P.Sprite(this.robotTextures.down[0]);this.robot.anchor.set(.5,.82);this.robot.scale.set(ROBOT_SIZE/36);this.world.addChild(this.robot);
  }
  createLabels(){
    this.labels=document.createElement('div');this.labels.className='world-labels';this.labels.setAttribute('aria-hidden','true');this.host.append(this.labels);
    this.roomLabels=ROOMS.map(([name,x,y,w,h,kind])=>{
      const el=document.createElement('span');
      const landmark=kind==='study'||kind==='cafe'||name==='D201'||name==='D202';
      el.className=landmark?'room-label building-landmark':'building-room-label';
      if(kind==='study')el.dataset.room=name;
      el.textContent=name;this.labels.append(el);return {el,x:x+w/2,y:y+(landmark?11:Math.min(h/2,12))};
    });
    this.nameLabels={};
    for(const [id,pos] of Object.entries(this.positions)){
      const el=document.createElement('span');el.className=`person-label ${id==='you'?'is-you':''}`;el.innerHTML=`${PEOPLE[id].shortName}<b></b>`;this.labels.append(el);this.nameLabels[id]={el,x:pos.x,y:pos.y+8};
    }
    this.robotLabel=document.createElement('span');this.robotLabel.className='robot-label';this.robotLabel.textContent='Delibird';this.labels.append(this.robotLabel);
  }
  resize(){
    if(!this.ready)return;
    const w=this.host.clientWidth,h=this.host.clientHeight;if(!w||!h)return;
    if(this.app)this.app.renderer.resize(w,h);else{this.canvas.width=w;this.canvas.height=h;}
    // Keep the office visible around floating panels; this changes only the camera.
    const style=getComputedStyle(this.host);
    const inset=name=>{const value=style.getPropertyValue(name).trim();
      if(!value)return 0;
      // Resolve viewport units and calc() through the browser's layout engine.
      const probe=document.createElement('div');probe.style.cssText=`position:absolute;width:${value};height:0;visibility:hidden;pointer-events:none`;
      this.host.append(probe);const pixels=probe.getBoundingClientRect().width;probe.remove();return pixels;
    };
    const left=inset('--map-left'),right=inset('--map-right'),top=inset('--map-top'),bottom=inset('--map-bottom');
    const availableW=Math.max(100,w-left-right),availableH=Math.max(100,h-top-bottom);
    this.scale=Math.min(availableW/(floorBounds.right-floorBounds.left),availableH/(floorBounds.bottom-floorBounds.top))*this.zoom;
    const focus=this.zoom>1?this.cameraFocus:floorCenter;
    this.offsetX=cameraOffset(left,availableW,floorBounds.left,floorBounds.right,focus.x,this.scale);
    this.offsetY=this.zoom>1
      ?cameraOffset(top,availableH,floorBounds.top,floorBounds.bottom,focus.y,this.scale)
      :Math.round(top-floorBounds.top*this.scale);
    if(this.app){this.world.scale.set(this.scale);this.world.position.set(this.offsetX,this.offsetY);}
    this.placeLabels();this.paint();
  }
  placeLabels(){
    const place=({el,x,y})=>{el.style.left=`${Math.round(this.offsetX+x*this.scale)}px`;el.style.top=`${Math.round(this.offsetY+y*this.scale)}px`;};
    this.roomLabels.forEach(place);Object.values(this.nameLabels).forEach(place);
  }
  installControls(){
    const canvas=this.canvas;
    canvas.addEventListener('pointerdown',e=>{if(this.zoom<=1||e.button!==0)return;this.dragMoved=false;this.drag={id:e.pointerId,x:e.clientX,y:e.clientY,focus:{...this.cameraFocus}};canvas.setPointerCapture(e.pointerId);});
    canvas.addEventListener('pointermove',e=>{
      if(!this.drag||this.drag.id!==e.pointerId)return;
      const dx=e.clientX-this.drag.x,dy=e.clientY-this.drag.y;if(Math.hypot(dx,dy)>4)this.dragMoved=true;
      this.host.classList.toggle('is-dragging',this.dragMoved);
      this.cameraFocus={x:Math.max(0,Math.min(WORLD.width,this.drag.focus.x-dx/this.scale)),y:Math.max(0,Math.min(WORLD.height,this.drag.focus.y-dy/this.scale))};this.resize();
    });
    const end=e=>{if(!this.drag)return;if(this.dragMoved)this.onPan({...this.cameraFocus});this.drag=null;this.host.classList.remove('is-dragging');if(canvas.hasPointerCapture(e.pointerId))canvas.releasePointerCapture(e.pointerId);};
    canvas.addEventListener('pointerup',end);canvas.addEventListener('pointercancel',end);
    canvas.addEventListener('click',e=>{
      if(this.dragMoved){this.dragMoved=false;return;}
      const box=canvas.getBoundingClientRect(),x=(e.clientX-box.left-this.offsetX)/this.scale,y=(e.clientY-box.top-this.offsetY)/this.scale;
      for(const [id,p] of Object.entries(this.positions)){if(this.personSelectable(id)&&Math.hypot(x-p.x,y-(p.y-13))<27){this.onSelect(id);return;}}
    });
    canvas.addEventListener('keydown',e=>{
      const directions={ArrowLeft:[-70,0],ArrowRight:[70,0],ArrowUp:[0,-70],ArrowDown:[0,70]};
      if(this.zoom>1&&directions[e.key]){e.preventDefault();const [x,y]=directions[e.key];this.cameraFocus.x=Math.max(0,Math.min(WORLD.width,this.cameraFocus.x+x));this.cameraFocus.y=Math.max(0,Math.min(WORLD.height,this.cameraFocus.y+y));this.resize();this.onPan({...this.cameraFocus});}
    });
  }
  setZoom(value){this.zoom=Math.max(1,Math.min(3,value));this.host.classList.toggle('is-zoomed',this.zoom>1);this.resize();return this.zoom;}
  focusLocation(id){if(id==='you')id=this.snapshot?.studyRoom??DEFAULT_STUDY_ROOM;id=deliveryDestination(id,this.snapshot?.scriptId);if(LOCATIONS[id]){this.cameraFocus={...LOCATIONS[id].position};this.resize();}}
  select(id){this.selected=id;if(this.snapshot)this.update(this.snapshot,this.condition);}
  personSelectable(id){return this.condition!=='baseline'||id==='you';}
  routeMarks(){
    if(this.condition==='baseline')return [];
    const marks=[],points=this.snapshot?.remainingPath||[];
    for(let j=1;j<points.length;j++){
      const a=points[j-1],b=points[j],distance=Math.hypot(b.x-a.x,b.y-a.y);
      for(let d=3;d<distance;d+=12){const t=d/distance;marks.push([Math.round(a.x+(b.x-a.x)*t)-2,Math.round(a.y+(b.y-a.y)*t)-2,4,4,0x71835a,.64]);}
    }
    if(this.snapshot?.activeOrderId){const id=this.snapshot.activeOrderId;const p=LOCATIONS[id==='you'?this.snapshot.studyRoom??DEFAULT_STUDY_ROOM:deliveryDestination(id,this.snapshot.scriptId)].position;marks.push([p.x-9,p.y-4,18,8,0xa6bc80,.45]);}return marks;
  }
  selectionMarks(){
    if(!this.selected||!this.personSelectable(this.selected))return [];
    const p=this.positions[this.selected],color=this.selected==='you'?0x9475b4:0x6d8557;const marks=[[p.x-17,p.y-2,34,4,color,.5]];
    for(const x of [-20,16])for(const y of [-36,-6])marks.push([p.x+x,p.y+y,4,6,color,.7]);return marks;
  }
  getRobotPosition(now){
    const motion=this.robotMotion;
    if(!motion)return this.snapshot.robot;
    const progress=Math.min(1,Math.max(0,(now-motion.start)/motion.duration));
    if(progress===1){
      this.robotMotion=null;
      return this.snapshot.robot;
    }
    const {x,y}=this.snapshot.robot;
    return {x:motion.x+(x-motion.x)*progress,y:motion.y+(y-motion.y)*progress};
  }
  queueRobotFrame(){
    if(!this.robotMotion||this.animationFrame!==undefined)return;
    this.animationFrame=requestAnimationFrame(now=>{
      this.animationFrame=undefined;
      this.paint(now);
      this.queueRobotFrame();
    });
  }
  paint(now=performance.now()){
    if(!this.snapshot)return;
    const s=this.snapshot,frame=this.reduced?0:Math.floor(s.time*1.4)%2,blink=!this.reduced&&Math.floor(s.time)%13===12?2:0;
    const {x:robotX,y:robotY}=this.getRobotPosition(now);
    this.robotLabel.style.left=`${Math.round(this.offsetX+robotX*this.scale)}px`;
    this.robotLabel.style.top=`${Math.round(this.offsetY+(robotY-35)*this.scale)}px`;
    if(this.app){
      this.routeGraphics.clear();for(const [x,y,w,h,color,alpha] of this.routeMarks())this.routeGraphics.rect(x,y,w,h).fill({color,alpha});
      this.selectionGraphics.clear();for(const [x,y,w,h,color,alpha] of this.selectionMarks())this.selectionGraphics.rect(x,y,w,h).fill({color,alpha});
      for(const id of Object.keys(PEOPLE)){this.characters[id].texture=this.characterTextures[id][blink];}
      this.robot.position.set(robotX,robotY);this.robot.texture=s.robot.mode==='handoff'?this.handoffTextures[frame]:this.robotTextures[s.robot.heading][frame];this.app.render();
    }else{
      const ctx=this.context;ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,this.canvas.width,this.canvas.height);ctx.imageSmoothingEnabled=false;ctx.save();ctx.translate(this.offsetX,this.offsetY);ctx.scale(this.scale,this.scale);ctx.drawImage(this.officeArt,0,0);
      for(const [x,y,w,h,color,alpha] of [...this.routeMarks(),...this.selectionMarks()]){ctx.globalAlpha=alpha;ctx.fillStyle='#'+color.toString(16).padStart(6,'0');ctx.fillRect(x,y,w,h);}ctx.globalAlpha=1;
      for(const [id,x,y] of BACKGROUND_PEOPLE)ctx.drawImage(this.peopleArt[id][0],x-12,y-32);
      for(const [id,p] of Object.entries(this.positions))ctx.drawImage(this.peopleArt[id][blink],p.x-12,p.y-32);
      const art=s.robot.mode==='handoff'?this.handoffArt[frame]:this.robotArt[s.robot.heading][frame];ctx.drawImage(art,robotX-ROBOT_SIZE/2,robotY-Math.round(ROBOT_SIZE*.82),ROBOT_SIZE,ROBOT_SIZE);ctx.restore();
    }
  }
  update(snapshot,condition='enhanced',{smooth=false}={}){
    if(!this.ready)return;
    const previous=this.snapshot;
    const now=performance.now();
    if(previous!==snapshot){
      const elapsed=snapshot.time-(previous?.time??snapshot.time);
      const next=snapshot.robot;
      const old=previous?.robot;
      // Blend nearby samples on a straight segment. Long gaps, turns and
      // pickup/handoff boundaries snap to the authoritative position.
      const straight=old?.heading===next.heading&&
        (Math.abs(old.x-next.x)<1e-6||Math.abs(old.y-next.y)<1e-6);
      const canBlend=smooth&&!this.reduced&&elapsed>0&&elapsed<=0.35&&straight&&
        old.mode==='moving'&&next.mode==='moving';
      this.robotMotion=canBlend
        ? {...this.getRobotPosition(now),start:now,duration:Math.min(180,elapsed*1000)}
        : null;
    }
    if(this.snapshot?.scriptId!==snapshot.scriptId&&this.nameLabels.alex){
      this.nameLabels.alex.el.firstChild.nodeValue=deliveryPerson('alex',snapshot.scriptId).shortName;
    }
    this.snapshot=snapshot;this.condition=condition;
    const seat=SEATS[snapshot.studyRoom??DEFAULT_STUDY_ROOM];
    this.positions.you=seat;
    for(const {el} of this.roomLabels){
      if(el.dataset.room)el.classList.toggle('is-study-destination',el.dataset.room===(snapshot.studyRoom??DEFAULT_STUDY_ROOM));
    }
    const you=this.nameLabels.you;you.x=seat.x;you.y=seat.y+8;
    this.characters?.you?.position.set(seat.x,seat.y);
    for(const [id,{el}] of Object.entries(this.nameLabels)){
      el.hidden=!this.personSelectable(id);const rank=snapshot.queue.indexOf(id)+1;
      el.querySelector('b').textContent=condition==='enhanced'?(rank?String(rank):snapshot.completed.includes(id)?'✓':''):'';el.classList.toggle('is-selected',id===this.selected);el.classList.toggle('is-delivered',snapshot.completed.includes(id));
    }
    const phase=snapshot.robot.mode;
    const action=snapshot.awaitingConfirmation?'Waiting for pickup':phase==='collecting'?'Picking up item':phase==='handoff'?'Handing over item':'';
    this.robotLabel.hidden=snapshot.finished;
    this.robotLabel.classList.toggle('is-working',!!action);
    this.robotLabel.textContent=action||'Delibird';
    this.placeLabels();this.paint(now);this.queueRobotFrame();
  }
  destroy(){if(this.animationFrame!==undefined)cancelAnimationFrame(this.animationFrame);this.observer?.disconnect();if(this.app)this.app.destroy(true,{children:true,texture:true,textureSource:true});else this.canvas?.remove();this.labels?.remove();}
}
