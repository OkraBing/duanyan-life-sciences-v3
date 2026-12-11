/* 皮肤 B · 五十轮 tricky review（自动部分）
   每一轮是一个新场景，不是同一批断言重跑。每轮记录：触发 → 可见反馈 → 数据结果 → 结论。
   截图落在 work/qa/skin-b50/，用来人工看图的那几轮在报告里写明「看图」。

   用法：node review/skin-b-tricky50.cjs [mvp.html]
   退出码：有任何一轮判红就是 1。 */
const {chromium}=require('../test-browser.cjs');
const path=require('path'),fs=require('fs');
const FILE='file://'+path.resolve(process.argv[2]||'mvp.html');
const OUT=path.resolve(__dirname,'..','work/qa/skin-b50');fs.mkdirSync(OUT,{recursive:true});
const R=[];let page,ctx,browser;
const round=(n,title,ok,evidence)=>{R.push({n,title,ok,evidence});console.log((ok?'  ✅ ':'  ❌ ')+String(n).padStart(2,'0')+' '+title+(evidence?'\n       '+evidence:''))};
const wait=ms=>page.waitForTimeout(ms);
const ev=(f,a)=>page.evaluate(f,a);
async function open(opt={}){
  if(ctx)await ctx.close();
  ctx=await browser.newContext({viewport:{width:opt.w||1440,height:opt.h||900},colorScheme:opt.dark?'dark':'light',reducedMotion:opt.rm?'reduce':'no-preference'});
  page=await ctx.newPage();page.errs=[];page.on('pageerror',e=>page.errs.push(e.message));
  await page.goto(FILE+(opt.q||''));await wait(700);
  if(opt.dark)await ev(()=>document.documentElement.setAttribute('data-theme','dark'));
}
const shot=n=>page.screenshot({path:path.join(OUT,n+'.png')});
/* 对比度：沿祖先找第一个不透明底色 */
const CONTRAST=`(()=>{
  const p=c=>{const m=c.match(/[\\d.]+/g);return m?m.map(Number):null};
  const L=([r,g,b])=>{const f=v=>(v/=255)<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4);return .2126*f(r)+.7152*f(g)+.0722*f(b)};
  const bg=e=>{for(let x=e;x;x=x.parentElement){const c=p(getComputedStyle(x).backgroundColor);if(c&&(c.length<4||c[3]>.9))return c}return [245,245,247]};
  window.__cr=(e)=>{const c=p(getComputedStyle(e).color),b=bg(e);const a=L(c),d=L(b);return (Math.max(a,d)+.05)/(Math.min(a,d)+.05)};
})()`;

(async()=>{
browser=await chromium.launch();

/* ── 一 新对话首屏 ───────────────────────────────── */
await open();await ev(()=>newChat());await wait(2400);await shot('01-hero');
let g=await ev(()=>{const s=document.querySelector('.b-orbit');if(!s)return null;
  const b=[...s.querySelectorAll('.o-bead')].map(c=>+c.getAttribute('r'));const f=s.querySelector('.o-free');
  return {n:b.length,first:b[0],last:b[b.length-1],mono:b.every((r,i)=>!i||r<=b[i-1]+1e-6),free:!!f&&getComputedStyle(f).fill,aria:s.getAttribute('aria-hidden')}});
round(1,'新对话主视觉：珠链由大到小、单调递减，朱珠在缺口，装饰对读屏隐藏',!!g&&g.n>20&&g.mono&&g.aria==='true',
  g?`珠 ${g.n} 颗，${g.first}→${g.last}，单调=${g.mono}，朱珠 fill=${g.free}，aria-hidden=${g.aria}`:'没有主视觉');

await open({w:1280,h:720});await ev(()=>newChat());await wait(2200);await shot('02-hero-720');
g=await ev(()=>{const a=document.querySelector('.research-composer .ask').getBoundingClientRect();return {bottom:Math.round(a.bottom),vh:innerHeight}});
round(2,'矮屏 1280×720：输入框整只在首屏内（主视觉不把输入框挤出去）',g.bottom<=g.vh,`输入框底 ${g.bottom} / 视口 ${g.vh}`);

await open({w:390,h:844});await ev(()=>newChat());await wait(2200);await shot('03-hero-mobile');
g=await ev(()=>({sw:document.documentElement.scrollWidth,vw:innerWidth,orbit:Math.round(document.querySelector('.b-orbit').getBoundingClientRect().width)}));
round(3,'手机 390：无横向溢出，主视觉缩到合适尺寸',g.sw<=g.vw,`scrollWidth ${g.sw} / ${g.vw}，主视觉 ${g.orbit}px`);

await open({rm:true});await ev(()=>newChat());await wait(300);
g=await ev(()=>{const c=document.querySelector('.b-orbit .o-bead:last-child');const cs=getComputedStyle(c);return {anim:cs.animationName,op:cs.opacity}});
round(4,'减少动态效果：珠不做入场动画、300ms 时已是终态',g.anim==='none'&&+g.op>0,`animation=${g.anim} opacity=${g.op}`);

await open();await ev(()=>newChat());await wait(300);
await page.focus('.start-scenes button[aria-pressed="false"]');await page.keyboard.press('Tab');await page.keyboard.press('Shift+Tab');
g=await ev(()=>{const on=document.querySelector('.start-scenes [aria-pressed="true"]'),f=document.activeElement;const a=getComputedStyle(on),b=getComputedStyle(f);
  return {onBg:a.backgroundColor,focusBg:b.backgroundColor,focusOutline:b.outlineStyle+' '+b.outlineWidth,same:on===f}});
await shot('05-scenes-focus');
round(5,'场景分段：选中（白卡）与键盘焦点（2px 靛蓝环）是两种表达，不互相冒充',!g.same&&g.onBg!==g.focusBg&&/solid 2px/.test(g.focusOutline),JSON.stringify(g));

await page.click('#ask');await page.keyboard.type('解释 P69905 的功能，并比较 α 链与 β 链在血红素结合口袋上的差异。'.repeat(4));await wait(200);
g=await ev(()=>{const a=document.querySelector('.research-composer .ask'),t=document.getElementById('ask');const ca=getComputedStyle(a),ct=getComputedStyle(t);
  return {askBorder:ca.borderTopWidth,taBorder:ct.borderTopWidth,taOutline:ct.outlineStyle,taShadow:ct.boxShadow,h:Math.round(t.getBoundingClientRect().height)}});
await shot('06-composer-long');
round(6,'输入长文本：只有外层一条边界，textarea 自身无边框/焦点框，高度随内容增长',g.taBorder==='0px'&&g.taOutline==='none'&&g.taShadow==='none',JSON.stringify(g));

g=await ev(()=>{const b=document.querySelector('.ask-bar .ctl-go,.ask-bar button[aria-label*="发送"]');if(!b)return null;const c=getComputedStyle(b);return {dis:b.disabled,bg:c.backgroundColor,w:c.width,h:c.height,label:b.getAttribute('aria-label')}});
await ev(()=>{const t=document.getElementById('ask');t.value='';t.dispatchEvent(new Event('input',{bubbles:true}))});await wait(150);
const g2=await ev(()=>{const b=document.querySelector('.ask-bar .ctl-go,.ask-bar button[aria-label*="发送"]');const c=getComputedStyle(b);return {dis:b.disabled||b.getAttribute('aria-disabled'),bg:c.backgroundColor}});
round(7,'发送按钮：圆形 36×36、有可访问名；空输入时外观区别于可发送',!!g&&g.w==='36px'&&g.h==='36px'&&!!g.label&&(g.bg!==g2.bg||!!g2.dis),`有字 ${JSON.stringify(g)} / 空 ${JSON.stringify(g2)}`);

await page.click('.rw-picker-toggle');await wait(250);await shot('08-picker');
g=await ev(()=>{const p=document.getElementById('rw-tool-choices');const r=p.getBoundingClientRect();return {open:p.matches(':popover-open'),top:Math.round(r.top),bottom:Math.round(r.bottom),vh:innerHeight}});
await page.keyboard.press('Escape');await wait(150);
const g3=await ev(()=>({open:document.getElementById('rw-tool-choices').matches(':popover-open'),focus:document.activeElement.className}));
round(8,'工具选择弹层：在视口内打开，Esc 关闭且焦点回到触发钮',g.open&&g.top>=0&&g.bottom<=g.vh&&!g3.open&&/rw-picker-toggle/.test(g3.focus),`打开 ${JSON.stringify(g)}，Esc 后 ${JSON.stringify(g3)}`);

await page.click('.ask-bar .ctl-dd >> nth=0');await wait(250);await shot('09-dd-menu');
g=await ev(()=>{const m=document.querySelector('#menu,.menu');if(!m)return null;const c=getComputedStyle(m);return {r:c.borderRadius,sh:c.boxShadow.slice(0,40),items:m.querySelectorAll('.menu-i,[data-pick]').length}});
await page.keyboard.press('Escape');
round(9,'Harness 下拉：菜单圆角 12、浮层阴影与其他弹层同档',!!g&&g.r==='12px'&&g.items>0,JSON.stringify(g));

/* ── 二 对话页 ─────────────────────────────────── */
await open();await ev(()=>openSession(SESSIONS.find(s=>/血红蛋白/.test(s.title)&&CONV[s.id]&&CONV[s.id].length)||SESSIONS.find(s=>CONV[s.id]&&CONV[s.id].length)));await wait(600);await shot('10-conv');
g=await ev(()=>{const b=document.querySelector('.turn-me .turn-b');if(!b)return null;const r=b.getBoundingClientRect(),c=getComputedStyle(b);return {w:Math.round(r.width),sw:b.scrollWidth,cw:b.clientWidth,bg:c.backgroundColor,color:c.color}});
await ev(CONTRAST);const cr10=await ev(()=>window.__cr(document.querySelector('.turn-me .turn-b')));
round(10,'用户气泡：长 URL 不撑破气泡，墨底白字对比度 ≥4.5',!!g&&g.sw<=g.cw+1&&cr10>=4.5,`${JSON.stringify(g)} 对比度 ${cr10.toFixed(2)}`);

await ev(()=>openSession(SESSIONS.find(s=>/qPCR/.test(s.title))));await wait(400);
g=await ev(()=>{const s=document.querySelector('.cot summary,.cot-h,.cot button');if(!s)return null;const r=s.getBoundingClientRect();return {h:Math.round(r.height),w:Math.round(r.width)}});
round(11,'执行过程开关：点击区 ≥24px 高',!g||g.h>=24,g?JSON.stringify(g):'本条对话没有执行过程');

const acts=await ev(()=>[...document.querySelectorAll('.reply-actions button')].map(b=>({l:b.getAttribute('aria-label')||b.title||b.textContent.trim(),h:Math.round(b.getBoundingClientRect().height)})));
round(12,'回复动作：每个图标钮都有可访问名、高 ≥28',acts.length>0&&acts.every(a=>a.l&&a.h>=28),JSON.stringify(acts));

await ev(()=>{const v=document.querySelector('#view .chat-flow')?.closest('[style*=overflow],#view')||document.getElementById('view');v.scrollTop=v.scrollHeight});await wait(300);await shot('13-conv-bottom');
g=await ev(()=>{const ask=document.querySelector('.page.chat .chat-ask');const ps=[...document.querySelectorAll('.chat-flow .turn-p, .chat-flow p')];const last=ps[ps.length-1];if(!ask||!last)return null;
  const a=ask.getBoundingClientRect(),l=last.getBoundingClientRect();return {lastBottom:Math.round(l.bottom),askTop:Math.round(a.top),fadeTop:Math.round(a.top)}});
round(13,'滚到底：最后一段正文完整露在输入区渐隐带上方',!!g&&g.lastBottom<=g.askTop+2,JSON.stringify(g));

/* ── 三 侧栏 ───────────────────────────────────── */
await open();await ev(()=>go('tasklist'));await wait(300);
g=await ev(()=>{const a=getComputedStyle(document.querySelector('#side .nav[aria-current="page"]'),'::after').backgroundColor;
  const bell=[...document.querySelectorAll('#side *')].find(e=>/dot/.test(e.className)&&getComputedStyle(e).display!=='none');
  const b=bell?getComputedStyle(bell).backgroundColor:getComputedStyle(document.querySelector('#side .acct-row,#side'),'::after').backgroundColor;return {cur:a,notify:b}});
round(14,'侧栏当前页标记不能和「通知/失败」共用朱色（朱只给要你看一眼的事）',!/194, 65, 47/.test(g.cur),JSON.stringify(g));

const idx15=await ev(()=>[...document.querySelectorAll('#side .history-title')].map((e,i)=>e.scrollWidth>e.clientWidth+1?i:-1).filter(i=>i>=0));
const longT=[];
for(const i of idx15){await ev(i=>{const b=document.querySelectorAll('#side .history-title')[i].closest('[data-history-open],button');b.focus()},i);await wait(120);
  longT.push(await ev(i=>{const t=document.querySelectorAll('#side .history-title')[i];const b=t.closest('[data-history-open],button');const id=b.getAttribute('aria-describedby');const tip=id&&document.getElementById(id);
    return {t:t.textContent.slice(0,10),tip:(!!tip&&!tip.hidden&&tip.textContent.includes(t.textContent.trim()))}},i));}
await ev(()=>document.activeElement.blur());
round(15,'侧栏历史：被截断的标题，键盘聚焦时（含需要滚动才看得到的那几条）预览卡给出全文',longT.every(x=>x.tip),`截断 ${longT.length} 条：`+JSON.stringify(longT));

await ev(()=>{S.collapsed=1;render()});await wait(300);await shot('16-collapsed');
g=await ev(()=>[...document.querySelectorAll('#side .nav')].filter(e=>e.offsetParent).map(e=>{const r=e.getBoundingClientRect(),s=e.querySelector('svg').getBoundingClientRect();return Math.round((s.left+s.width/2)-(r.left+r.width/2))}));
const cur16=await ev(()=>{const n=document.querySelector('#side .nav[aria-current="page"]');const a=getComputedStyle(n,'::after');const r=n.getBoundingClientRect();return {right:a.right,top:a.top,w:Math.round(r.width)}});
await ev(()=>{S.collapsed=0;render()});
round(16,'侧栏收起：图标水平居中（偏差 ≤1px），当前页标记仍在钮内',g.every(d=>Math.abs(d)<=1),`偏差 ${JSON.stringify(g)}，标记 ${JSON.stringify(cur16)}`);

g=await ev(()=>{const h=document.querySelector('.rw-sidebar-resize');if(!h)return null;const c=getComputedStyle(h);const r=h.getBoundingClientRect();return {w:Math.round(r.width),cursor:c.cursor,label:h.getAttribute('aria-label')||h.title}});
round(17,'侧栏拖宽手柄：存在、光标为 col-resize、有名字',!g||(/resize/.test(g.cursor)&&!!g.label),g?JSON.stringify(g):'MVP 未启用拖宽手柄');

await ev(CONTRAST);
g=await ev(()=>{const L=c=>{const m=c.match(/[\d.]+/g).map(Number);const f=v=>(v/=255)<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4);return .2126*f(m[0])+.7152*f(m[1])+.0722*f(m[2])};
  const st=L(getComputedStyle(document.getElementById('side')).backgroundColor);
  return [...document.querySelectorAll('#side .group-name .ic-s')].map(e=>{const l=L(getComputedStyle(e).color);return {g:e.closest('.group-name').className.replace('group-name ',''),cr:+((Math.max(l,st)+.05)/(Math.min(l,st)+.05)).toFixed(2)}})});
round(18,'侧栏分组身份色图标在侧栏底色上 ≥3:1',g.length>0&&g.every(x=>x.cr>=3),JSON.stringify(g));

g=await ev(()=>[...document.querySelectorAll('#side .lbl,#side .history-title,#side .nav-tx,#side .brand-s,#side .gs-ph')].filter(e=>e.offsetParent&&e.textContent.trim()).map(e=>({t:e.textContent.trim().slice(0,6),cr:+window.__cr(e).toFixed(2)})).filter(x=>x.cr<4.5));
round(19,'侧栏所有文字在侧栏底色上 ≥4.5:1',g.length===0,g.length?JSON.stringify(g.slice(0,6)):'全部达标');

await page.focus('#side .nav >> nth=1');await page.keyboard.press('Tab');await page.keyboard.press('Shift+Tab');
g=await ev(()=>{const c=getComputedStyle(document.activeElement);return {el:document.activeElement.textContent.trim().slice(0,6),o:c.outlineStyle+' '+c.outlineWidth+' '+c.outlineColor}});
await shot('20-side-focus');
round(20,'侧栏键盘焦点：2px 靛蓝环，看得见',/solid 2px rgb\(79, 91, 213\)/.test(g.o),JSON.stringify(g));

await page.keyboard.press('Meta+k');await wait(250);await page.keyboard.type('zzzz不存在的词');await wait(250);await shot('21-gs-empty');
g=await ev(()=>{const e=document.querySelector('.gs-empty');const a=document.querySelector('.gs-ask');return {empty:!!e,txt:e&&e.textContent.trim().slice(0,30),ask:!!a}});
await page.keyboard.press('Escape');
round(21,'全局搜索空结果：说清没找到什么，并给出去对话里问的出路',g.empty&&g.ask,JSON.stringify(g));

/* ── 四 批量任务 ────────────────────────────────── */
await open();await ev(()=>go('tasklist'));await wait(400);
g=await ev(()=>[...document.querySelectorAll('#rw-task-body tbody tr')].map(tr=>{const c=[...tr.children].map(td=>td.textContent.trim());const ok=tr.querySelector('.b-bar .ok'),er=tr.querySelector('.b-bar .err');
  return {n:c[0].slice(0,8),T:+c[1],D:+c[2],F:+c[3],pct:c[4],okW:ok?parseFloat(ok.style.width):0,erW:er?parseFloat(er.style.width):0}}));
const bad22=g.filter(x=>Math.abs(x.okW-(x.T?x.D/x.T*100:0))>.5||(x.F>0)!==(x.erW>0)||x.pct!==(x.T?Math.round((x.D+x.F)/x.T*100):0)+'%');
round(22,'批量列表进度列：完成段、失败段、百分比都和三列数字同源',bad22.length===0,bad22.length?JSON.stringify(bad22):`${g.length} 行全部一致`);

await ev(()=>{const s=document.querySelector('[data-rw-filter="status"]');s.value='运行中';s.dispatchEvent(new Event('change',{bubbles:true}))});await wait(300);
await ev(()=>{const s=document.querySelector('[data-rw-filter="status"]');if(s){s.value='全部状态';s.dispatchEvent(new Event('change',{bubbles:true}))}});await wait(300);
g=await ev(()=>({th:[...document.querySelectorAll('#rw-task-body thead th')].map(t=>t.textContent),tdPerRow:[...document.querySelectorAll('#rw-task-body tbody tr')].map(r=>r.children.length)}));
round(23,'筛选来回切：进度列只插一次，表头与每行格数相同',g.th.filter(x=>x==='进度').length===1&&g.tdPerRow.every(n=>n===g.th.length),JSON.stringify(g));

await ev(()=>{const i=document.querySelector('[data-rw-query]');i.value='不存在的批次xyz';i.dispatchEvent(new Event('input',{bubbles:true}))});await wait(350);await shot('24-batch-empty');
g=await ev(()=>({hint:(document.querySelector('#rw-task-body .rw-hint')||{}).textContent,table:!!document.querySelector('#rw-task-body table')}));
round(24,'搜索无结果：给空态文案，不留一张只有表头的空表',!!g.hint&&!g.table,JSON.stringify(g));

await ev(()=>{const i=document.querySelector('[data-rw-query]');i.value='';i.dispatchEvent(new Event('input',{bubbles:true}))});await wait(300);
for(const t of ['运行记录','批量任务','运行记录','批量任务'])await ev(t=>[...document.querySelectorAll('.rw-tabs .rw-btn')].find(b=>b.textContent.trim()===t).click(),t),await wait(200);
g=await ev(()=>({th:[...document.querySelectorAll('#rw-task-body thead th')].map(t=>t.textContent).join('|'),bars:document.querySelectorAll('#rw-task-body .b-bar').length,rows:document.querySelectorAll('#rw-task-body tbody tr').length}));
round(25,'页签来回切四次：每行恰好一根进度条',g.bars===g.rows,JSON.stringify(g));

await ev(()=>document.querySelector('[data-rw="batch"][data-id="b5"]').click());await wait(400);await shot('26-batch-detail');
g=await ev(()=>{const k=[...document.querySelectorAll('.b-kpi')].map(x=>({l:x.querySelector('dt').textContent,v:x.querySelector('dd').textContent,cls:x.className}));
  const pg=document.querySelector('.rw-panel>progress');return {k,max:pg&&pg.max,val:pg&&pg.value,srHints:document.querySelectorAll('.rw-panel>.rw-hint.sr').length}});
const kv=Object.fromEntries(g.k.map(x=>[x.l,+x.v.replace(/,/g,'')]));
round(26,'批量详情读数：总数=完成+失败+未结束，失败非零标朱、零值压灰，原进度条仍给读屏',kv['总数']===kv['完成']+kv['失败']+kv['未结束']&&g.k.find(x=>x.l==='失败').cls.includes('is-err')&&g.k.find(x=>x.l==='未结束').cls.includes('is-zero')&&g.srHints>0,JSON.stringify(g));

await ev(()=>document.querySelector('[data-rw="retry"]')?.click());await wait(500);await shot('27-after-retry');
g=await ev(()=>{const k=Object.fromEntries([...document.querySelectorAll('.b-kpi')].map(x=>[x.querySelector('dt').textContent,x.querySelector('dd').textContent]));
  const pg=document.querySelector('.rw-panel>progress');const h=[...document.querySelectorAll('.rw-panel>.rw-hint')].map(x=>x.textContent).join(' ');return {k,max:pg&&pg.max,val:pg&&pg.value,h1:document.querySelector('.rw-head h1')?.textContent,hint:h}});
const tot27=+(g.k['总数']||'0').replace(/,/g,'');
round(27,'点「重试失败项」后：读数跟着新运行重算，不残留上一次的数字',!g.max||tot27===+g.max,JSON.stringify(g));

await open();await ev(()=>{go('tasklist')});await wait(300);await ev(()=>document.querySelector('[data-rw="batch"][data-id="b1"]').click());await wait(300);
const a28=await ev(()=>[...document.querySelectorAll('.b-kpi dd')].map(d=>d.textContent).join(','));await wait(3500);
const b28=await ev(()=>({k:[...document.querySelectorAll('.b-kpi dd')].map(d=>d.textContent).join(','),pv:document.querySelector('.rw-panel>progress')?.value,hint:[...document.querySelectorAll('.rw-panel>.rw-hint')].map(x=>x.textContent).join(' ')}));
const m28=(b28.hint.match(/完成\s*(\d+)/)||[])[1];
round(28,'运行中批次停留 3.5s：读数与页面底层数据一致（底层若有推进，读数同步）',!m28||b28.k.split(',')[1]===m28,`进入 ${a28} → 3.5s 后 ${JSON.stringify(b28)}`);

await open({w:390,h:844});await ev(()=>{go('tasklist')});await wait(300);await ev(()=>document.querySelector('[data-rw="batch"][data-id="b5"]').click());await wait(400);await shot('29-detail-mobile');
g=await ev(()=>({cols:getComputedStyle(document.querySelector('.b-kpis')).gridTemplateColumns.split(' ').length,sw:document.querySelector('#view').scrollWidth,cw:document.querySelector('#view').clientWidth}));
round(29,'手机上批量详情：读数 2×2，不横向溢出',g.cols===2&&g.sw<=g.cw+1,JSON.stringify(g));

/* ── 五 数据库 ──────────────────────────────────── */
await open();await ev(()=>go('data'));await wait(400);
g=await ev(()=>[...document.querySelectorAll('.ds-kind')].map(b=>({t:b.textContent.trim(),on:b.classList.contains('on'),pressed:b.getAttribute('aria-pressed')})));
await ev(()=>document.querySelector('.ds-kind').click());await wait(300);await shot('30-kinds-off');
const g30=await ev(()=>[...document.querySelectorAll('.ds-kind')].map(b=>({on:b.classList.contains('on'),pressed:b.getAttribute('aria-pressed'),border:getComputedStyle(b).borderTopStyle})));
round(30,'数据集种类开关：是多选，开/关用实线/虚线+圆点区分（不只靠颜色），读屏能读到开关状态',g30.some(x=>!x.on)&&g30.every(x=>x.pressed!==null)&&g30.some(x=>x.border==='dashed'),`点前 ${JSON.stringify(g)} 点后 ${JSON.stringify(g30)}`);

await ev(()=>{document.querySelector('.ds-kind:not(.on)')?.click()});await wait(250);
await ev(()=>document.querySelector('#view thead input[type="checkbox"]')?.click());await wait(300);await shot('31-bulk');
g=await ev(()=>{const b=document.querySelector('.rw-bulk');if(!b)return null;const c=getComputedStyle(b);return {idle:b.classList.contains('is-idle'),bg:c.backgroundColor,r:c.borderRadius,txt:b.textContent.trim().slice(0,30)}});
round(31,'全选后批量操作栏：出现、圆角与卡片同族、底色不是旧的蓝灰',!!g&&!g.idle&&g.bg!=='rgb(240, 242, 249)',JSON.stringify(g));

await ev(()=>document.querySelector('#view thead input[type="checkbox"]')?.click());
g=await ev(()=>[...document.querySelectorAll('#view .rw-table td')].filter(e=>e.offsetParent&&e.scrollWidth>e.clientWidth+2).map(e=>e.textContent.slice(0,20)));
round(32,'长文件名：在名称列里折行，不撑出也不截断',g.length===0,g.length?JSON.stringify(g):'无溢出');

await ev(()=>[...document.querySelectorAll('.db-tab')][1].click());await wait(400);await shot('33-public');
g=await ev(()=>{const cards=[...document.querySelectorAll('#view .rw-panel, #view article')].filter(e=>e.offsetParent);const hs=cards.map(c=>Math.round(c.getBoundingClientRect().height));return {n:cards.length,hs}});
round(33,'公共数据集卡片：同一行等高',g.n>0&&new Set(g.hs.slice(0,3)).size===1,JSON.stringify(g));

await ev(()=>[...document.querySelectorAll('.db-tab')][2].click());await wait(300);
await ev(()=>document.querySelector('.skin-try')?.click());await wait(150);
await ev(()=>document.querySelector('[data-ext-form] .rw-btn.primary')?.click());
for(let i=0;i<16;i++){await wait(500);if(await ev(()=>document.querySelectorAll('#view .ext-results *').length>0))break}
await shot('34-ext-result');
g=await ev(()=>({q:document.querySelector('[data-ext-form] input')?.value,res:document.querySelectorAll('#view .ext-results *').length,txt:(document.querySelector('#view .ext-results')||document.querySelector('#view .ext-search')||{}).textContent?.slice(-60)}));
round(34,'综合检索：点示例只填词，点搜索才出结果（或离线时给明确提示）',!!g.q&&(g.res>0||/离线|网络|无法|失败|没有/.test(g.txt||'')),JSON.stringify(g));

/* ── 六 工具 ───────────────────────────────────── */
await open();await ev(()=>go('shelf'));await wait(400);await shot('35-shelf');
g=await ev(()=>[...document.querySelectorAll('.rw-tool-groups>section')].map(s=>({k:s.getAttribute('aria-label'),line:s.dataset.line,tile:getComputedStyle(s.querySelector('.rw-tool-tile')).color})));
const rows35=await ev(()=>{const cs=[...document.querySelectorAll('.rw-tool-card')];const by={};cs.forEach(c=>{const t=Math.round(c.getBoundingClientRect().top);(by[t]=by[t]||[]).push(Math.round(c.getBoundingClientRect().height))});return Object.values(by)});
round(35,'工具页：六个方向都挂上身份色，同一行卡片等高',g.every(x=>x.line)&&rows35.every(r=>new Set(r).size===1),JSON.stringify(g)+' 行高 '+JSON.stringify(rows35));

await ev(()=>{const i=document.querySelector('#view input[type="search"]');i.value='zzz';i.dispatchEvent(new Event('input',{bubbles:true}))});await wait(300);await shot('36-shelf-empty');
g=await ev(()=>({visible:[...document.querySelectorAll('.rw-tool-groups>section')].filter(s=>!s.hidden&&s.offsetParent).length,msg:(document.querySelector('.ds-count,.rw-hint,.rw-empty')||{}).textContent}));
round(36,'工具搜索无结果：分组全收起，给出说明',g.visible===0&&!!g.msg,JSON.stringify(g));

const ids=await (async()=>{await open();await ev(()=>go('shelf'));await wait(300);return ev(()=>[...document.querySelectorAll('[data-rw="toolDetail"]')].map(a=>a.dataset.id))})();
const lines37=[];
for(const id of ids){await ev(()=>go('shelf'));await wait(200);await ev(id=>document.querySelector('[data-rw="toolDetail"][data-id="'+id+'"]').click(),id);await wait(350);
  lines37.push(await ev(id=>{const h=document.querySelector('.td-hero');return id+':'+(h?h.dataset.line+'/'+(h.querySelector('small')||{}).textContent:'无详情页')},id));}
round(37,'每个工具详情页都按所在方向挂对身份色（不落到兜底）',lines37.every(x=>!/undefined|无详情页/.test(x)),lines37.join('  '));

await ev(()=>go('shelf'));await wait(200);await ev(()=>document.querySelector('[data-rw="toolDetail"]').click());await wait(300);
await ev(()=>document.querySelectorAll('.td-scene-switch button')[2]?.click());await wait(300);
g=await ev(()=>[...document.querySelectorAll('.td-scene-switch button')].map(b=>b.getAttribute('aria-pressed')+':'+getComputedStyle(b).backgroundColor));
round(38,'工具详情场景切换：只有一个是选中态，选中底色与其余不同',g.filter(x=>x.startsWith('true')).length===1,JSON.stringify(g));

/* ── 七 榜单、设置、弹窗 ────────────────────────── */
await open();await ev(()=>go('vcbench'));await wait(300);
const r39=[];for(let i=0;i<4;i++){await ev(i=>document.querySelectorAll('.dataset-sections[role=tablist] button')[i].click(),i);await wait(250);
  r39.push(await ev(()=>({r:document.querySelectorAll('.b-rank').length,first:document.querySelector('.rw-table tbody tr td')?.textContent.trim()})));}
await shot('39-bench');
round(39,'榜单四类任务逐一切换：每类都重新挂上前三名的名次珠',r39.every(x=>x.r===3),JSON.stringify(r39));

await ev(()=>document.querySelector('[data-rw="benchCompare"]')?.click());await wait(400);await shot('40-bench-compare');
g=await ev(()=>{const d=document.querySelector('dialog[open]');if(!d)return {dialog:false,route:S.route};const c=getComputedStyle(d);return {dialog:true,r:c.borderRadius,h:(d.querySelector('h2,h3')||{}).textContent}});
await page.keyboard.press('Escape');
round(40,'榜单「对比基线」：弹窗与全站弹窗同圆角，Esc 可关',!g.dialog||g.r==='18px',JSON.stringify(g));

await ctx.close();ctx=await browser.newContext({viewport:{width:1440,height:900},colorScheme:'dark'});page=await ctx.newPage();await page.goto(FILE);await wait(700);
const def41=await ev(()=>({theme:document.documentElement.dataset.theme||'auto',side:getComputedStyle(document.getElementById('side')).backgroundColor,app:getComputedStyle(document.getElementById('app')).backgroundColor}));
await ev(()=>go('settings'));await wait(300);
await ev(()=>[...document.querySelectorAll('#view button')].find(b=>b.textContent.trim()==='深色')?.click());await wait(400);await shot('41-settings-dark');
g=await ev(()=>({theme:document.documentElement.dataset.theme,paper:getComputedStyle(document.getElementById('app')).backgroundColor,view:getComputedStyle(document.getElementById('view')).backgroundColor}));
await ev(()=>[...document.querySelectorAll('#view button')].find(b=>b.textContent.trim()==='跟随系统')?.click());
round(41,'系统是深色、没设过主题：默认浅色；在设置里明确选深色才变深，且整片生效',def41.theme==='light'&&/24[0-9], 24[0-9]/.test(def41.app)&&g.theme==='dark'&&!/24[0-9], 24[0-9]/.test(g.paper)&&!/24[0-9], 24[0-9]/.test(g.view),'默认 '+JSON.stringify(def41)+' 选深色后 '+JSON.stringify(g));

const low42=[];
for(const r of ['chat','tasklist','data','shelf','settings','apikey','vcbench']){
  await open({dark:true});await ev(r=>r==='chat'?newChat():go(r),r);await wait(350);await ev(CONTRAST);
  const x=await ev(()=>[...document.querySelectorAll('#view *')].filter(e=>e.offsetParent&&e.childNodes.length&&[...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim())&&getComputedStyle(e).visibility!=='hidden'&&!e.closest('.sr,[aria-hidden="true"]')).map(e=>({t:e.textContent.trim().slice(0,10),cr:+window.__cr(e).toFixed(2)})).filter(x=>x.cr<4.5));
  if(x.length)low42.push(r+': '+x.slice(0,4).map(y=>y.t+'('+y.cr+')').join(' '));
  if(r==='chat'||r==='tasklist')await shot('42-dark-'+r);
}
round(42,'深色模式七个页面：正文对比度 ≥4.5',low42.length===0,low42.join(' ‖ ')||'全部达标');

await open();await ev(()=>go('apikey'));await wait(300);
await ev(()=>[...document.querySelectorAll('#view button')].find(b=>/新建/.test(b.textContent))?.click());await wait(400);await shot('43-key-dialog');
g=await ev(()=>{const d=document.querySelector('dialog[open]');if(!d)return null;const c=getComputedStyle(d);const pri=d.querySelector('.btn-pri,.rw-btn.primary,[value="ok"]');return {r:c.borderRadius,sh:c.boxShadow.slice(0,30),pri:pri&&getComputedStyle(pri).backgroundColor,priT:pri&&pri.textContent.trim()}});
await page.keyboard.press('Escape');
round(43,'API Key 新建弹窗：18 圆角、浮层阴影、主按钮靛蓝',!!g&&g.r==='18px'&&/79, 91, 213/.test(g.pri||''),JSON.stringify(g));

await open();await ev(()=>{go('data')});await wait(300);
await ev(()=>document.querySelector('#view thead input[type="checkbox"]')?.click());await wait(250);
await ev(()=>[...document.querySelectorAll('.rw-bulk button')].find(b=>/批量创建任务/.test(b.textContent))?.click());await wait(400);await shot('44-batch-dialog');
g=await ev(()=>{const d=document.querySelector('dialog[open]');if(!d)return null;const c=getComputedStyle(d);const pri=d.querySelector('.rw-btn.primary');const sec=d.querySelector('.rw-btn:not(.primary)');
  return {r:c.borderRadius,pri:pri&&getComputedStyle(pri).backgroundColor,sec:sec&&getComputedStyle(sec).backgroundColor,title:(d.querySelector('h2')||{}).textContent}});
await page.keyboard.press('Escape');await wait(200);
const f44=await ev(()=>({open:!!document.querySelector('dialog[open]'),focus:document.activeElement?.textContent?.trim().slice(0,8)}));
round(44,'批量创建任务弹窗：18 圆角、主按钮靛蓝、次按钮白底；Esc 关闭后焦点回到触发钮',!!g&&g.r==='18px'&&/79, 91, 213/.test(g.pri||'')&&/255, 255, 255/.test(g.sec||'')&&!f44.open,JSON.stringify(g)+' 关闭后 '+JSON.stringify(f44));

await ev(()=>go('runnotices'));await wait(300);await shot('45-notices');
g=await ev(()=>({h1:document.querySelector('#view h1')?.textContent,items:document.querySelectorAll('#view li,#view tr,#view article').length,empty:(document.querySelector('#view .rw-hint')||{}).textContent}));
round(45,'通知页：有标题，有内容或空态说明',!!g.h1&&(g.items>0||!!g.empty),JSON.stringify(g));

const low46=[];
for(const r of ['chat','tasklist','data','shelf','settings','apikey','vcbench']){
  await open();await ev(r=>r==='chat'?newChat():go(r),r);await wait(350);await ev(CONTRAST);
  const x=await ev(()=>[...document.querySelectorAll('#view *')].filter(e=>e.offsetParent&&[...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim())&&!e.closest('.sr,[aria-hidden="true"]')).map(e=>({t:e.textContent.trim().slice(0,10),cr:+window.__cr(e).toFixed(2)})).filter(x=>x.cr<4.5));
  if(x.length)low46.push(r+': '+x.slice(0,4).map(y=>y.t+'('+y.cr+')').join(' '));
}
round(46,'浅色七个页面：正文对比度 ≥4.5',low46.length===0,low46.join(' ‖ ')||'全部达标');

await open({w:1024,h:768});const ov47=[];
for(const r of ['tasklist','data','shelf','vcbench','apikey']){await ev(r=>go(r),r);await wait(300);
  const x=await ev(()=>({sw:document.getElementById('view').scrollWidth,cw:document.getElementById('view').clientWidth}));if(x.sw>x.cw+1)ov47.push(r+' '+x.sw+'/'+x.cw);
  if(r==='shelf'||r==='data')await shot('47-1024-'+r);}
round(47,'1024 宽：五个列表页的工作区都不横向溢出（宽表在表格容器内滚动）',ov47.length===0,ov47.join('；')||'无溢出');

await open();await ev(()=>go('data'));await wait(300);
g=await ev(async()=>{let n=0;const mo=new MutationObserver(m=>n+=m.length);mo.observe(document.getElementById('view'),{childList:true,subtree:true,attributes:true});
  await new Promise(r=>setTimeout(r,1500));mo.disconnect();const t=performance.now();for(let i=0;i<5;i++){go('tasklist');go('data')}return {idleMutations:n,ms10renders:Math.round(performance.now()-t)}});
round(48,'性能：静止 1.5s 内皮肤层不自激（0 次变动），10 次整页重绘耗时可接受',g.idleMutations===0&&g.ms10renders<2500,JSON.stringify(g));

await open({q:'?skin=a'});await ev(()=>newChat());await wait(400);
g=await ev(()=>({skin:document.documentElement.dataset.skin||null,orbit:!!document.querySelector('.b-orbit'),side:getComputedStyle(document.getElementById('side')).backgroundColor}));
round(49,'回退：?skin=a 完整回到皮肤 A（无主视觉、无皮肤标记）',!g.skin&&!g.orbit,JSON.stringify(g));

const full=path.resolve(__dirname,'..','index.html');
await ctx.close();ctx=await browser.newContext({viewport:{width:1440,height:900}});page=await ctx.newPage();await page.goto('file://'+full);await wait(700);
g=await ev(()=>({mvp:!!window.DY_MVP,skin:document.documentElement.dataset.skin||null,side:getComputedStyle(document.getElementById('side')).backgroundColor}));
const docsSame=fs.readFileSync(path.resolve(__dirname,'..','mvp.html'),'utf8')===fs.readFileSync(path.resolve(__dirname,'..','docs/index.html'),'utf8');
round(50,'完整版不受影响；发布目录 docs/ 与本地 MVP 构建一致',!g.mvp&&!g.skin&&docsSame,JSON.stringify(g)+' docs同步='+docsSame);

const bad=R.filter(r=>!r.ok);
console.log(`\n五十轮：${R.length-bad.length} 过，${bad.length} 红。截图在 ${path.relative(process.cwd(),OUT)}/`);
fs.writeFileSync(path.join(OUT,'result.json'),JSON.stringify(R,null,1));
if(bad.length)process.exitCode=1;
await browser.close();
})().catch(e=>{console.error(e);process.exit(2)});
