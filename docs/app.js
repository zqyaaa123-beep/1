const $ = id => document.getElementById(id);
const NS = 'http://www.w3.org/2000/svg';
const TYPES = {attack:'��������',defense:'���س���',site:'����',mid:'��·',route:'·�� / ��ս�ռ�'};
const COLORS = {attack:'#2683ba',defense:'#c76f58',site:'#916dca',mid:'#d6a63f',route:'#8798a7'};
const ANCHORS = ['atk','def','A','B','mid'];
let graph, view = 'detailed', selected = null, linking = false, drag = null, reference = '';

function node(id,label,type,x,y,layer=0){return {id,label,type,x,y,layer};}
function edge(from,to){return {id:crypto.randomUUID(),from,to};}
function randomGraph(){
  const richness=+$('routes').value, levels=+$('layers').value, scale=$('scale').value;
  const variant=Math.floor(Math.random()*4), jitter=scale==='compact'?16:scale==='large'?48:32;
  const n=[node('atk','��������','attack',94,340),node('def','���س���','defense',912,340),node('A','A ����','site',750,155),node('B','B ����','site',750,530),node('mid','��·','mid',493,340),node('t','����������','route',245,340),node('a1','A ǰ����','route',455,155),node('b1','B ǰ����','route',455,530),node('a2','A ����','route',641,255),node('b2','B ����','route',641,439),node('dt','���ع�����','route',862,340),node('da','A �������','route',845,205),node('db','B �������','route',845,485)];
  if(levels>1)n.find(x=>x.id==='a2').layer=1;
  if(levels>2)n.find(x=>x.id==='b2').layer=2;
  for(const x of n){if(!ANCHORS.includes(x.id)){x.x+=Math.round((Math.random()-.5)*jitter*2);x.y+=Math.round((Math.random()-.5)*jitter*2);}}
  let pairs=[['atk','t'],['t','a1'],['t','b1'],['t','mid'],['a1','A'],['b1','B'],['mid','a2'],['mid','b2'],['a2','A'],['b2','B'],['def','dt'],['dt','da'],['dt','db'],['da','A'],['db','B']];
  if(variant===0)pairs.push(['a1','mid']);
  if(variant===1)pairs.push(['b1','mid']);
  if(variant===2)pairs.push(['a1','b2']);
  if(variant===3)pairs.push(['b1','a2']);
  if(richness>=2)pairs.push(['a1','a2'],['b1','b2']);
  if(richness>=3)pairs.push(['a2','b2'],['da','db']);
  return {nodes:n,edges:pairs.map(([a,b])=>edge(a,b)),meta:{variant:variant+1,richness,levels,scale,created:new Date().toLocaleString('zh-CN')}};
}
function byId(id){return graph.nodes.find(x=>x.id===id);}
function neighbors(id){return graph.edges.flatMap(e=>e.from===id?[e.to]:e.to===id?[e.from]:[]);}
function basicGraph(){
  const anchors=graph.nodes.filter(n=>ANCHORS.includes(n.id));
  const links=new Set();
  for(const origin of anchors){const seen=new Set([origin.id]);const queue=[origin.id];
    while(queue.length){const current=queue.shift();for(const next of neighbors(current)){
      if(next===origin.id)continue;
      if(ANCHORS.includes(next)){links.add([origin.id,next].sort().join('|'));continue;}
      if(!seen.has(next)){seen.add(next);queue.push(next);}
    }}
  }
  return {nodes:anchors,edges:[...links].map(s=>{const [from,to]=s.split('|');return {id:s,from,to};})};
}
function checks(){
  const ids=graph.nodes.map(n=>n.id);
  const required=['atk','def','A','B'];
  const out=[{ok:required.every(x=>ids.includes(x)),text:'��Ҫ�ڵ㣺������������ A/B ����'}];
  if(!ids.length)return out;
  const seen=new Set([ids[0]]),queue=[ids[0]];
  while(queue.length)for(const v of neighbors(queue.shift()))if(!seen.has(v)){seen.add(v);queue.push(v);}
  out.push({ok:seen.size===ids.length,text:`������ͨ��${seen.size}/${ids.length} ���ڵ㴦��ͬһ��ͨ����`});
  for(const site of ['A','B']){
    const entry=neighbors(site).filter(x=>x!=='da'&&x!=='db'&&x!=='dt'&&x!=='def');
    out.push({ok:entry.length>=2,text:`${site} �㣺${entry.length} ���Ƿ��ز�ֱ����ڣ�Ŀ������ 2 ����`});
  }
  for(const spawn of ['atk','def'])out.push({ok:!neighbors(spawn).some(x=>['A','B','mid'].includes(x)),text:`${spawn==='atk'?'����':'����'}�����㣺û��ֱ���������·`});
  out.push({ok:!graph.nodes.some(x=>neighbors(x.id).length===0),text:'�޹����ڵ�'});
  return out;
}
function element(tag,attrs={},parent){const x=document.createElementNS(NS,tag);for(const [k,v] of Object.entries(attrs))x.setAttribute(k,v);parent?.appendChild(x);return x;}
function point(event){const p=$('graph').createSVGPoint();p.x=event.clientX;p.y=event.clientY;return p.matrixTransform($('graph').getScreenCTM().inverse());}
function render(){
  const svg=$('graph');svg.replaceChildren();$('viewTitle').textContent=view==='basic'?'��������':'��ϸ����';
  document.querySelectorAll('[data-view]').forEach(b=>b.classList.toggle('active',b.dataset.view===view));
  if(reference){const pattern=element('image',{href:reference,x:0,y:0,width:1000,height:680,preserveAspectRatio:'xMidYMid meet',class:'image-overlay'},svg);}
  const data=view==='basic'?basicGraph():graph;
  element('text',{x:42,y:45,class:'anchor-label'},svg).textContent=view==='basic'?'ս������ �� ������ϸ���˹���':'�ռ�ڵ� �� �϶���༭';
  for(const e of data.edges){const a=byId(e.from),b=byId(e.to);if(!a||!b)continue;
    const cls=['edge',a.layer!==b.layer?'cross':'',selected?.kind==='edge'&&selected.id===e.id?'selected':''].join(' ');
    element('line',{x1:a.x,y1:a.y,x2:b.x,y2:b.y,class:cls},svg);
    const hit=element('line',{x1:a.x,y1:a.y,x2:b.x,y2:b.y,class:'edge-hit'},svg);
    if(view==='detailed')hit.addEventListener('pointerdown',ev=>{ev.stopPropagation();selected={kind:'edge',id:e.id};linking=false;render();});
  }
  for(const n of data.nodes){const g=element('g',{class:`node ${selected?.kind==='node'&&selected.id===n.id?'selected':''}`,transform:`translate(${n.x} ${n.y})`},svg);
    element('circle',{r:view==='basic'?23:19,fill:COLORS[n.type]||COLORS.route},g);
    if(n.layer>0)element('text',{x:0,y:4,'text-anchor':'middle',class:'layer'},g).textContent=n.layer+1+'F';
    element('text',{x:0,y:view==='basic'?47:40,'text-anchor':'middle'},g).textContent=n.label;
    g.addEventListener('pointerdown',ev=>{ev.stopPropagation();if(view==='basic')return;
      if(linking&&selected?.kind==='node'&&selected.id!==n.id){addEdge(selected.id,n.id);linking=false;render();return;}
      selected={kind:'node',id:n.id};drag={id:n.id,start:point(ev)};g.setPointerCapture(ev.pointerId);renderEditor();
    });
    g.addEventListener('pointermove',ev=>{if(!drag||drag.id!==n.id||view==='basic')return;const p=point(ev);n.x=Math.min(960,Math.max(40,Math.round(p.x)));n.y=Math.min(620,Math.max(50,Math.round(p.y)));g.setAttribute('transform',`translate(${n.x} ${n.y})`);});
    g.addEventListener('pointerup',()=>{if(drag){drag=null;persist();render();}});
  }
  $('nodeCount').textContent=graph.nodes.length;$('edgeCount').textContent=graph.edges.length;
  $('checks').replaceChildren(...checks().map(c=>{const el=document.createElement('div');el.className=`check ${c.ok?'ok':'warn'}`;el.textContent=`${c.ok?'?':'!'} ${c.text}`;return el;}));
  $('variant').textContent=`���˱仯 ${graph.meta.variant||'�ֶ�'} �� ·�߷ḻ�� ${graph.meta.richness||'�Զ���'} �� �� ${graph.nodes.length} ����ϸ�ڵ㡣�������ǻ���ͼ�ṹ���в���������ƽ�⡣`;
  $('hint').textContent=view==='basic'?'������������ϸ���˹��ɣ����л�����ϸ���˱༭':linking?'��ѡ��һ�ڵ㽨������':'ѡ��ڵ�����߿�ʼ�༭������հ״����ӽڵ�';
  renderEditor();
}
function addEdge(from,to){if(graph.edges.some(e=>(e.from===from&&e.to===to)||(e.from===to&&e.to===from)))return;graph.edges.push(edge(from,to));persist();}
function renderEditor(){const root=$('editor');root.replaceChildren();
  if(view==='basic'){root.className='empty';root.textContent='���������Զ����ɡ����л�����ϸ���˱༭ͨ�й�ϵ��';return;}
  if(!selected){root.className='empty';root.textContent='ѡ����ϸ�����еĽڵ�����ߡ��������˻�ͬ�����ɸ��¡�';return;}
  root.className='';
  const actions=document.createElement('div');actions.className='small-actions';
  if(selected.kind==='edge'){
    const e=graph.edges.find(x=>x.id===selected.id);if(!e){selected=null;renderEditor();return;}
    root.textContent=`���ӣ�${byId(e.from)?.label||e.from} ? ${byId(e.to)?.label||e.to}`;
    const del=button('ɾ������','subtle danger',()=>{graph.edges=graph.edges.filter(x=>x.id!==e.id);selected=null;persist();render();});actions.append(del);root.append(actions);return;
  }
  const n=byId(selected.id);if(!n){selected=null;renderEditor();return;}
  const name=document.createElement('label');name.className='editor-label';name.textContent='�ڵ�����';const input=document.createElement('input');input.value=n.label;input.addEventListener('change',()=>{n.label=input.value.trim()||n.label;persist();render();});name.append(input);
  const type=document.createElement('label');type.className='editor-label';type.textContent='�ڵ�����';const select=document.createElement('select');for(const [k,v] of Object.entries(TYPES)){const opt=document.createElement('option');opt.value=k;opt.textContent=v;select.append(opt);}select.value=n.type;select.disabled=ANCHORS.includes(n.id);select.onchange=()=>{n.type=select.value;persist();render();};type.append(select);
  const floor=document.createElement('label');floor.className='editor-label';floor.textContent='¥��';const f=document.createElement('select');for(let i=0;i<3;i++){const opt=document.createElement('option');opt.value=i;opt.textContent=`${i+1} ��`;f.append(opt);}f.value=n.layer;f.onchange=()=>{n.layer=+f.value;persist();render();};floor.append(f);
  actions.append(button(linking?'ȡ������':'���ӽڵ�','subtle',()=>{linking=!linking;render();}));
  if(!ANCHORS.includes(n.id))actions.append(button('ɾ���ڵ�','subtle danger',()=>{graph.nodes=graph.nodes.filter(x=>x.id!==n.id);graph.edges=graph.edges.filter(x=>x.from!==n.id&&x.to!==n.id);selected=null;persist();render();}));
  root.append(name,type,floor,actions);
}
function button(label,cls,handler){const b=document.createElement('button');b.textContent=label;b.className=cls;b.onclick=handler;return b;}
function persist(){localStorage.setItem('fps-topology-v1',JSON.stringify(graph));}
function validGraph(data){if(!data||!Array.isArray(data.nodes)||!Array.isArray(data.edges))return false;
  const ids=new Set(data.nodes.map(n=>n.id));return data.nodes.every(n=>typeof n.id==='string'&&typeof n.label==='string'&&Number.isFinite(n.x)&&Number.isFinite(n.y)&&Number.isFinite(n.layer)&&TYPES[n.type])&&ids.size===data.nodes.length&&data.edges.every(e=>typeof e.id==='string'&&ids.has(e.from)&&ids.has(e.to)&&e.from!==e.to)&&['atk','def','A','B','mid'].every(id=>ids.has(id));}
$('graph').addEventListener('pointerdown',ev=>{if(view==='basic'||ev.target!==$('graph'))return;const p=point(ev);const id='n'+crypto.randomUUID().slice(0,8);graph.nodes.push(node(id,'�¿ռ�','route',Math.round(p.x),Math.round(p.y)));selected={kind:'node',id};persist();render();});
$('generate').onclick=()=>{graph=randomGraph();selected=null;linking=false;persist();render();};
document.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>{view=b.dataset.view;selected=null;linking=false;render();});
$('routes').oninput=()=>{$('routesText').textContent=$('routes').value+' / 3';};
$('save').onclick=()=>{const blob=new Blob([JSON.stringify(graph,null,2)],{type:'application/json'});const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='fps-topology.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);};
$('import').onchange=async ev=>{const file=ev.target.files[0];if(!file)return;try{const data=JSON.parse(await file.text());if(!validGraph(data))throw Error('�ڵ㡢���ӻ��Ҫ�ڵ㲻����');graph=data;graph.meta||={variant:'����'};selected=null;persist();render();}catch(e){alert('�޷��������ˣ�'+e.message);}ev.target.value='';};
$('image').onchange=ev=>{const file=ev.target.files[0];if(!file)return;if(!file.type.startsWith('image/')){alert('��ѡ��ͼƬ');return;}const reader=new FileReader();reader.onload=()=>{reference=reader.result;$('imageStatus').textContent=`�Ѽ��أ�${file.name}����������ͼ��`;render();};reader.readAsDataURL(file);};
$('clearImage').onclick=()=>{reference='';$('image').value='';$('imageStatus').textContent='δ�ϴ��ο�ͼ';render();};
document.addEventListener('keydown',ev=>{if((ev.key==='Delete'||ev.key==='Backspace')&&document.activeElement===document.body&&selected?.kind==='edge'){graph.edges=graph.edges.filter(e=>e.id!==selected.id);selected=null;persist();render();}});
try{const saved=JSON.parse(localStorage.getItem('fps-topology-v1'));graph=validGraph(saved)?saved:randomGraph();}catch{graph=randomGraph();}
persist();render();

