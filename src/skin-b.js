/* ── 皮肤 B 的行为层 ─────────────────────────────────────────
   样式全在 skin-b.css。这里只做「CSS 做不到、又不该改别人文件本体」的几件事：
     1 打开皮肤（?skin=a 关掉，方便对照）
     2 新对话的串珠环主视觉
     3 批量任务：列表加进度列，详情把一根进度条换成四个读数 + 分段条
     4 工具卡按所在方向挂身份色；榜单前三挂名次珠；运行中/排队中给状态点分型

   和皮肤 A 一样用「渲染后扫一遍 DOM」：#view 会被整块重建，也会只换一截
   （页签、筛选），所以挂一个 MutationObserver，按帧合并，处理过的打标记，
   不会自己触发自己。 */

if(typeof MVP!=='undefined'&&MVP){(function(){

const off=/[?&]skin=a\b/.test(location.search);
if(off)return;
document.documentElement.setAttribute('data-skin','b');
/* 用户 2026-12-10：「尽量以浅色为主，不要出现深色」。
   没设过主题的人默认浅色（原来是跟随系统，系统是深色就整片变黑）。
   在设置里明确选了「跟随系统」或「深色」的，照旧尊重。 */
try{if(typeof LS!=='undefined'&&LS.get('theme','__unset')==='__unset'){LS.set('theme','light');if(typeof themeApply==='function')themeApply();}}catch(e){}

/* ── 2 串珠环 ────────────────────────────────────────────
   不是把 logo 放大：logo 是一笔连起来的轮廓，这里拆成一颗颗珠，
   沿一圈刻度由大到小排开，缺口处一颗朱珠跑出环外。
   刻度圈是仪器表盘的语言；珠由大到小是 logo 的语言。 */
function orbitSVG(){
  /* 珠和珠互相咬住一点（间距取两半径和的 0.86），连成一条链，
     读起来是 logo 的那串珠——也是染色质「串珠」模型——而不是一圈散点的加载转圈。
     环留一个缺口，缺口外挂那颗朱珠。 */
  const C=88,R=58,beads=[],gap=0.78;
  let a=-Math.PI/2+gap/2;
  const r0=10.6,r1=2.6,end=-Math.PI/2+Math.PI*2-gap/2;
  let r=r0;
  while(a<end&&beads.length<60){
    beads.push([C+R*Math.cos(a),C+R*Math.sin(a),r]);
    const t=(a-(-Math.PI/2+gap/2))/(end-(-Math.PI/2+gap/2));
    const rn=r0-(r0-r1)*Math.min(1,t+0.028);
    a+=(r+rn)*0.86/R;r=rn;
  }
  let ticks='';
  for(let i=0;i<72;i++){
    const t=i/72*Math.PI*2,maj=i%6===0,q1=75,q2=maj?81:78;
    ticks+='<line class="o-tick'+(maj?' is-major':'')+'" style="animation-delay:'+(i*5)+'ms" x1="'+(C+q1*Math.cos(t)).toFixed(2)+'" y1="'+(C+q1*Math.sin(t)).toFixed(2)
      +'" x2="'+(C+q2*Math.cos(t)).toFixed(2)+'" y2="'+(C+q2*Math.sin(t)).toFixed(2)+'"/>';
  }
  const fa=-Math.PI/2,fx=C+(R+1)*Math.cos(fa),fy=C+(R+1)*Math.sin(fa)-1;
  const nB=beads.length;
  return '<svg class="b-orbit" viewBox="0 0 176 176" aria-hidden="true" focusable="false">'
    +ticks
    +'<g class="o-chain">'+beads.map((b,i)=>'<circle class="o-bead" style="animation-delay:'+(120+i*22)+'ms;fill-opacity:'+(1-0.62*i/(beads.length-1)).toFixed(3)+'" cx="'+b[0].toFixed(2)+'" cy="'+b[1].toFixed(2)+'" r="'+b[2].toFixed(2)+'"/>').join('')+'</g>'
    +'<circle class="o-halo" style="animation-delay:'+(120+nB*22+200)+'ms" cx="'+fx.toFixed(2)+'" cy="'+fy.toFixed(2)+'" r="5.4"/>'
    +'<circle class="o-free" style="animation-delay:'+(120+nB*22+60)+'ms" cx="'+fx.toFixed(2)+'" cy="'+fy.toFixed(2)+'" r="5.4"/>'
    +'</svg>';
}
function hero(root){
  const g=root.querySelector('.rw-home .start-greeting');
  if(!g||g.querySelector('.b-orbit'))return;
  g.insertAdjacentHTML('afterbegin',orbitSVG());
}

/* ── 3 批量任务 ─────────────────────────────────────────── */
function bar(ok,err,total){
  const t=Math.max(1,total),pk=ok/t*100,pe=err/t*100;
  return '<span class="b-bar" aria-hidden="true">'
    +(pk>0?'<i class="ok" style="width:'+pk.toFixed(2)+'%"></i>':'')
    +(pe>0?'<i class="err" style="width:'+Math.max(pe,1.2).toFixed(2)+'%"></i>':'')+'</span>';
}
const n=s=>+(String(s||'').replace(/[^\d.]/g,''))||0;
function batchList(root){
  root.querySelectorAll('.rw-table table').forEach(tb=>{
    if(tb.dataset.bProg)return;
    const hs=[...tb.querySelectorAll('thead th')].map(th=>th.textContent.trim());
    const iT=hs.indexOf('总数'),iD=hs.indexOf('完成'),iF=hs.indexOf('失败'),iS=hs.indexOf('状态');
    if(iT<0||iD<0||iF<0||iS<0)return;
    tb.dataset.bProg='1';
    const th=document.createElement('th');th.textContent='进度';
    tb.querySelector('thead tr').children[iS].before(th);
    tb.querySelectorAll('tbody tr').forEach(tr=>{
      const c=tr.children;if(c.length<=iS)return;
      const T=n(c[iT].textContent),D=n(c[iD].textContent),F=n(c[iF].textContent);
      const pct=T?Math.round((D+F)/T*100):0;
      const td=document.createElement('td');td.className='b-prog-td';
      td.innerHTML='<span class="b-prog">'+bar(D,F,T)+'<span class="b-pct">'+pct+'%</span></span>';
      td.setAttribute('aria-label','已结束 '+pct+'%');
      c[iS].before(td);
    });
  });
}
/* 运行记录：「已完成 / 总数」一格写着 a / b，在下面挂一根细条 */
function runList(root){
  root.querySelectorAll('.rw-table table').forEach(tb=>{
    if(tb.dataset.bRun)return;
    const hs=[...tb.querySelectorAll('thead th')].map(th=>th.textContent.replace(/\s/g,''));
    const i=hs.indexOf('已完成/总数');if(i<0)return;
    tb.dataset.bRun='1';
    tb.querySelectorAll('tbody tr').forEach(tr=>{
      const td=tr.children[i];if(!td)return;
      const m=td.textContent.match(/([\d,]+)\s*\/\s*([\d,]+)/);if(!m)return;
      const D=n(m[1]),T=n(m[2]);
      const st=(tr.querySelector('.rw-status')||{}).textContent||'';
      const F=/失败|部分成功/.test(st)?T-D:0;
      td.insertAdjacentHTML('beforeend','<span class="b-prog is-inline">'+bar(D,F,T)+'</span>');
    });
  });
}
function batchDetail(root){
  root.querySelectorAll('.rw-panel').forEach(p=>{
    const pg=p.querySelector(':scope>progress');
    if(!pg||p.dataset.bKpi)return;
    p.dataset.bKpi='1';
    const T=+pg.max||0;
    const hints=[...p.querySelectorAll(':scope>.rw-hint')];
    const txt=hints.map(h=>h.textContent).join(' ');
    const D=n((txt.match(/完成\s*([\d,]+)/)||[])[1]),F=n((txt.match(/失败\s*([\d,]+)/)||[])[1]);
    const W=Math.max(0,T-D-F);
    const k=(lbl,v,cls)=>'<div class="b-kpi'+(cls?' '+cls:'')+(v===0?' is-zero':'')+'"><dt>'+lbl+'</dt><dd>'+v.toLocaleString('en-US')+'</dd></div>';
    const html='<dl class="b-kpis">'+k('总数',T)+k('完成',D)+k('失败',F,F?'is-err':'')+k('未结束',W)+'</dl>'
      +'<div class="b-prog is-wide">'+bar(D,F,T)+'<span class="b-pct">'+(T?Math.round((D+F)/T*100):0)+'%</span></div>';
    (hints[0]||pg).insertAdjacentHTML('beforebegin',html);
    pg.classList.add('b-hidden');
    hints.forEach(h=>{if(/已结束|完成|失败/.test(h.textContent))h.classList.add('sr')});
  });
}

/* ── 4 身份色、名次、状态分型 ─────────────────────────── */
const LINE={'遗传与基因组学':'gene','神经与行为科学':'brain','微生物与病毒学':'virome','生物工程':'protein','计算与组学':'vcell','通用工具':'general'};
function toolLines(root){
  root.querySelectorAll('.rw-tool-groups>section').forEach(s=>{
    if(s.dataset.line)return;
    const k=LINE[(s.getAttribute('aria-label')||'').trim()]||LINE[(s.querySelector('h2,h3')||{}).textContent];
    if(!k)return;
    s.dataset.line=k;const h=s.querySelector('h2');if(h)h.dataset.line=k;
  });
}
const LINE2={'生物工程':'protein','遗传与基因组学':'gene','功能基因组学':'gene','神经与行为科学':'brain','神经科学':'brain','微生物与病毒学':'virome','病毒学':'virome','计算与组学':'vcell','虚拟细胞':'vcell','通用工具':'general'};
function detailLine(root){
  const h=root.querySelector('.td-hero');if(!h||h.dataset.line)return;
  const k=LINE2[((h.querySelector('small')||{}).textContent||'').trim()]||'general';
  h.dataset.line=k;
}
function ranks(root){
  root.querySelectorAll('.rw-table table').forEach(tb=>{
    if(tb.dataset.bRank)return;
    const th=tb.querySelector('thead th');
    if(!th||th.textContent.trim()!=='排名')return;
    tb.dataset.bRank='1';
    tb.querySelectorAll('tbody tr').forEach(tr=>{
      const td=tr.children[0],v=parseInt(td.textContent,10);
      if(v>=1&&v<=3)td.innerHTML='<span class="b-rank r'+v+'"><i aria-hidden="true"></i>'+v+'</span>';
    });
  });
}
function statuses(root){
  root.querySelectorAll('.rw-status:not([data-st])').forEach(s=>{
    const t=s.textContent.trim();
    s.dataset.st=/运行中|执行中|进行中/.test(t)?'run':/排队|等待/.test(t)?'queue':'-';
  });
}

/* 很短的格子（FASTA、CSV、个人收藏）收紧内边距后会被挤成两行；只给这种短词禁折行 */
function shortCells(root){
  root.querySelectorAll('.rw-table td:not([data-b-nw])').forEach(td=>{
    td.dataset.bNw='1';
    if(!td.children.length&&td.textContent.trim().length<=6)td.classList.add('b-nw');
  });
}
function enhance(){
  const v=document.getElementById('view');if(!v)return;
  try{hero(v)}catch(e){}
  try{batchList(v)}catch(e){}
  try{batchDetail(v)}catch(e){}
  try{runList(v)}catch(e){}
  try{detailLine(v)}catch(e){}
  try{toolLines(v)}catch(e){}
  try{ranks(v)}catch(e){}
  try{statuses(document)}catch(e){}
  try{shortCells(v)}catch(e){}
}
let raf=0;
const kick=()=>{if(raf)return;raf=requestAnimationFrame(()=>{raf=0;enhance()})};
const v=document.getElementById('view');
if(v)new MutationObserver(kick).observe(v,{childList:true,subtree:true});
enhance();

})()}
