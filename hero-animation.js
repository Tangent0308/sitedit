/* One joint request; text-only U1 first resolves candidates.
 * Denoising-style playback is an illustrative endpoint transition, not recorded model timesteps.
 * Each clause reveals only its author-defined crop from the supplied joint output. */
(() => {
  const root = document.getElementById('hero-teaser');
  if (!root) return;
  const $ = id => document.getElementById(id);
  const clauses = [...root.querySelectorAll('[data-subedit]')];
  const overlays = [...root.querySelectorAll('[data-unit-overlay]')];
  const stages=[...root.querySelectorAll('[data-teaser-step]')];
  const callout=$('scene-callout'),complete=$('scene-complete');
  function setStage(stage) {
    root.dataset.stage=stage;
    stages.forEach(b=>{if(b.dataset.teaserStep===stage)b.setAttribute('aria-current','step');else b.removeAttribute('aria-current');});
    const sidebarStatus=$('teaser-sidebar-status');
    if(sidebarStatus) sidebarStatus.textContent=selected===null?'':`U${selected} · ${stage==='result'?'editing':stage==='selection'?'spatial selection':'original input'}`;
  }
  function showCallout(text) {
    const entering=callout.hidden;callout.hidden=false;$('scene-callout-id').textContent=`U${selected}`;$('scene-callout-text').textContent=text;
    if(entering)reveal(callout);else {callout.style.opacity='1';callout.style.transform='none';}
  }
  const panel = $('subedit-panel'), images = $('subedit-images');
  let before = $('subedit-before');
  const beforeButton = $('subedit-before-button');
  const original = root.querySelector('.teaser-original'), sceneButton = $('teaser-image');
  const readyToEdit = () => resultReady && sourceReady;
  const resultLayer = $('region-result'), detailLayer = $('detail-result');
  let after = $('scene-result'), detailAfter = $('detail-after');
  const sceneNoise = $('scene-noise'), detailNoise = $('detail-noise');
  const progress = $('denoise-progress'), progressFill = $('denoise-progress-fill');
  const viewer = $('viewer'), viewerImage = $('viewer-image'), viewerScroll = viewerImage.parentElement;
  const viewerLayer = document.createElement('span');viewerLayer.className='viewer-region-result';viewerLayer.hidden=true;viewerLayer.setAttribute('aria-hidden','true');
  const viewerAfter = new Image(), viewerNoise = sceneNoise.cloneNode(true);
  viewerNoise.removeAttribute('id');viewerNoise.querySelector('filter').id='viewer-grain';viewerNoise.querySelector('rect').setAttribute('filter','url(#viewer-grain)');
  viewerLayer.append(viewerAfter,viewerNoise);viewerScroll.append(viewerLayer);viewerScroll.classList.add('has-region-playback');
  const viewerSelection=document.createElement('span');viewerSelection.className='viewer-region-selection';viewerSelection.hidden=true;viewerSelection.setAttribute('aria-hidden','true');viewerScroll.append(viewerSelection);
  let viewerKind=null;
  const reset = $('teaser-reset'), status = $('subedit-status');
  const candidateArea = $('text-candidates'), candidateScene = $('candidate-scene-overlay');
  Object.defineProperty(candidateScene,'hidden',{
    get(){return this.hasAttribute('hidden');},
    set(value){this.toggleAttribute('hidden',Boolean(value));}
  });
  const candidateCards = [...root.querySelectorAll('[data-candidate-card]')];
  const candidateGroups = [...root.querySelectorAll('[data-scene-candidate]')];
  const choices = [...root.querySelectorAll('[data-candidate-choice]')];
  const process = $('candidate-process'), candidateStatus = $('candidate-status');
  const sweep = $('text-locate-sweep');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const asset = name => new URL(name, new URL('.', original.src)).href;
  const units = {
    1:{title:'Mirror cover',color:'#80C458',ink:'#487a30',instruction:'Recolor a mirror cover blue.',result:'Mirror cover recolored blue.',box:[180,466,151,121]},
    2:{title:'Bottle',color:'#35A6BB',ink:'#197184',instruction:'Remove this bottle.',result:'Bottle removed from the fruit stall.',box:[692,554,151,121]},
    3:{title:'Price label',color:'#EC008C',ink:'#b5006c',instruction:'Change 18 to 12.',result:'Price label changed from 18 to 12.',box:[1152,485,151,121]},
    4:{title:'Apron patch',color:'#D99A37',ink:'#936018',instruction:'Add a sunflower patch here.',result:'Sunflower patch added to the apron.',box:[1503,428,151,121]}
  };
  let selected=null, confirmed=false, resultVisible=false, generation=0, timers=[];
  let resultReady=false, sourceReady=false, loadGeneration=0, frame=0, elapsed=0, lastTime=null, playing=false;
  let selectionFinished=false, autoTimer=0;
  const duration=3000;
  // Keep decoded endpoints mounted; a click changes visibility, never reloads the crop.
  const endpoints = new Map();
  function warmImage(img, name) {
    img.loading='eager';img.decoding='async';
    const src=asset(name);
    const loaded=new Promise((resolve,reject)=>{
      if(img.src===src && img.complete && img.naturalWidth){resolve();return;}
      img.addEventListener('load',resolve,{once:true});
      img.addEventListener('error',()=>reject(new Error(name)),{once:true});
      if(img.src!==src)img.src=src;
    });
    return loaded.then(async()=>{if(img.decode)await img.decode().catch(()=>{});});
  }
  function pooledImage(template, name, keep) {
    const img=keep?template:template.cloneNode(false);
    if(!keep){img.removeAttribute('id');template.parentElement.append(img);}
    img.hidden=true;
    return {img,ready:warmImage(img,name)};
  }
  Object.keys(units).forEach(key=>{
    const number=Number(key),keep=number===1;
    const source=pooledImage(before,`u${number}-before.svg`,keep);
    const scene=pooledImage(after,`u${number}-after.svg`,keep);
    const detail=pooledImage(detailAfter,`u${number}-after.svg`,keep);
    const entry={before:source.img,after:scene.img,detailAfter:detail.img,sourceReady:false,resultReady:false};
    entry.source=source.ready.then(()=>{entry.sourceReady=true;return true;}).catch(()=>false);
    entry.result=Promise.all([scene.ready,detail.ready]).then(()=>{entry.resultReady=true;return true;}).catch(()=>false);
    endpoints.set(number,entry);
  });
  function drawSelection(number) {
    selectionFinished=false;
    const token=generation;
    root.selectionMotion?.play(number,()=>{
      if(token!==generation || selected!==number || !confirmed)return;
      selectionFinished=true;refreshAction();
    });
  }
  function scheduleEdit() {
    if(!selectionFinished || !readyToEdit() || !confirmed || playing || resultVisible || document.hidden || autoTimer)return;
    const token=generation;
    autoTimer=setTimeout(()=>{autoTimer=0;if(token===generation && !document.hidden)playEdit();},reducedMotion.matches?0:650);
  }
  const animated=[panel,images,callout,...overlays,...candidateCards,...candidateGroups,sweep,$('subedit-requirement'),
    ...root.querySelectorAll('.candidate-outline,.candidate-scene-label')];
  function stopPlayback() {
    cancelAnimationFrame(frame);frame=0;playing=false;lastTime=null;
  }
  function cancel() {
    generation++;timers.forEach(clearTimeout);timers=[];clearTimeout(autoTimer);autoTimer=0;selectionFinished=false;stopPlayback();
    root.selectionMotion?.reset();
    if(window.anime) window.anime.remove(animated);
  }
  function later(fn,ms) {
    const token=generation;
    timers.push(setTimeout(()=>{if(token===generation && selected===1) fn();},ms));
  }
  function animate(options) {
    if(window.anime && !reducedMotion.matches) window.anime(options);
    else {
      const list=Array.isArray(options.targets)?options.targets:[options.targets];
      list.forEach(el=>{if(options.opacity!==undefined) el.style.opacity=String(Array.isArray(options.opacity)?options.opacity.at(-1):options.opacity);el.style.transform='none';});
      options.complete?.();
    }
  }
  function reveal(el,movement=false) {animate({targets:el,opacity:[0,1],translateY:movement?[9,0]:0,duration:500,easing:'easeOutCubic'});}
  function setProcess(step) {
    process.querySelectorAll('li').forEach(li=>{
      const active=li.dataset.processStep===step;
      if(active) li.setAttribute('aria-current','step');else li.removeAttribute('aria-current');
    });
  }
  function setImage(img,button,name,caption) {
    button.disabled=false;img.nextElementSibling?.classList.contains('media-error') && img.nextElementSibling.remove();
    const src=asset(name);if(img.src!==src)img.src=src;img.alt=caption;button.dataset.image=src;button.dataset.caption=caption;
    button.setAttribute('aria-label',`View full screen: ${caption}`);
  }
  function refreshAction() {
    stages.find(b=>b.dataset.teaserStep==='selection').disabled=selected===null;
    stages.find(b=>b.dataset.teaserStep==='result').disabled=selected===null || !confirmed || !readyToEdit();
    scheduleEdit();
  }
  function clearSpatialAnnotations() {
    // Stopping a reveal leaves its final SVG state visible, including badges
    // outside the result crop. Reset the complete selection layer instead.
    root.selectionMotion?.reset();
    overlays.forEach(el=>{el.style.opacity='0';});
    $('region-selection').setAttribute('hidden','');
    candidateScene.hidden=true;sweep.hidden=true;
    viewerSelection.hidden=true;viewerSelection.replaceChildren();
  }
  function hideResult() {
    stopPlayback();resultVisible=false;elapsed=0;resultLayer.hidden=true;detailLayer.hidden=true;progress.hidden=true;viewerLayer.hidden=true;viewerSelection.hidden=true;viewerKind=null;complete.hidden=true;setStage(selected===null?'input':'selection');
    progressFill.style.transform='scaleX(0)';progress.setAttribute('aria-valuenow','0');
    $('subedit-region-label').textContent='Selected Region';
    sceneButton.dataset.image=asset('hero-original.svg');sceneButton.dataset.caption='Original market scene before the joint request';
    sceneButton.setAttribute('aria-label','View full screen: original market scene');
    if(selected!==null) {beforeButton.dataset.image=asset(`u${selected}-before.svg`);beforeButton.dataset.caption=`U${selected} selected region: ${units[selected].title}`;beforeButton.setAttribute('aria-label',`View full screen: ${beforeButton.dataset.caption}`);}
    refreshAction();
  }
  function loadEndpoints(number) {
    const token=++loadGeneration,entry=endpoints.get(number);
    endpoints.forEach((item,key)=>{
      item.before.hidden=key!==number;item.after.hidden=key!==number;item.detailAfter.hidden=key!==number;
    });
    before=entry.before;after=entry.after;detailAfter=entry.detailAfter;
    sourceReady=entry.sourceReady;resultReady=entry.resultReady;
    setImage(before,beforeButton,`u${number}-before.svg`,`U${number} selected region: ${units[number].title}`);
    if(sourceReady && confirmed)drawSelection(number);
    if(!sourceReady)entry.source.then(ok=>{
      if(token!==loadGeneration || selected!==number)return;
      sourceReady=ok;
      if(ok && confirmed && !resultVisible)drawSelection(number);
      if(!ok)status.textContent=`The U${number} source image could not be loaded.`;
      refreshAction();
    });
    if(!resultReady)entry.result.then(ok=>{
      if(token!==loadGeneration || selected!==number)return;
      resultReady=ok;
      if(!ok)status.textContent=`The U${number} result image could not be loaded.`;
      refreshAction();
    });
    refreshAction();
  }
  function paint(t) {
    const entering=t<.16, phase=entering?t/.16:Math.min(1,(t-.16)/.84);
    const noiseWeight=entering?Math.sin(phase*Math.PI/2):Math.pow(1-phase,1.6);
    const resultWeight=entering?0:1-Math.pow(1-phase,2);
    [after,detailAfter].forEach(img=>{img.style.opacity=String(resultWeight);});
    [sceneNoise,detailNoise].forEach(el=>{el.style.opacity=String(noiseWeight);});
    if(viewer.open && viewerKind){viewerAfter.style.opacity=String(resultWeight);viewerNoise.style.opacity=String(noiseWeight);}
    const percent=Math.round(t*100);progressFill.style.transform=`scaleX(${t})`;
    if(progress.getAttribute('aria-valuenow')!==String(percent))progress.setAttribute('aria-valuenow',String(percent));
  }
  function finish() {
    stopPlayback();elapsed=duration;paint(1);progress.hidden=true;
    clearSpatialAnnotations();
    $('teaser-stage-label').textContent=`U${selected} · edited region`;$('subedit-region-label').textContent=`Edited Region · U${selected}`;
    status.textContent=units[selected].result;
    sceneButton.setAttribute('aria-label',`View full screen: scene with U${selected} edited region`);
    beforeButton.setAttribute('aria-label',`View full screen: U${selected} edited region`);
    if(selected===1)setProcess('result');setStage('result');complete.hidden=false;$('teaser-sidebar-status') && ($('teaser-sidebar-status').textContent=`U${selected} · complete`);showCallout(units[selected].result);refreshAction();
  }
  function tick(time) {
    if(!playing)return;
    if(lastTime!==null)elapsed+=Math.max(0,time-lastTime);lastTime=time;
    const t=Math.min(1,elapsed/duration);paint(t);
    if(t>=1)finish();else frame=requestAnimationFrame(tick);
  }
  function playEdit() {
    if(selected===null || !confirmed || !readyToEdit() || playing)return;
    clearTimeout(autoTimer);autoTimer=0;
    if(elapsed>=duration)elapsed=0;
    clearSpatialAnnotations();
    resultVisible=true;resultLayer.hidden=false;detailLayer.hidden=false;progress.hidden=false;complete.hidden=true;setStage('result');showCallout(units[selected].instruction);
    if(viewer.open && viewerKind){viewerSelection.hidden=true;viewerAfter.src=asset(`u${selected}-after.svg`);positionViewerLayer();}
    const [x,y,w,h]=units[selected].box;
    Object.assign(resultLayer.style,{left:`${x/1896*100}%`,top:`${y/830*100}%`,width:`${w/1896*100}%`,height:`${h/830*100}%`});
    if(reducedMotion.matches) {finish();return;}
    playing=true;lastTime=null;paint(elapsed/duration);refreshAction();
    $('teaser-stage-label').textContent=`U${selected} · noise → edited region`;$('subedit-region-label').textContent=`Editing Region · U${selected}`;
    status.textContent=`U${selected}: noise fades into the edit in the same image.`;
    if(selected===1)setProcess('result');frame=requestAnimationFrame(tick);
  }
  function positionViewerLayer() {
    if(!viewerKind || !viewer.open || selected===null){viewerLayer.hidden=true;viewerSelection.hidden=true;return;}
    Object.assign(viewerSelection.style,{left:`${viewerImage.offsetLeft}px`,top:`${viewerImage.offsetTop}px`,width:`${viewerImage.offsetWidth}px`,height:`${viewerImage.offsetHeight}px`});
    if(!resultVisible){root.selectionMotion?.fitBadges(viewerSelection.querySelector('svg'),viewerImage.offsetWidth);viewerLayer.hidden=true;return;}
    viewerSelection.hidden=true;
    const [x,y,w,h]=viewerKind==='scene'?units[selected].box:[0,0,151,121];
    const fullWidth=viewerKind==='scene'?1896:151,fullHeight=viewerKind==='scene'?830:121;
    Object.assign(viewerLayer.style,{left:`${viewerImage.offsetLeft+viewerImage.offsetWidth*x/fullWidth}px`,top:`${viewerImage.offsetTop+viewerImage.offsetHeight*y/fullHeight}px`,width:`${viewerImage.offsetWidth*w/fullWidth}px`,height:`${viewerImage.offsetHeight*h/fullHeight}px`});
    viewerLayer.hidden=false;
  }
  function openRegionViewer(kind) {
    if(selected===null)return;
    viewerKind=kind;
    if(resultVisible){viewerAfter.src=asset(`u${selected}-after.svg`);paint(Math.min(1,elapsed/duration));}
    else {
      const source=kind==='detail'?$('region-selection'):candidateScene.hidden?root.querySelector('.teaser-selections'):candidateScene;
      const clone=source.cloneNode(true);
      clone.removeAttribute('hidden');clone.removeAttribute('id');
      // Local SVG definitions must not share IDs with the inline scene or detail.
      const ids=new Map();
      clone.querySelectorAll('[id]').forEach(node=>{const id=node.id;ids.set(id,`viewer-selection-${id}`);node.id=ids.get(id);});
      clone.querySelectorAll('*').forEach(node=>[...node.attributes].forEach(attr=>{
        let value=attr.value;ids.forEach((to,from)=>{value=value.replaceAll(`url(#${from})`,`url(#${to})`);});
        if(value!==attr.value)node.setAttribute(attr.name,value);
      }));
      viewerSelection.style.setProperty('--selected-color',units[selected].color);viewerSelection.style.setProperty('--selected-ink',units[selected].ink);
      viewerSelection.replaceChildren(clone);viewerSelection.hidden=kind==='detail' && source.hasAttribute('hidden');
    }
    positionViewerLayer();
  }
  sceneButton.addEventListener('click',()=>openRegionViewer('scene'));
  beforeButton.addEventListener('click',()=>openRegionViewer('detail'));
  new ResizeObserver(positionViewerLayer).observe(viewerImage);
  viewerImage.addEventListener('load',positionViewerLayer);
  viewer.addEventListener('close',()=>{viewerKind=null;viewerLayer.hidden=true;viewerSelection.hidden=true;});
  function resetCandidates() {
    candidateArea.hidden=true;candidateScene.hidden=true;process.hidden=true;candidateStatus.hidden=true;sweep.hidden=true;
    panel.classList.remove('text-selection','candidate-confirmed');
    choices.forEach(b=>{b.disabled=true;b.setAttribute('aria-pressed','false');b.textContent=Number(b.dataset.candidateChoice)===1?'Select C1':'Inspect C2';b.setAttribute('aria-label',b.textContent);});
    candidateGroups.forEach(g=>{g.style.opacity='0';g.classList.remove('candidate-inspected');});
    candidateCards.forEach(c=>{c.style.opacity='0';c.classList.remove('candidate-inspected');});
  }
  function showCandidates() {
    if(selected!==1) return;
    sweep.hidden=true;candidateArea.hidden=false;candidateScene.hidden=false;
    setProcess('candidates');candidateStatus.textContent='Two mirror-cover candidates. Inspect a candidate, then select C1 for this request.';
    $('teaser-stage-label').textContent='U1 · text-located candidates C1 / C2';setStage('selection');showCallout('Choose a mirror cover: C1 or C2');
    candidateGroups.forEach((group,i)=>{
      group.style.opacity='1';
      const outline=group.querySelector('.candidate-outline');
      const length=outline.getTotalLength();outline.style.strokeDasharray=String(length);
      outline.style.strokeDashoffset=reducedMotion.matches || !window.anime?'0':String(length);
      if(window.anime && !reducedMotion.matches) window.anime({targets:outline,strokeDashoffset:[length,0],delay:i*230,duration:560,easing:'easeOutCubic'});
      const label=group.querySelector('.candidate-scene-label');label.style.opacity='0';
      animate({targets:label,opacity:[0,1],delay:i*230+240,duration:280,easing:'easeOutSine'});
      animate({targets:candidateCards[i],opacity:[0,1],translateY:[10,0],delay:i*230+360,duration:360,easing:'easeOutCubic'});
    });
    const enable=()=>{choices.forEach(b=>{b.disabled=false;});status.textContent='U1: text → two candidate regions. No target has been selected yet.';later(()=>inspectCandidate(1),reducedMotion.matches?400:1600);};
    if(reducedMotion.matches || !window.anime) enable();else later(enable,1000);
  }
  function beginTextCandidates() {
    cancel();confirmed=false;hideResult();resetCandidates();
    panel.style.opacity='1';panel.style.transform='none';setStage('selection');showCallout('Locating “mirror cover”…');
    overlays.forEach(el=>{el.style.opacity='0';});
    images.hidden=true;panel.classList.add('text-selection');process.hidden=false;candidateStatus.hidden=false;
    setProcess('text');candidateStatus.textContent='Reading “mirror cover” and locating matching regions…';
    $('teaser-stage-label').textContent='U1 · locating from text';status.textContent='U1 starts from text only. Candidates appear before target selection.';
    reveal($('subedit-requirement'));
    if(reducedMotion.matches || !window.anime) {showCandidates();return;}
    sweep.hidden=false;
    window.anime({targets:sweep,left:['-8%','102%'],opacity:[0,.65,0],duration:1050,easing:'easeInOutSine'});
    later(showCandidates,1050);
  }
  function selectUnit(number) {
    cancel();selected=number;confirmed=number!==1;resetCandidates();hideResult();images.hidden=number===1;images.style.opacity='1';images.style.transform='none';$('subedit-requirement').style.opacity='1';
    clauses.forEach(b=>{const active=Number(b.dataset.subedit)===number;b.setAttribute('aria-pressed',String(active));b.setAttribute('aria-expanded',String(active));});
    overlays.forEach(el=>{el.style.opacity='0';el.style.transform='none';});
    const u=units[number];root.style.setProperty('--selected-color',u.color);root.style.setProperty('--selected-ink',u.ink);
    $('subedit-badge').textContent=`U${number}`;$('subedit-title').textContent=u.title;
    const text=clauses.find(b=>Number(b.dataset.subedit)===number).querySelector('.subedit-text');
    const nodes=[...text.childNodes].map(node=>node.cloneNode(true)).filter(node=>!(node.nodeType===1 && node.classList.contains('conjoin')));
    if(nodes[0]?.nodeType===3) nodes[0].textContent=nodes[0].textContent.charAt(0).toUpperCase()+nodes[0].textContent.slice(1);
    $('subedit-requirement').replaceChildren(...nodes, document.createTextNode('.'));
    loadEndpoints(number);
    panel.hidden=false;panel.style.opacity='1';panel.style.transform='none';reset.hidden=false;refreshAction();setStage('selection');showCallout(u.instruction);
    if(number===1) beginTextCandidates();else {
      $('teaser-stage-label').textContent=`Original image · U${number} selected`;
      status.textContent='';
    }
  }
  function inspectCandidate(number) {
    if(selected!==1) return;
    cancel();confirmed=number===1;hideResult();panel.style.opacity='1';panel.style.transform='none';
    choices.forEach(button=>{button.disabled=false;});
    candidateGroups.forEach(g=>g.classList.toggle('candidate-inspected',Number(g.dataset.sceneCandidate)===number));
    candidateCards.forEach(c=>c.classList.toggle('candidate-inspected',Number(c.dataset.candidateCard)===number));
    choices.forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.candidateChoice)===number)));
    overlays.forEach(el=>{el.style.opacity='0';});images.hidden=number!==1;
    panel.classList.toggle('candidate-confirmed',number===1);
    choices.forEach(b=>{const c=Number(b.dataset.candidateChoice);b.textContent=number===1?`C${c}`:c===1?'Select C1':'Inspect C2';b.setAttribute('aria-label',c===1?'Select candidate C1':'Inspect alternative candidate C2');});
    if(number===1) {
      setProcess('selection');candidateScene.hidden=true;reveal(images,true);if(sourceReady)drawSelection(1);setStage('selection');showCallout('C1 · Recolor this mirror cover blue.');
      candidateStatus.textContent='C1 selected. Recolor this mirror cover blue.';$('teaser-stage-label').textContent='U1 · C1 confirmed';
      status.textContent='';
    } else {
      candidateScene.hidden=false;setProcess('candidates');setStage('selection');showCallout('C2 · Alternative mirror-cover candidate');
      candidateStatus.textContent='C2 is the other mirror cover. Select C1 for this edit.';
      $('teaser-stage-label').textContent='U1 · inspecting C2';status.textContent='Inspecting C2. Select C1 to continue with this edit.';
    }
    refreshAction();
  }
  function clearSelection() {
    cancel();selected=null;loadGeneration++;confirmed=false;hideResult();resetCandidates();panel.hidden=true;reset.hidden=true;images.hidden=false;callout.hidden=true;setStage('input');
    overlays.forEach(el=>{el.style.opacity='0';el.style.transform='none';});
    clauses.forEach(b=>{b.setAttribute('aria-pressed','false');b.setAttribute('aria-expanded','false');});
    root.style.removeProperty('--selected-color');root.style.removeProperty('--selected-ink');
    $('teaser-stage-label').textContent='Original image';status.textContent='';
  }
  clauses.forEach((b,i)=>{
    b.addEventListener('click',()=>selectUnit(Number(b.dataset.subedit)));
    b.addEventListener('keydown',e=>{
      let n;if(e.key==='ArrowRight') n=(i+1)%4;if(e.key==='ArrowLeft') n=(i+3)%4;if(e.key==='Home') n=0;if(e.key==='End') n=3;
      if(n===undefined)return;e.preventDefault();clauses[n].focus();selectUnit(Number(clauses[n].dataset.subedit));
    });
  });
  stages.forEach(b=>b.addEventListener('click',()=>{
    if(b.disabled)return;
    const stage=b.dataset.teaserStep;
    if(stage==='input') {clearSelection();}
    else if(stage==='selection') {if(selected!==null)selectUnit(selected);}
    else {playEdit();}
  }));
  const hoverCapable=matchMedia('(hover: hover) and (pointer: fine)');
  let previewState=null;
  stages.forEach(b=>{
    b.addEventListener('mouseenter',()=>{
      if(!hoverCapable.matches || b.disabled)return;
      b.classList.add('step-hover');
      if(b.dataset.teaserStep!=='input' || selected===null || playing)return;
      previewState={stage:root.dataset.stage,overlay:overlays.map(el=>el.style.opacity),candidateHidden:candidateScene.hidden,resultHidden:resultLayer.hidden};
      overlays.forEach(el=>{el.style.opacity='0';});candidateScene.hidden=true;resultLayer.hidden=true;
    });
    b.addEventListener('mouseleave',()=>{
      b.classList.remove('step-hover');
      if(!previewState)return;
      if(selected!==null && root.dataset.stage===previewState.stage){overlays.forEach((el,i)=>{el.style.opacity=previewState.overlay[i];});candidateScene.hidden=previewState.candidateHidden;resultLayer.hidden=previewState.resultHidden;}
      previewState=null;
    });
  });
  choices.forEach(b=>b.addEventListener('click',()=>inspectCandidate(Number(b.dataset.candidateChoice))));

  reset.addEventListener('click',()=>{const previous=selected;clearSelection();if(previous!==null) clauses.find(b=>Number(b.dataset.subedit)===previous)?.focus();});
  function suspendPlayback() {
    if(playing)stopPlayback();clearTimeout(autoTimer);autoTimer=0;
  }
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden)suspendPlayback();
    else if(selected!==null){if(resultVisible && elapsed<duration)playEdit();else refreshAction();}
  });
  document.addEventListener('freeze',suspendPlayback);
  reducedMotion.addEventListener('change',()=>{if(resultVisible)finish();else if(selected!==null)selectUnit(selected);});
  clearSelection();
  const introObserver=new IntersectionObserver(entries=>{
    if(!entries.some(e=>e.isIntersecting))return;
    introObserver.disconnect();
    if(selected===null)selectUnit(1);
  },{threshold:.35});
  introObserver.observe(root);
})();
