'use strict';
const byId = id => document.getElementById(id);
const languageKey = 'proofwalk.language';
let lang = 0;
try { lang = Number(localStorage.getItem(languageKey) === 'zh'); } catch {}
let active, chosen = 0, stage = -1;
const t = (en, zh) => lang ? zh : en;
const label = (id, en, zh) => { byId(id).textContent = t(en, zh); };
function element(tag, text, cls) {
  const item = document.createElement(tag);
  if (text !== undefined) item.textContent = text;
  if (cls) item.className = cls;
  return item;
}
function cards() {
  const box = byId('cards'), term = byId('search').value.trim().toLowerCase();
  box.replaceChildren();
  collection.filter(p => [...p.title,...p.area,p.repo,p.nodes[0].label].join(' ').toLowerCase().includes(term)).forEach(p => {
    const card = element('a',undefined,'card');card.href='#'+p.id;
    card.append(element('small',p.area[lang]),element('b',p.title[lang]),element('span',p.nodes[0].label,'meta'));
    box.append(card);
  });
  if (!box.children.length) box.append(element('p',t('No matching proof.','没有匹配的证明。')));
}
const steps = [
 ['Start with a zero','取一个非平凡零点'],['Reflect it','构造镜像零点'],['Use nonvanishing','调用半平面无零点'],
 ['Upper bound','得到上界'],['Lower bound','得到下界'],['Meet at ½','合并到 ½']
];
function detail(node, url) {
  byId('nodeName').textContent=node.label;
  byId('location').textContent=active.path+' · L'+node.line;
  byId('excerpt').textContent=node.code;
  byId('upstream').href=url+(url.includes('#')?'':'#L'+node.line);
  label('upstream','Read at the pinned revision ↗','在固定版本中阅读 ↗');
}
function pick(i, focus=false) {
  chosen=i;stage=-1;
  document.querySelectorAll('.step').forEach(b=>b.setAttribute('aria-pressed','false'));
  document.querySelectorAll('#graph .node').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.n===i)));
  detail(active.nodes[i],active.url);
  if (focus && matchMedia('(max-width:640px)').matches) byId('codeTitle').scrollIntoView({block:'start'});
}
function selectStage(i,focus=false) {
  pick(0);stage=i;
  const [,line,code]=criticalSteps[i];detail({label:steps[i][lang],line,code},active.url);
  document.querySelectorAll('.step').forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));
  if(focus && matchMedia('(max-width:640px)').matches) byId('codeTitle').scrollIntoView({block:'start'});
}
let releaseFlow;
function renderReader() {
  byId('area').textContent=active.area[lang]+'  /  '+active.sha.slice(0,8);
  byId('title').textContent=active.title[lang];byId('intro').textContent=active.intro[lang];
  const graph=byId('graph');graph.replaceChildren();
  for(const [kind,heading] of [['theorem',''],['reference',t('Earlier declarations named in this proof','证明正文提及的本文件前置声明')],['import',t('Imports of the containing file','所在文件的模块导入')]]) {
    const nodes=active.nodes.map((n,i)=>({n,i})).filter(x=>x.n.kind===kind);
    if(nodes.length && heading) graph.append(element('p',heading,'group'));
    for(const {n,i} of nodes){
      const row=element('div',undefined,i?'branch':'rootnode');
      const btn=element('button',n.label,'node');btn.dataset.n=i;btn.onclick=()=>pick(i,true);
      row.append(btn);graph.append(row);
    }
  }
  const walk=byId('walk');walk.replaceChildren();
  releaseFlow=renderProofFlow(walk,active);
  if(active===collection[0]){
    walk.append(element('h2',t('Walk the final argument','沿着最后一步推理')));
    const strip=element('div',undefined,'steps');
    steps.forEach((pair,i)=>{const btn=element('button',pair[lang],'step');btn.onclick=()=>selectStage(i,true);strip.append(btn)});
    walk.append(strip);
    const details=element('details');details.append(element('summary',t('Explore the module tree (801 files)','浏览模块树（801 个文件）')));
    const controls=element('div',undefined,'steps'),menu=element('select'),info=element('div');menu.setAttribute('aria-label',t('Source module','源码模块'));
    criticalMap.forEach((m,i)=>{const o=element('option',m[3]);o.value=i;menu.append(o)});
    function showModule(i){
      menu.value=i;info.replaceChildren();
      const kids=criticalMap.flatMap((m,j)=>m[2]===i?[j]:[]);
      info.append(element('p',t('One shortest import path per module. Select a neighbor to continue.','每个模块展示一条最短导入路径，可选择相邻模块继续。'),'hint'));
      for(const j of [criticalMap[i][2],...kids].filter(j=>j>=0)){
        const b=element('button',(j===criticalMap[i][2]?'← ':'→ ')+criticalMap[j][3],'node');b.onclick=()=>showModule(j);info.append(b)
      }
    }
    menu.onchange=()=>showModule(+menu.value);controls.append(menu);details.append(controls,info);showModule(0);walk.append(details);
  }
  const legacy=active===collection[0]?'index':active.repo==='riemann-original'?'atlas':active.repo==='erdos-397'?'erdos':null;
  if(legacy){const link=element('a',t('Original interactive atlas (Chinese) ↗','打开原版中文交互图谱 ↗'));link.href='archive/'+legacy+'.html';walk.append(link)}
  if (stage>=0 && active===collection[0]) selectStage(stage); else pick(chosen);
}
function render(){
  releaseFlow?.();
  document.documentElement.lang=lang?'zh-CN':'en';
  label('language','中文','English');label('navlib','Library','证明库');
  label('feature','Featured proof  /  Analytic number theory','精选证明  /  解析数论');
  label('heroTitle','Why the critical line?','为什么是临界线？');
  label('lead','Follow a zeta zero and its reflection. Two inequalities meet at one half.','跟随一个 ζ 零点和它的镜像，看两个不等式如何在二分之一相遇。');
  label('featured','Walk the proof →','进入证明 →');byId('featured').href='#'+collection[0].id;
  label('libraryTitle','Proof library','证明库');byId('search').placeholder=t('Search proofs or fields…','搜索证明或领域…');byId('search').setAttribute('aria-label',byId('search').placeholder);
  label('return','← All proofs','← 全部证明');label('graphTitle','Source map','源码关系图');label('graphHint','Select a declaration or import to inspect its Lean source.','选择声明或导入，查看对应的 Lean 原文。');
  label('codeTitle','Lean excerpt','Lean 源码节选');label('footnote','Pinned upstream sources · Excerpts inspected; builds not independently reproduced.','固定上游提交 · 已核对源码节选，未独立重跑完整构建。');
  const p=collection.find(x=>encodeURI(x.id)===location.hash.slice(1));
  if(p!==active){active=p;chosen=0;stage=-1}
  byId('library').hidden=!!p;byId('reader').hidden=!p;
  if(p)renderReader();else {cards();drawField()}
  document.title=(p?p.title[lang]:t('Proof library','证明库'))+' · ProofWalk';
}
function drawField() {
 const canvas=byId('field'),ctx=canvas.getContext('2d'),w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;
 const scale=Math.min(devicePixelRatio||1,2);canvas.width=w*scale;canvas.height=h*scale;ctx.scale(scale,scale);
 const r=Math.min(w*.47,h*.85),cx=w*.50,cy=h*.80;
 const pts=criticalMap.map(([depth,fraction])=>{const theta=Math.PI*(1.04+.92*fraction),rad=r*Math.pow(depth/19,.72);return [cx+Math.cos(theta)*rad,cy+Math.sin(theta)*rad]});
 criticalMap.forEach(([depth,fraction,parent],i)=>{if(parent<0)return;const [x,y]=pts[i],[u,v]=pts[parent];ctx.strokeStyle=fraction<.5?'#a3d5b9':'#8fc4ed';ctx.globalAlpha=.24+depth*.018;ctx.beginPath();ctx.moveTo(u,v);ctx.quadraticCurveTo(u,(y+v)/2,x,y);ctx.stroke();ctx.fillStyle=depth<4?'#d8f785':'#badcdf';ctx.beginPath();ctx.arc(x,y,depth<4?2.4:1.35,0,2*Math.PI);ctx.fill()});
 ctx.globalAlpha=1;ctx.fillStyle='#c5d4c8';ctx.textAlign='center';ctx.font='12px monospace';ctx.fillText(t('New.grh · 801 modules','New.grh · 801 个模块'),cx,cy+25)
}
byId('language').onclick=()=>{lang=1-lang;try{localStorage.setItem(languageKey,lang?'zh':'en')}catch{}render()};
byId('search').oninput=cards;
window.addEventListener('hashchange',()=>{render();window.scrollTo(0,0)});
new ResizeObserver(drawField).observe(byId('field'));
render();
