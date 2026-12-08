const cases = [
  {title:'Part-level control across instances', instructions:['Remove the selected region.','Foreground collar: upper rivet → square brass stud.']},
  {title:'Different edits on similar objects', instructions:['Left globe → traditional brass pendant lantern.','Add a red silk tassel to the right globe.']},
  {title:'Editing without target names', instructions:['Change the color to yellow.','Replace with long black track pants.','Add a small white seat-number sticker.']},
  {title:'Mixed spatial inputs in one request', instructions:['Front door: add a blue accessibility decal.','Make the selected region yellow.','Remove the lower-left yellow line.']}
];
const $ = id => document.getElementById(id);
const viewer = $('viewer');
const assetBase = new URL('.', document.querySelector('.hero-media img').src);
const asset = name => new URL(name, assetBase).href;
let selectedCase = 3, selectedBaseline = 1, returnFocus = null;
const caseOrder = [3, 0, 1, 2];
function fitViewerImage() {
  if (!viewer.open) return;
  const image = $('viewer-image'), frame = image.parentElement;
  if (!image.naturalWidth || !image.naturalHeight) return;
  const scale = Math.min(frame.clientWidth / image.naturalWidth, frame.clientHeight / image.naturalHeight);
  image.style.width = `${image.naturalWidth * scale}px`;
  image.style.height = `${image.naturalHeight * scale}px`;
}
$('viewer-image').addEventListener('load', fitViewerImage);
new ResizeObserver(fitViewerImage).observe($('viewer-image').parentElement);
function openImage(src, caption) {
  returnFocus = document.activeElement;
  $('viewer-image').src = src;
  $('viewer-image').alt = caption;
  $('viewer-caption').textContent = caption;
  $('viewer-image').style.width = '';
  $('viewer-image').style.height = '';
  const error = $('viewer-image').nextElementSibling;
  if (error?.classList.contains('media-error')) error.remove();
  if (!viewer.open) viewer.showModal();
  fitViewerImage();
  $('close-viewer').focus();
  window.siteditMotion?.openViewer();
}
viewer.addEventListener('close', () => { if (returnFocus?.isConnected) returnFocus.focus(); });
$('close-viewer').addEventListener('click', () => viewer.close());
viewer.addEventListener('click', e => {
  if (e.target === viewer || e.target === $('viewer-image') || e.target === $('viewer-image').parentElement) viewer.close();
});
document.querySelectorAll('[data-image]').forEach(button => button.addEventListener('click', () => openImage(asset(button.dataset.image.replace(/^assets\//, '')), button.dataset.caption)));
document.querySelectorAll('.image-button').forEach(button => {
  button.removeAttribute('title');
  button.setAttribute('aria-label', `View full screen: ${button.querySelector('img')?.alt || 'Paper image'}`);
});
function renderCase(animate = true, baselineOnly = false) {
  const c = cases[selectedCase], baseline = selectedBaseline;
  document.querySelectorAll('[data-model]').forEach(button => button.setAttribute('aria-pressed', String(Number(button.dataset.model) === baseline)));
  const labels = ['Input','Qwen-Image-2.1','FLUX.3 Klein','RePlan','MIRAGE','SITEdit (Ours)'];
  $('case-title').textContent = c.title;
  $('case-panel').setAttribute('aria-labelledby', `tab-${selectedCase}`);
  $('instructions').replaceChildren(...c.instructions.map((text, i) => {
    const p = document.createElement('p'), b = document.createElement('b');
    b.textContent = `U${i + 1}`;
    p.append(b, document.createTextNode(text));
    return p;
  }));
  [['input-case',0],['ours-case',5],['baseline-case',baseline],['baseline-ours',5]].forEach(([id,model]) => {
    const img = $(id), button = img.closest('button');
    const nextSource = asset(`case-${selectedCase}-model-${model}.svg`);
    if (img.src !== nextSource) img.src = nextSource;
    img.alt = `${labels[model]} · ${c.title}: complete scene`;
    const figure = button.closest('figure');
    let details = figure.querySelector('.case-detail-grid');
    if (!details) {
      details = document.createElement('div');
      details.className = 'case-detail-grid';
      figure.append(details);
    }
    const detailLabels = selectedCase === 2 ? ['U1 + U2', 'U3'] : ['U1', 'U2'];
    details.replaceChildren(...detailLabels.map((label, i) => {
      const item = document.createElement('div');
      const caption = document.createElement('p');
      caption.className = 'detail-label'; caption.textContent = label;
      const detailButton = document.createElement('button');
      detailButton.type = 'button'; detailButton.className = 'image-button';
      const detailImg = document.createElement('img');
      detailImg.src = asset(`case-${selectedCase}-model-${model}-detail-${i + 1}.svg`);
      detailImg.alt = `${labels[model]} · ${c.title}: ${label} detail`;
      detailImg.loading = 'lazy';
      detailButton.setAttribute('aria-label', `View full screen: ${detailImg.alt}`);
      detailButton.addEventListener('click', () => openImage(detailImg.src, detailImg.alt));
      detailImg.addEventListener('error', () => handleImageError(detailImg));
      detailButton.append(detailImg); item.append(caption, detailButton);
      return item;
    }));
    button.disabled = false;
    button.setAttribute('aria-label', `View full screen: ${img.alt}`);
    const error = img.nextElementSibling;
    if (error?.classList.contains('media-error')) error.remove();
  });
  $('baseline-label').textContent = labels[baseline].toUpperCase();
  document.querySelectorAll('[data-case]').forEach(tab => {
    const selected = Number(tab.dataset.case) === selectedCase;
    tab.setAttribute('aria-selected', selected);
    tab.tabIndex = selected ? 0 : -1;
  });
  if (animate) window.siteditMotion?.changeCase(baselineOnly);
}
const tabs = [...document.querySelectorAll('[data-case]')];
function activateTab(tab, focus = false) {
  const nextCase = Number(tab.dataset.case);
  const changed = nextCase !== selectedCase;
  selectedCase = nextCase;
  if (changed) renderCase();
  if (focus) tab.focus({preventScroll:true});
}
tabs.forEach((tab, i) => {
  tab.addEventListener('click', () => activateTab(tab));
  tab.addEventListener('keydown', e => {
    let target;
    const columns = getComputedStyle(tab.parentElement).gridTemplateColumns.split(' ').length;
    if (e.key === 'ArrowRight') target = (i + 1) % tabs.length;
    if (e.key === 'ArrowLeft') target = (i + tabs.length - 1) % tabs.length;
    if (e.key === 'ArrowDown') target = (i + columns) % tabs.length;
    if (e.key === 'ArrowUp') target = (i + tabs.length - columns) % tabs.length;
    if (e.key === 'Home') target = 0;
    if (e.key === 'End') target = tabs.length - 1;
    if (target !== undefined) { e.preventDefault(); activateTab(tabs[target], true); }
  });
});
function stepCase(direction) {
  const position = (caseOrder.indexOf(selectedCase) + direction + caseOrder.length) % caseOrder.length;
  activateTab(tabs.find(tab => Number(tab.dataset.case) === caseOrder[position]));
}
$('previous-case').addEventListener('click', () => stepCase(-1));
$('next-case').addEventListener('click', () => stepCase(1));
document.querySelectorAll('[data-model]').forEach(button => button.addEventListener('click', () => {
  const nextBaseline = Number(button.dataset.model);
  if (nextBaseline === selectedBaseline) return;
  selectedBaseline = nextBaseline;
  renderCase(true, true);
}));
[['input-case-button','input-case'],['ours-case-button','ours-case'],['baseline-case-button','baseline-case'],['baseline-ours-button','baseline-ours']].forEach(([button,img]) => $(button).addEventListener('click', () => openImage($(img).src, $(img).alt)));
function handleImageError(img) {
  const button = img.closest('button');
  if (button) button.disabled = true;
  if (!img.nextElementSibling?.classList.contains('media-error')) {
    const note = document.createElement('span'); note.className = 'media-error';
    note.textContent = 'Image unavailable. Please reload the page.';
    img.after(note);
  }
}
document.querySelectorAll('img').forEach(img => img.addEventListener('error', () => handleImageError(img)));
renderCase(false);

// Match the reference page's selected pill navigation without a horizontal scroller.
const sectionLinks = [...document.querySelectorAll('nav a[href^="#"]')];
const sectionTargets = sectionLinks.map(link => document.querySelector(link.getAttribute('href'))).filter(Boolean);
function updateSectionNavigation() {
  const headerBottom = document.querySelector('.site-header').getBoundingClientRect().bottom;
  let current = null;
  sectionTargets.forEach(section => {
    if (section.getBoundingClientRect().top <= headerBottom + 110) current = section.id;
  });
  sectionLinks.forEach(link => {
    if (link.getAttribute('href') === `#${current}`) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  });
}
let navigationFrame = 0;
window.addEventListener('scroll', () => {
  if (navigationFrame) return;
  navigationFrame = requestAnimationFrame(() => { navigationFrame = 0; updateSectionNavigation(); });
}, { passive: true });
window.addEventListener('resize', updateSectionNavigation);
updateSectionNavigation();
