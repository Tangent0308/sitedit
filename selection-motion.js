/* Author coordinates remain the anchor for both scene and crop.
 * Masks reveal as areas; the box is painted with tapered pigment and fine bristles. */
(() => {
  const root = document.getElementById('hero-teaser');
  if (!root) return;
  const detail = document.getElementById('region-selection');
  const groups = [...root.querySelectorAll('[data-unit-overlay]')];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const crops = {1:[180,466,151,121],2:[692,554,151,121],3:[1152,485,151,121],4:[1503,428,151,121]};
  const scale = 684 / 1896, ns = 'http://www.w3.org/2000/svg';
  const detailGroups = new Map(), lengths = new WeakMap();
  function fitBadges(svg, width) {
    if (!svg || width <= 0) return;
    const ratio = svg.viewBox.baseVal.width / width;
    svg.style.setProperty('--badge-font-size',`${12 * ratio}px`);
    svg.querySelectorAll('.sel-badge rect').forEach(rect => {
      rect.setAttribute('x',20 - 14 * ratio);
      rect.setAttribute('y',14.5 - 11 * ratio);
      rect.setAttribute('width',28 * ratio);
      rect.setAttribute('height',22 * ratio);
      rect.setAttribute('rx',4 * ratio);
    });
  }
  const scene = root.querySelector('.teaser-selections');
  new ResizeObserver(entries => fitBadges(scene,entries[0].contentRect.width)).observe(scene);
  fitBadges(scene,scene.getBoundingClientRect().width);
  function element(tag, attrs = {}) {
    const node = document.createElementNS(ns, tag);
    Object.entries(attrs).forEach(([key,value]) => node.setAttribute(key,String(value)));
    return node;
  }
  function preparePaint(group, suffix) {
    const type = group.dataset.shape, line = group.querySelector('.sel-line');
    if (!line || type === 'point') return;
    const defs = element('defs');
    if (type === 'mask' || type === 'stroke') {
      let path, bounds, color, opacity;
      if (type === 'mask') {
        const fill = group.querySelector('.sel-fill');
        path = fill.getAttribute('d');
        // A source-coordinate paint tile is clipped by the unchanged exact mask path.
        bounds = {x:100,y:275,width:35,height:25};
        color = fill.getAttribute('fill'); opacity = fill.getAttribute('fill-opacity');
      } else {
        // Turn the author's painted sweep into a continuous area, within its envelope.
        const values = line.getAttribute('d').match(/-?\d*\.?\d+/g).map(Number);
        const points = [];
        for (let i=0;i<values.length;i+=2) points.push([values[i],values[i+1]]);
        const half = Number(line.getAttribute('stroke-width')) / 2;
        const left = [], right = [];
        points.forEach(([x,y],i) => {
          const neighbours = points.slice(Math.max(0,i-1),Math.min(points.length,i+2)).map(p=>p[0]);
          const yy = y + (i===0 ? -half : i===points.length-1 ? half : 0);
          left.push([Math.min(...neighbours)-half,yy]);
          right.push([Math.max(...neighbours)+half,yy]);
        });
        const outline = [...left,...right.reverse()];
        path = outline.map((p,i)=>`${i?'L':'M'} ${p[0]} ${p[1]}`).join(' ')+' Z';
        const xs=outline.map(p=>p[0]),ys=outline.map(p=>p[1]);
        bounds={x:Math.min(...xs),y:Math.min(...ys),width:Math.max(...xs)-Math.min(...xs),height:Math.max(...ys)-Math.min(...ys)};
        color=line.getAttribute('stroke'); opacity='.48';
      }
      const clip = element('clipPath',{id:`paint-area-${suffix}`,clipPathUnits:'userSpaceOnUse'});
      clip.append(element('path',{d:path}));defs.append(clip);
      const paint = element('g',{'clip-path':`url(#${clip.id})`,class:'sel-area-paint'});
      const patch = element('rect',{...bounds,fill:color,'fill-opacity':opacity,class:'sel-patch'});
      paint.append(patch);
      group.querySelectorAll('.sel-line,.sel-halo,.sel-fill').forEach(node=>node.remove());
      group.prepend(defs,paint);
      group.dataset.paint='area';
    } else if (type === 'box') {
      const x=Number(line.getAttribute('x')),y=Number(line.getAttribute('y'));
      const w=Number(line.getAttribute('width')),h=Number(line.getAttribute('height'));
      const r=x+w,b=y+h,color=line.getAttribute('stroke');
      const path=`M ${x} ${y} H ${r} V ${b} H ${x} Z`;
      const mask = element('mask',{id:`brush-reveal-${suffix}`,maskUnits:'userSpaceOnUse',x:x-4,y:y-4,width:w+8,height:h+8});
      const reveal=element('path',{d:path,fill:'none',stroke:'#fff','stroke-width':6,'stroke-linecap':'round','stroke-linejoin':'round',class:'sel-brush-reveal'});
      mask.append(reveal);defs.append(mask);
      const paint=element('g',{mask:`url(#${mask.id})`,class:'sel-box-paint'});
      // Four tapered ribbons lie along the exact author-defined rectangular edges.
      const ribbons=[
        `M ${x-.6} ${y-1} L ${x+w*.3} ${y-1.35} L ${r+.6} ${y-.8} L ${r+.4} ${y+.85} L ${x+w*.55} ${y+1.25} L ${x-.6} ${y+.8} Z`,
        `M ${r-1} ${y-.5} L ${r-1.35} ${y+h*.4} L ${r-.75} ${b+.6} L ${r+1.1} ${b+.5} L ${r+1.4} ${y+h*.6} L ${r+.85} ${y-.5} Z`,
        `M ${r+.6} ${b-.85} L ${x+w*.4} ${b-1.2} L ${x-.6} ${b-.65} L ${x-.5} ${b+1.2} L ${x+w*.65} ${b+1.45} L ${r+.5} ${b+.8} Z`,
        `M ${x-1.05} ${b+.4} L ${x-1.35} ${y+h*.55} L ${x-.7} ${y-.7} L ${x+.85} ${y-.5} L ${x+1.2} ${y+h*.25} L ${x+.7} ${b+.4} Z`
      ];
      const halo=element('path',{d:path,fill:'none',stroke:'#fff','stroke-width':3.6,'stroke-opacity':'.65','stroke-linejoin':'round'});
      paint.append(halo);
      ribbons.forEach(d=>paint.append(element('path',{d,fill:color,'fill-opacity':'.88'})));
      // Sparse pigment streaks, not a turbulence filter or a moving cursor.
      [-.55,.35,.8].forEach((offset,i)=>{
        const d=`M ${x+.25} ${y+offset} H ${r-.25} V ${b+offset} H ${x+.25} V ${y+1}`;
        paint.append(element('path',{d,fill:'none',stroke:i===1?'#fff':color,'stroke-width':i===1?.18:.28,'stroke-opacity':i===1?.34:.45,'stroke-linecap':'round'}));
      });
      group.querySelectorAll('.sel-line,.sel-halo').forEach(node=>node.remove());
      group.prepend(defs,paint);group.dataset.paint='box';
    }
  }
  // All geometry and definitions are prepared once, then reused on every click.
  detail.replaceChildren();
  groups.forEach(source => {
    const number=Number(source.dataset.unitOverlay);
    const clone=source.cloneNode(true);
    clone.removeAttribute('data-unit-overlay');clone.classList.add('detail-selection-group');
    clone.querySelector('.sel-badge')?.remove();clone.style.opacity='1';
    detail.append(clone);
    preparePaint(source,`scene-${number}`);
    preparePaint(clone,`detail-${number}`);
    clone.style.display='none';detailGroups.set(number,clone);
  });
  let motions=[],stamp=0,completeTimer=0;
  function stop() {
    stamp++;clearTimeout(completeTimer);motions.forEach(animation=>animation.cancel());motions=[];
  }
  function tween(el,keys,duration,delay=0,easing='cubic-bezier(.22,1,.36,1)') {
    if (!el || reduced.matches) return;
    motions.push(el.animate(keys,{duration,delay,easing,fill:'backwards'}));
  }
  function draw(group,delay) {
    const patch=group.querySelector('.sel-patch');
    if (patch) {
      tween(patch,[{transform:'scaleY(0)',opacity:.55},{transform:'scaleY(1)',opacity:1}],950,delay,'cubic-bezier(.35,0,.2,1)');
    }
    const brush=group.querySelector('.sel-brush-reveal');
    if (brush) {
      let length=lengths.get(brush);
      if (length===undefined) {length=brush.getTotalLength();lengths.set(brush,length);}
      brush.style.strokeDasharray=String(length);brush.style.strokeDashoffset='0';
      tween(brush,[{strokeDashoffset:String(length)},{strokeDashoffset:'0'}],1000,delay,'linear');
    }
    tween(group.querySelector('.sel-badge'),[{opacity:0},{opacity:1}],260,delay+500);
    const pop=[{transform:'scale(0)',opacity:0},{transform:'scale(1.2)',opacity:1,offset:.7},{transform:'scale(1)',opacity:1}];
    tween(group.querySelector('.sel-point-halo'),pop,450,delay);
    tween(group.querySelector('.sel-point'),pop,450,delay);
    tween(group.querySelector('.sel-ripple'),[{transform:'scale(.7)',opacity:0},{transform:'scale(1.4)',opacity:.55,offset:.25},{transform:'scale(3)',opacity:0}],900,delay+150);
  }
  function reset() {
    stop();groups.forEach(group=>{group.style.opacity='0';});detail.setAttribute('hidden','');
    detailGroups.forEach(group=>{group.style.display='none';});
  }
  function play(number,onComplete) {
    stop();groups.forEach(group=>{group.style.opacity=Number(group.dataset.unitOverlay)===number?'1':'0';});
    detailGroups.forEach((group,key)=>{group.style.display=key===number?'':'none';});
    const source=groups.find(group=>Number(group.dataset.unitOverlay)===number),clone=detailGroups.get(number),crop=crops[number];
    if (!source || !clone || !crop) return;
    detail.setAttribute('viewBox',`${26+crop[0]*scale} ${100+crop[1]*scale} ${crop[2]*scale} ${crop[3]*scale}`);
    detail.removeAttribute('hidden');draw(source,0);draw(clone,0);
    const token=stamp;completeTimer=setTimeout(()=>{if(token===stamp)onComplete?.();},reduced.matches?0:1350);
  }
  root.selectionMotion={reset,play,stop,fitBadges};reset();
})();
