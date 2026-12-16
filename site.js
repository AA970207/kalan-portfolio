'use strict';
const $=s=>document.querySelector(s), $$=s=>Array.from(document.querySelectorAll(s)),ico=n=>icons[n]||'',html=(e,s)=>$(e).innerHTML=s;
const pad=n=>String(n).padStart(2,'0'),time=n=>pad(Math.floor(n/60))+':'+pad(n%60),mod=(n,m)=>((n%m)+m)%m,clamp=(x,min,max)=>Math.min(max,Math.max(min,x));
const motion=matchMedia('(prefers-reduced-motion: reduce)'),live=()=>!motion.matches&&window.gsap;
const press=(el,b)=>el.setAttribute('aria-pressed',b),active=(s,n)=>$$(s).forEach((b,i)=>press(b,n===i));
const from=(s,params={})=>{if(live())gsap.fromTo(s,{opacity:0,y:16,...params},{y:0,opacity:1,duration:.5,ease:'power3.out',overwrite:true,clearProps:'transform,opacity'})};
$$('[data-i]').forEach(e=>e.innerHTML=ico(e.dataset.i));
const scenes=['home','films','book','lab','people','about'],track=$('#track'),movie=$('#movie'),film=$('#film'),zoom=$('#zoom'),monitor=$('#monitor'),gesture=$('#gesture');
let room='home',soundOn=false,changing=false;
const busy=()=>document.hidden||!!$('dialog[open]');
function sound(){
 if(!busy()&&soundOn&&!(!monitor.paused&&room==='lab')){
  track.volume=.24;track.play().catch(e=>{if(e.name!=='AbortError'){soundOn=false;press($('#sound'),false)}});
 }else track.pause();
 press($('#sound'),soundOn);
}
$('#sound').onclick=()=>{soundOn=!soundOn;sound()};
function menu(b){
 document.body.classList.toggle('open',b);
 $('#menu').setAttribute('aria-expanded',b);html('#menu',ico(b?'x':'menu'));
}
$('#menu').onclick=()=>menu(!document.body.classList.contains('open'));
const sequence=[31,38,40,6,29,39,19,13,34,11,36,18];
const deck=$('#ribbon'),strip=$('#filmstrip'),ctx=strip.getContext('2d',{alpha:true}),mast=$('h1');
const art=new Map();
let W,H,fw,fh,dpr,portrait,pos=0,target=0,shown=-1,hand=null,vel=0,frame=0,dirty=true,prevT=0;
const intro={f:live()?0:1};
html('.sun',Array.from({length:6},(_,i)=>`<i style="--r:${i}"></i>`).join(''));
function geometry(){
 const box=deck.getBoundingClientRect();if(!box.width)return;
 W=box.width;H=box.height;dpr=Math.min(devicePixelRatio||1,1.65);
 strip.width=W*dpr;strip.height=H*dpr;ctx.setTransform(dpr,0,0,dpr,0,0);
 portrait=innerHeight>innerWidth;
 fw=portrait?W*.78:W*.338;
 fh=portrait?Math.min(fw*.846,H*.515):H*.534;
 mast.style.fontSize='100px';mast.style.transform='none';
 const desired=W*(portrait?.91:.617),fontSize=desired/(mast.offsetWidth/100);
 mast.style.fontSize=fontSize+'px';
 mast.style.transform='scaleY('+((portrait?.214:.357)*$('#home').offsetHeight/(fontSize*.87))+')';
 if(portrait)mast.parentElement.style.paddingBottom=(fontSize*.55-$('#home').offsetHeight*.113+innerHeight*.031)+'px';
 else mast.parentElement.style.paddingBottom='';
 art.clear();refresh();
}
function plate(i){
 const id=sequence[mod(i,sequence.length)];
 if(art.has(id))return art.get(id);
 const im=new Image();
 const canvas=document.createElement('canvas');
 const w=canvas.width=Math.round(Math.min(fw*dpr*1.55,1100)),h=canvas.height=Math.round(w*fh/fw);
 art.set(id,canvas);
 const c=canvas.getContext('2d');c.fillStyle='#141414';c.fillRect(0,0,w,h);
 im.onload=()=>{
  const border=Math.max(7,h*.047),bh=h-border*2;
  const factor=Math.max(w/im.width,bh/im.height);
  const aw=im.width*factor,ah=im.height*factor;
  c.save();c.beginPath();c.rect(0,border,w,bh);c.clip();
  c.drawImage(im,(w-aw)*([18,31].includes(id)?.65:.5),border+(bh-ah)*.41,aw,ah);c.restore();
  const label=pad(mod(i,sequence.length)+1);
  c.fillStyle='#e2dfce';c.font='bold '+Math.max(7,border*.59)+'px monospace';c.textBaseline='middle';
  c.fillText('KALAN  /  '+label+'A',w*.02,border*.55);
  c.fillText('▸  '+label,w*.9,h-border*.46);
  for(let k=0;k<31;k++){
   const x=(k+.5)*w/31;
   if(x>w*.23)c.fillRect(x,border*.28,w*.014,border*.42);
   if(x<w*.86)c.fillRect(x,h-border*.7,w*.014,border*.42);
  }
  refresh();
 };
 im.src='media/'+([34,31,18].includes(id)?'hero'+id:pad(id))+'.webp';
 return canvas;
}
function px(d){return .5*W+fw*(portrait?d:d/(1+.045*d*d))}
function render(now){
 frame=0;if(room!=='home'||busy())return;
 const dt=clamp((now-prevT)/16.666,.3,3);prevT=now;
 if(!hand)pos+=(target-pos)*(motion.matches?1:1-Math.pow(.82,dt));
 if(Math.abs(target-pos)<.00065&&!hand)pos=target;
 const chosen=Math.round(pos),num=mod(chosen,sequence.length);
 if(shown!==num){
  shown=num;
  const f=films[sequence[num]];
  html('#caption',f.p+'<sub>'+pad(num+1)+'</sub>');
  $('#caption').setAttribute('aria-label','播放'+f.p+' '+f.t);
  $('#focusFilm').setAttribute('aria-label','播放'+f.p+' '+f.t);
  if(live())gsap.fromTo('#caption',{opacity:.35,y:4},{y:0,opacity:1,duration:.27,overwrite:true});
 }
 const rail=H*(portrait?.534:.626)+(1-intro.f)*H*.27;
 const N=portrait?1:2;
 ctx.clearRect(0,0,W,H);
 const bend=(portrait?.105:.218)*H*(.72+intro.f*.28)-Math.min(26,Math.abs(target-pos)*14);
 for(let k=chosen-N;k<=chosen+N;k++){
  const d=k-pos+1-intro.f;
  if(px(d+.5)<0||px(d-.5)>W)continue;
  const texture=plate(k),gap=(portrait?2.6:Math.max(2,W*.00195))/fw;
  const width=texture.width,step=Math.max(2,Math.ceil(width/fw*2));
  for(let s=0;s<width;s+=step){
   const q=d-.5+gap+s/width*(1-2*gap);
   const x=px(q),next=px(q+Math.min(step,width-s)/width*(1-2*gap));
   if(x>W||next<0)continue;
   const b=Math.pow(x/W*2-1,2),hh=fh*(1-(portrait?.08:.14)*b);
   const y=rail-bend*b-hh/2;
   ctx.drawImage(texture,s,0,Math.min(step,width-s),texture.height,x,y,next-x+.72/dpr,hh);
  }
 }
 $('.ticks').style.setProperty('--shift',(-mod(pos,1)*35)+'px');
 dirty=false;
 if(!hand&&pos!==target)refresh();
}
function refresh(){dirty=true;if(!frame&&room==='home'&&!busy())frame=requestAnimationFrame(render)}
function swap(n){target=Math.round(target)+n;refresh()}
function ribbonIntro(){
 geometry();
 if(!live())return;
 intro.f=0;
 gsap.to(intro,{f:1,overwrite:true,duration:1.15,ease:'power4.out',onUpdate:refresh});
 gsap.fromTo('h1 span',{yPercent:35,opacity:0},{opacity:1,yPercent:0,ease:'expo.out',duration:.98,stagger:.053,overwrite:true});
 from('.homebottom');
}
function locate(x){let d=(x-W/2)/fw;return Math.round(pos+(portrait?d:d*(1+.06*d*d)))}
deck.onpointerdown=e=>{
 if(e.button!==0)return;
 hand={id:e.pointerId,x:e.clientX,y:e.clientY,last:e.clientX,t:e.timeStamp,p:pos};
 target=pos;vel=0;deck.setPointerCapture(e.pointerId);
};
deck.onpointermove=e=>{
 const cue=$('#dragCue');
 const x=e.clientX/W*2-1,hoverY=e.clientY-deck.getBoundingClientRect().top;
 cue.style.opacity=hand||Math.abs(hoverY-H*((portrait?.534:.626)-(portrait?.105:.218)*x*x))<=fh*.53?'1':'0';
 cue.style.transform=`translate3d(${e.clientX}px,${e.clientY}px,0)`;
 cue.textContent=hand?'DRAG':locate(e.clientX)===Math.round(pos)?'PLAY':'DRAG';
 if(!hand||hand.id!==e.pointerId)return;
 const dt=Math.max(10,e.timeStamp-hand.t);
 vel=vel*.5+(hand.last-e.clientX)/dt*.5;hand.last=e.clientX;hand.t=e.timeStamp;
 pos=target=hand.p+(hand.x-e.clientX)/fw;
 refresh();
};
function release(e){
 if(!hand||hand.id!==e.pointerId)return;
 const dx=e.clientX-hand.x,dy=e.clientY-hand.y;
 hand=null;
 if(e.type==='pointerup'&&Math.abs(dx)<8&&Math.abs(dy)<8){
  const yy=e.clientY-deck.getBoundingClientRect().top,x=e.clientX/W*2-1;
  const centerY=H*((portrait?.534:.626)-(portrait?.105:.218)*x*x);
  if(Math.abs(centerY-yy)>fh*.53){target=Math.round(pos);refresh();return}
  const k=locate(e.clientX);target=k;
  if(k===Math.round(pos))play(sequence[mod(k,sequence.length)],sequence);
 }else if(e.type==='pointerup'&&dy<-65&&Math.abs(dx)<Math.abs(dy))go('films');
 else target=Math.round(pos+clamp((e.timeStamp-old.t<110?vel:0)*165/fw,-2.7,2.7));
 refresh();
}
deck.onpointerup=deck.onpointercancel=release;
$('#focusFilm').onclick=e=>{if(e.detail===0)play(sequence[shown],sequence)};
$('#caption').onclick=()=>play(sequence[shown],sequence);
let lastWheel=-1000;
$('#home').addEventListener('wheel',e=>{
 if(busy()||changing||e.timeStamp-lastWheel<410||Math.max(Math.abs(e.deltaX),Math.abs(e.deltaY))<7)return;
 lastWheel=e.timeStamp;
 if(Math.abs(e.deltaX)>Math.abs(e.deltaY))swap(Math.sign(e.deltaX));else if(e.deltaY>0)go('films');else swap(-1);
},{passive:true});


// The archive wraps horizontally. Every work has a keyboard-accessible grid equivalent.
const cats=['全部','腾讯游戏','AI 漫剧','热点创意','小游戏','网服广告','非 AI 制作','案例样片'];
const all=[...new Set([...sequence,7,22,16,25,1,15,33,2,35,42,37,5,...Array.from({length:44},(_,i)=>i)])];
const wall=$('#wall');
let category=0,mode='pan',ids=all,pan=0,speed=0,drag=null,panID=0,segments=[],skipClick=false,preview=null;
const workImg=(id,src=pad(id))=>`<span class="still${films[id].vertical?' vert':''}" style="--img:url(media/${src}.webp)"><img src="media/${src}.webp" alt=""><i>${ico('player-play-filled')}</i></span>`;
html('#cats',cats.slice(0,7).map((label,i)=>`<button data-cat="${i}">${label}</button>`).join(''));
function stopPreview(){
 if(!preview)return;
 preview.pause();preview.removeAttribute('src');preview.load();preview.remove();preview=null;
}
function startPreview(btn){
 if(!live()||busy()||drag||!matchMedia('(hover:hover)').matches||mode==='list')return;
 stopPreview();
 const v=preview=document.createElement('video');
 v.muted=true;v.loop=true;v.playsInline=true;
 v.src='media/'+pad(btn.dataset.play)+'.mp4';
 btn.querySelector('.still').append(v);v.onplaying=()=>v.classList.add('ready');
 v.play().catch(()=>{});
}
function card(id,duplicate=false){
 const f=films[id];
 return `<button class="tile" data-play="${id}" ${duplicate?'tabindex="-1" aria-hidden="true"':''}>${workImg(id)}<span class="tag"><b>${f.p}</b><span>${f.t}</span><time>${time(Math.round(f.seconds))}</time></span></button>`;
}
function archive(anim=true){
 stopPreview();cancelAnimationFrame(panID);
 ids=all.filter(i=>!category||films[i].cat===category);
 active('#cats button',category);active('.modes button',['pan','grid','list'].indexOf(mode));
 $('#wallCount').textContent=pad(ids.length);
 wall.className=mode;wall.scrollTop=0;pan=0;speed=0;
 $('#hintPan').textContent=mode==='pan'?'←　拖动胶片浏览，点击播放　→':'点击作品播放　/　'+ids.length+' 部';
 if(mode==='pan'){
  const rows=innerWidth<800?3:wall.clientHeight>535?3:2;
  const gap=innerWidth<800?10:18,th=(wall.clientHeight-gap*(rows-1))/rows;
  const tw=Math.round(clamp(th*1.73,Math.min(238,innerWidth*.65),Math.max(280,innerWidth*.72)));
  segments=[];wall.innerHTML='';
  for(let j=0;j<rows;j++){
   const row=document.createElement('div');row.className='roll';
   const sub=ids.filter((_,i)=>i%rows===j);
   const count=Math.ceil(innerWidth/(tw+gap))+2;
   const repeat=Math.ceil(count/sub.length)+1;
   row.innerHTML=Array.from({length:repeat},(_,i)=>sub.map(id=>card(id,i>0)).join('')).join('');
   row.style.cssText=`height:${th}px;--tw:${tw}px;gap:${gap}px`;
   wall.append(row);
   segments.push({row,width:sub.length*(tw+gap),offset:[-.32,-.78,-.1][j]*(tw+gap),factor:[1,.8,1.17][j]});
  }
  wall.style.gap=gap+'px';panPaint();
  if(anim&&live())gsap.from('.roll .still',{scale:.77,opacity:0,duration:.66,stagger:{amount:.26},ease:'power3.out',clearProps:'transform,opacity'});
 }else{
  wall.style.removeProperty('gap');wall.innerHTML=ids.map(i=>card(i)).join('');
  if(anim)from($$('.tile').slice(0,14));
 }
 $$('.tile').forEach(btn=>{
  btn.onpointerenter=()=>{clearTimeout(btn.timer);btn.timer=setTimeout(()=>{if(btn.matches(':hover')&&Math.abs(speed)<.4)startPreview(btn)},230)};
  btn.onpointerleave=()=>{clearTimeout(btn.timer);if(btn.contains(preview))stopPreview()};
 });
}
function panPaint(){
 for(const s of segments)s.row.style.transform=`translate3d(${-mod(-(pan*s.factor+s.offset),s.width)}px,0,0)`;
}
function inertia(){
 cancelAnimationFrame(panID);
 if(mode!=='pan'||room!=='films'||drag||busy())return;
 pan+=speed;speed*=.91;panPaint();
 if(Math.abs(speed)>.12)panID=requestAnimationFrame(inertia);else speed=0;
}
wall.addEventListener('wheel',e=>{
 if(mode!=='pan')return;
 e.preventDefault();stopPreview();speed=clamp(speed-(e.deltaX||e.deltaY)*.155,-95,95);inertia();
},{passive:false});
wall.onpointerdown=e=>{
 skipClick=false;
 if(mode!=='pan'||e.button!==0)return;
 drag={x:e.clientX,y:e.clientY,x0:e.clientX,y0:e.clientY,t:e.timeStamp};speed=0;
};
wall.onpointermove=e=>{
 if(!drag||mode!=='pan')return;
 if(!skipClick&&Math.hypot(drag.x0-e.clientX,drag.y0-e.clientY)>6){skipClick=true;wall.setPointerCapture(e.pointerId);stopPreview()}
 if(!skipClick)return;
 const dx=e.clientX-drag.x+(e.clientY-drag.y)*.58;
 speed=clamp(dx*14/Math.max(10,e.timeStamp-drag.t),-75,75);
 pan+=dx;panPaint();drag.x=e.clientX;drag.y=e.clientY;drag.t=e.timeStamp;
};
window.addEventListener('pointerup',e=>{if(!drag)return;if(e.timeStamp-drag.t>100)speed=0;drag=null;inertia()});
wall.onpointercancel=()=>drag=null;
wall.addEventListener('click',e=>{if(skipClick&&e.detail){skipClick=false;e.stopPropagation()}},true);
wall.onkeydown=e=>{if(e.key==='Tab'&&mode==='pan'){mode='grid';archive(false)}};
function show(el){
 stopTrio();
 stopPreview();monitor.pause();gesture.pause();
 if(!el.open){el.showModal();from(el)}
 sound();
}
const links={
 4:['book',2,'一拖多 · 对照分镜'],7:['book',2,'一拖多 · 对照分镜'],29:['book',2,'一拖多 · 对照分镜'],
 2:['book',0,'认知 · 片头留存',0],20:['book',0,'兴趣 · 玩法的第一步',1],5:['book',0,'回流 · 老玩家的记忆',3],
 44:['people',0,'人物三视图'],45:['lab',0,'剪辑台 · 生产流程']
};
let queue=[],current=0;
function play(id,order,at=0){
 if(order)queue=order;current=id;
 const reel=id==='reel',f=reel?{p:'作品混剪',t:'KALAN SHOWREEL',seconds:32,d:'从一场雨开场，把角色亮相、技能爆发和视觉包装剪进同一段节拍。'}:films[id];
 show(movie);
 movie.scrollTop=0;
 html('#filmcopy',`<small>${reel?'DIRECTOR’S CUT':cats[f.cat]}　 /　 ${time(Math.round(f.seconds))}</small><h2>${f.p}</h2><b>${f.t}</b><p>${f.d}</p>${links[id]?'<button class="related" data-link="'+id+'">'+links[id][2]+ico('arrow-up-right')+'</button>':''}<div class="filmNav" ${queue.length<2?'hidden':''}><button data-skip="-1" aria-label="上一部">${ico('arrow-left')}</button><span>${pad(queue.indexOf(id)+1)} / ${pad(queue.length)}</span><button data-skip="1" aria-label="下一部">${ico('arrow-right')}</button></div>`);
 film.poster='media/'+(reel?'hero31':pad(id))+'.webp';
 film.src='media/'+(reel?'reel':pad(id))+'.mp4';
 film.setAttribute('aria-label',f.p+' · '+f.t);
 if(at)film.currentTime=at;film.play().catch(()=>{});
}
function skip(dir){if(queue.length>1)play(queue[mod(queue.indexOf(current)+dir,queue.length)])}
$$('dialog').forEach(el=>{
 el.addEventListener('click',e=>{
  if(e.target.closest('[data-close]'))el.close();
  if(e.target===el){const r=el.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)el.close()}
 });
 el.onclose=()=>{if(el===movie){film.pause();film.removeAttribute('src');film.load()}sound();refresh();castMotion()};
});


// The field guide, organised around decisions a director actually makes.
const sections=['营销漏斗','素材方向','一拖多','审片笔记'];
const funnel=[
 ['认知','首次触达','前三秒留存',2,'真人反向推荐，转 AI 漫画','女生低头玩手机，字幕提醒下班后别打开游戏。约第 5 秒画面切到走廊追逐，字幕改为末日倒计时。','保留同一段漫画，只替换片头。分别统计第 3 秒与转场后第 1 秒的留存，确认观众是被开场吸引，还是愿意继续看游戏内容。','3 秒留存率、转场前后留存差'],
 ['兴趣','了解玩法','玩法信息的理解成本',20,'角色口播与第一视角实录','角色报出上局收益，接着提出这一局要扭转局面。约第 14 秒画面进入搜箱实录，随后切到遭遇战。','用相同口播做两版。A 版保留完整铺垫，B 版在报收益时插入搜箱画面。比较首个操作镜头的到达率和点击率。','首个操作镜头到达率、点击率'],
 ['决策转化','下载与激活','点击后的激活意愿',45,'地区排名与守关实录','清场画面之后接地区排名，随后出现角色和按天数推进的守关画面。前段提供排名参照，后段展示实际守关操作。','固定人群和落地页，比较排名前置与守关挑战前置。若前者点击高、激活低，优先核对榜单诉求与实际玩法是否一致。','点击至激活转化率、单次激活成本'],
 ['留存回流','老玩家召回','老玩家的回流理由',5,'网吧情境与端游复刻','网吧里的插座引发一段误会，镜头转到手机上的端游复刻画面。能从片中确认的是怀旧表达，回流效果还需要单独验证。','限定同一批沉默用户。对照组保留原片，测试组补充经产品确认的回归活动。比较回流率，再看回流玩家次日是否仍登录。','回流率、回流次日留存率']
];
// Each brief belongs to one specific source direction. No automatic film matching.
const guides=[
 ['策略经营','开局决策与资源分配',[
  ['SLG', '出生地选择与发展路径', '开局选址关联两套玩法。城建线看采集、基建和发展空间，战争线看天气、地形与扩张路线。', '用同一张地图圈出两个起点。分屏记录相同游戏时长内的资源产出、可建造区域和第一轮扩张，再回放差异出现的那次选择。', '首镜只换提问角度，分别强调资源和地形。后续录屏一致。', '拆看两版点击率和激活成本。点击高但激活成本也高时，先核查镜头展示的自由度是否在新手阶段可用。'],
  ['无悔华夏', '朝代选择与随机事件', '投放账号分为官方与游戏体验官两类。多朝代经营、战争策略和随机事件为共同选题，解说视角各有侧重。', '截取一条真实随机事件，保留决策前的资源状态、选项说明和结果。用一次取舍说明经营压力，避免把多个朝代混成同一条时间线。', '同一账号内对照规则讲解和玩家自述，账号、人群、录屏不变。', '先看事件出现时的留存，再比较点击至激活转化率。不同账号的自然流量分开统计。']
 ]],
 ['竞技对局','模式识别与局势变化',[
  ['三角洲行动', '按模式拆分投放诉求', '两种模式分开规划。物资带出强调搜集和结算，全面战场强调大地图与多人协作。', '物资线保留进入地图前的背包、局内发现和结算页。团队线围绕同一局的目标变化剪辑，并保留模式名称。', '同一模式内测试结果前置和过程叙述。不同模式分别建组。', '先看首屏停留与模式露出后的留存。结合激活成本判断受众是否匹配。'],
  ['英雄联盟手游', '逆风局的转折点', '英雄出装、下路组合、刷野路线属于攻略选题。逆风翻盘属于对局实录，需要交代关键操作前后的局势。', '截取一次完整逆转，保留前后的比分或资源差。首遍按正常速度播，再用一次短回放标记关键决策。', '固定同一局实录，对比结果倒叙和顺叙。', '比较回放段留存和攻略收藏率。若回放造成集中退出，检查重复时长或标注是否遮挡关键信息。'],
  ['宝可梦大集结', '经典角色与队伍分工', '公测前计划储备 100 套视频，每周 20 至 25 套。选题涵盖经典形象、五类对战定位、休闲模式和 5v5 竞技。', '从标志性动作切到同角色的游戏模型，接一段队友配合与得分。休闲模式和排位玩法分开剪。', '固定角色、配合和结果，只替换片头为角色亮相或得分瞬间。', '分别观察角色粉丝和竞技兴趣人群的点击至激活转化率，避免用合计数据掩盖差异。']
 ]],
 ['角色与剧情','互动、外观与剧情分支',[
  ['乙女', '视频来电与聊天回复', '互动方向包括角色视频通话邀请和聊天回复。配音方向选用角色经典台词。两者可以分别测试玩家对互动和声线的兴趣。', '来电稿保留接听提示和角色第一句原声。聊天稿保留前一句消息、可选回复和对应反应。没有分支录屏时，只用完整对白。', '来电稿固定角色、对白与画幅，A 版从邀请界面开始，B 版直接播放第一句原声。', '对照前 3 秒留存率和首句听完率。若邀请界面流失集中，缩短接听等待，再比较两版激活成本。'],
  ['古风', '外观展示与获取路径', '外观展示细分为服装、捏脸、坐骑与宠物。时装可以做穿搭对比，捏脸则需要看清局部调整的过程。', '用完整造型开场，回到局部调整或换装操作，再拉回全身展示。若涉及活动获取，保留真实入口与获取条件。', '对比成品先出和制作过程先出，固定造型与结尾。', '分别看首次全身展示的到达率和点击率。外观展示能吸引点击时，再检查获取门槛是否影响激活。'],
  ['延禧攻略之凤凰于飞', '宫宴选衣与剧情抉择', '20 套素材规划中，服装展示占 3 套，互动剧情占 2 套。前者有中秋宫宴选衣，后者有妃子落水后救与不救的抉择。', '宫宴稿固定人物和构图，分别试穿两套礼服。剧情稿先交代两人关系，再剪落水瞬间和主角的反应。没有实机分支时，用旁白提问。', '同样两套礼服，A 版按音乐节拍轮播，B 版在开场加入宫宴选衣的情境。两版时长、音乐和结尾相同。', '看第二套服装出现时的留存，再比较点击率和激活成本。剧情稿单独建组，避免把题材差异算成选衣效果。']
 ]],
 ['卡牌与二次元','阵容、角色与声音',[
  ['卡牌', '阵容调整与通关验证', '轻养成强调挂机领资源、一键置换和培养成本。策略攻略侧重技能组合及过关过程，两类选题分开验证。', '攻略稿先播卡关画面，定格阵容，只替换一个位置，再重打同一关。保留等级与战力，避免把数值增长说成阵容收益。', '同样的关卡过程，只替换开场为失败片段或通关结果。', '对照点击率和激活成本。关卡有随机性时补录多次，单次结果只作演示。'],
  ['二次元', '角色亮相与技能演出', '展示类拆成立绘、Live2D、服装与配音。剧情向剪辑可选用原生对白，混剪则可以比较单角色与多角色的声线。', '从一段角色原声开始，台词停顿时切立绘表情，再接相同角色的局内演出。保留角色名字，减少首帧叠字。', '同一段演出分别配角色原声和节奏音乐，避免同时改动剪辑节奏。', '按有声和静音场景分别判断，重点看角色露出段留存与点击率。'],
  ['胜利女神：妮姬', '单角色介绍与编队价值', '角色线包含立绘、原声和互动。战斗线关注大招演出、阵容搭配和配队原则。编队攻略需要展示实际效果。', '编队稿保留角色技能说明、队伍位置和同一关的演示。用字幕标出技能生效的瞬间，让玩家看到作用对象。', '同一角色和编队，比较角色互动开头和技能效果开头。', '对照编队演示段的留存和激活成本。若开头点击高、编队段退出多，拆开两种诉求继续测。'],
  ['重返未来', '英文原声与人物故事', '展示稿有英文配音选段，角色介绍涵盖人物故事与技能。原规划还要求在口播实录中突出重点字幕。', '选一段上下文完整的英文对白，用角色近景配中文字幕。台词涉及的事件在下一镜出现，最后标明人物身份。', '固定对白和画面，只测试全句字幕与关键词强调。', '看台词结束时的留存和完播率。单独检查静音下字幕能否说明人物关系。']
 ]],
 ['动作与 IP','还原度与职业玩法',[
  ['格斗', '招式还原与动作连贯性', 'IP 向比较原作与游戏的角色、剧情和配音。玩法向展示局内动作与关卡推进，剪辑需要保留连贯的操作反馈。', '把经典动作与实机动作对齐到同一个姿势，再按正常速度完整播放一段局内动作。保留操作与结果之间的时间关系。', '对比原作对照和实机直入，保持后段一致。', '比较切入实机前后的留存。原作段表现好、转场流失高时，先检查人物与动作是否连贯。'],
  ['航海王：壮志雄心', '单角色主推与群像展示', '角色素材分单角色主推与群像展示。前者可以对照经典剧情和游戏模型，后者可以结合伙伴收集及组队搭配。', '单人稿选一个经典动作，接同一角色的模型与局内演出。群像稿统一景别、时长和版式，逐个展示伙伴。', '单人稿只变第一镜，分别测试原作记忆和游戏模型。', '比较模型露出后的留存与激活成本。角色热度差异大时，在同一角色内部做比较。'],
  ['彩虹岛', '按职业拆解口播选题', '口播占 60%，混剪、实拍各占 20%。职业打法、装备取舍、技能加点与副本教学均为口播备选题。', '按 10 条排期，做 6 条口播、2 条职业混剪、2 条实拍。6 条口播分给职业选择、副本打法、技能加点，每类各测两个片头。', '同一职业、同一副本，先换攻略问题，后段操作保持一致。', '按方向统计有效样本比例与激活成本。初始排期比例只用于分工，下一批按投放反馈调整。']
 ]],
 ['轻度与模拟','经营反馈与关卡挑战',[
  ['落樱美食', '制作过程与经营结果', '解说占 60%，展示、实拍各占 20%。玩法攻略涵盖美食合成和房间装修，两个主题可分别组织录屏。', '美食线保留原料、合成、成品。装修线用固定机位记录空房、布置和完工。每条口播只跟随一种操作。', '同一份录屏，比较成品预览和从零制作两种顺序。', '对比成品露出前后的留存与点击率。若制作过程退出集中，先压缩重复操作。'],
  ['轻度游戏', '关卡难点与选择反馈', '原案将新手与高手、不同段位的玩家列入对比方向。关卡挑战还可以从真人反应或一句话悬念开始。', '同屏给出两个选项，停一拍，再展示操作和反馈。第二次尝试只改关键一步，复用其余镜头。', '只调整公布答案前的停留时间，结果与文案固定。', '看答案揭晓前的留存和揭晓后的点击。留存增加但点击下降时，检查是否提前讲完了所有挑战。']
 ]],
 ['网服产品','内容消费与服务转化',[
  ['哔哩哔哩', '按观看动机分配内容', '番剧与国创重点做角色、剧情和推荐。知识类侧重课程与科普，美食类侧重制作教程。各方向对应不同的观看需求。', '教程稿从成果开始，保留搜索词、筛选和观看步骤。番剧稿从名场面接到对应剧集，落地页直接承接同一内容。', '教程稿内只换问题开场或成品开场。', '比较详情访问率与首次播放率。点击高、播放低时优先检查落地页是否指向片中内容。'],
  ['猫耳', '广播剧续听与助眠试听', '广播剧可使用名场面、知名配音演员或情节悬念。助眠内容以白噪音和耳语试听为主，尾部再引导继续收听。', '广播剧保留一轮对白，在答案出现前给出剧名和续听入口。助眠稿留出连续试听时间，避免频繁打断。', '同一段对白，只改暂停位置。保持音量、字幕与剧集入口一致。', '观察试听完成率和续听率。静音曝光占比高时，检查字幕能否独立交代剧情。'],
  ['天鹅到家', '从生活需求到预约操作', '生活场景包括下班没空做饭和家中老人需要照顾。表现形式可选情景短剧、用户口述，或配合预约录屏讲解。', '从下班没空做饭切入，录下选择服务、确认时间和提交预约前的页面。费用与服务范围按实际页面核对。', '同一服务和同一录屏，比较情景短剧与用户口述两种片头。', '比较预约页到达率和提交率。到达高、提交低时检查服务条件、可选时段及表单步骤。']
 ]]
];
let subplan=0;

const story=[
 [7,'无尽冬日','暖屋与寒夜，上下分屏。','骑车砍树，寻找燃料。','熔炉升温，营地运转。',[0,10.6,18.6]],
 [4,'仙界大掌门','炼气弟子被封在柴房。','推门理论，坚持修炼。','从破屋切到自立宗门。',[0,19,23]],
 [29,'和平精英','段位太低，密钥被嫌弃。','不再等队友，单独行动。','开船出海，自己找密钥。',[0,23,27.5]]
];
const tests=[
 ['片头','A 版从上下分屏开始，B 版先放下层受冻的近景，第 3 秒再揭示上下层反差。后段不变，比较 3 秒留存率。'],
 ['口播','首句换成“最后一捆柴，你会先给谁？”固定画面与音色，用点击率判断代入感。'],
 ['音乐','开头只留低频脉冲，点燃火炉时再进鼓点。镜头不挪，比较转折前后的留存。'],
 ['实机','把营地全景换成同样时长的升温操作。看懂玩法的人有没有更多，观察点击后激活率。']
];
const notes=[
 ['首发筹备','大盘与自有素材分开复盘','首发素材储备','先按投放阶段、媒体、版位和受众拆样本。大盘能持续起量的结构，用于发现方向缺口。自有素材按过审、上线、消耗三个环节分别统计。','预约期','若大盘有一类固定版式的角色展示持续起量，先备一组低成本样片。锁定构图、字幕位置和节拍，每个镜头只保留角色名与辨识动作。','公测期','沿用过审的版式，分出角色展示、角色接玩法两组。上线后分别看首轮起量和激活成本。没有投放数据的稿件单列为未验证。','交付物　方向缺口表、样片清单、送审与上线记录'],
 ['片头承接','定位转场流失','从剧情切到游戏的那一秒','按时间码标记开场冲突、产品首次露出、第一步操作和结果反馈。对照留存曲线，找到下降最明显的镜头。','检查目标','如果人物在片头急着找某样东西，下一镜应能看到游戏里同一目标，或完成这个目标所需的操作。删掉过渡口播，交给没看过脚本的人复述。','验证改法','固定首镜、实机主体与结尾。只替换连接镜头，比较转场前后各一秒的留存变化，并复查点击后的激活成本。','记录项　转场时间码、画面动作、目标物、留存差'],
 ['标签分析','优质标签与点击表现','内容评级与投放表现','《和平精英》样本共 2,618 条，1,268 条有优质标签。无标签组的点击率中位数为 2.26%，优质加首发组为 1.82%。','数据边界','两组相差 0.44 个百分点。素材题材、人群、版位和曝光量可能不同，不能用这个差值推断标签会降低点击率。','复核顺序','先按媒体、题材和投放阶段分组，剔除未达到项目最低曝光要求的样本。组内再看点击率、激活成本和消耗贡献，避免少量高点击素材影响选片。','口径　以上为整组素材统计，不归因到单条成片'],
 ['修改管理','送审分歧与返工','先统一审片标准','将反馈分为规格错误、信息错误和主观风格三类。前两类按清单逐项校正，风格问题先确定改哪一段、改到什么程度。','小批量送审','先选 1 至 3 条代表稿。把“节奏不够快”落到时间码，注明删除哪段停顿、核心操作提前多少、哪些信息必须保留。','批量修改','样片确认后再同步到同类版本。登记原稿、修改项、参考样片和确认结果。若连续退回，先核对标准是否改变，再决定继续修改或停做。','交付物　修改清单、确认样片和可复用的审核规则']
];
let page=0,part=0,variant=0;
const titles=['营销漏斗','素材方向规划','一拖多策略','素材复盘与审片'];
const guidesub=['按用户阶段确定素材任务。样片用于拆解镜头，测试方案和观察指标单独列出。','21 份规划归为 7 类。各条目先列原案方向，再给出分镜提案、对照测试和复盘指标。','《疯狂水世界》用船员患病引出物资短缺，再用木筏扩建回应生存需求。迁移时保留情节顺序，按各自的玩法重写冲突和结果。','从首发筹备到成片修改，按投放数据与审核反馈确定下一轮制作任务。'];
function planSheet(){
 const items=guides[part][2], [kind,title,a,b,c,d]=items[subplan];
 return '<div class="planTabs">'+tabButtons(items.map(v=>v[0]),'plan',subplan)+'</div><h3>'+title+'</h3>'+fields([['原案方向',a],['分镜提案',b],['对照测试',c],['复盘指标',d]]);
}
function fields(rows){
 return '<div class="brief">'+rows.map(([k,v])=>'<div><b>'+k+'</b><p>'+v+'</p></div>').join('')+'</div>';
}
const tabButtons=(a,attr,cur)=>a.map((t,i)=>`<button data-${attr}="${i}" aria-pressed="${i===cur}">${t}</button>`).join('');
const paperFilm=(id)=>`<button class="sample" data-play="${id}">${workImg(id)}<span>${films[id].p}　/　${films[id].t}　↗</span></button>`;
function bookContent(){
 subplan=0;
 stopTrio();
 html('#bookTabs',tabButtons(sections,'page',page));

 const left=`<div class="spreadHead">KALAN　 /　 创意手册 <span>0${page+1}</span></div><h2>${titles[page]}</h2><p>${guidesub[page]}</p>`;
 let inside='',right='';
 if(page===0){
  const [,,q,id,title,body,test,metric]=funnel[part];
  inside=`<div class="layers">${funnel.map(([t,a],i)=>`<button style="--n:${i}" data-part="${i}" aria-pressed="${i===part}"><b>${t}</b>${a}</button>`).join('')}</div>`;
  right=`<h3>${q}</h3>${paperFilm(id)}<h4>${title}</h4><p>${body}</p><p class="inknote"><b>对照测试</b>　${test}</p><div class="annotation">观察　 /　 ${metric}</div>`;
 }else if(page===1){
  inside='<div class="guideList">'+guides.map(([t,qq],i)=>`<button data-part="${i}" aria-pressed="${i===part}"><small>${pad(i+1)}</small><b>${t}</b><span>${qq}</span>${ico('arrow-up-right')}</button>`).join('')+'</div>';
  right=planSheet();
 }else if(page===2){
  inside=`<div class="rules"><b>01　选母片</b><p>点击和转化都高于项目均值，先扩两版。只有一项好，围绕弱项设计下一轮。</p><b>02　每轮只改一项</b><div class="switcher">${tabButtons(tests.map(v=>v[0]),'variant',variant)}</div><p id="hypo">《无尽冬日》测试方案　${tests[variant][1]}</p><b>03　复查与停投</b><p>登记版本和假设，首轮 48 小时复查成本。衰退后换一次开头或口播，仍无改善就归档。</p></div>`;
  right=`<h3>叙事结构对照</h3><div class="switcher beats">${tabButtons(['冲突','行动','结果'],'part',part)}<button id="syncAll">三片同放</button></div><div class="proofs">${story.map(([id,name,...a])=>`<button data-play="${id}" data-at="${a[3][part]}">${workImg(id,'k'+id+'-'+part)}<span><small>${time(Math.floor(a[3][part]))}　↗</small><b>${name}</b>${a[part]}</span></button>`).join('')}</div>`;
 }else{
  const [,,title,a,k,b,l,c,foot]=notes[part];
  inside='<div class="guideList notes">'+notes.map(([t,subtitle],i)=>'<button data-part="'+i+'" aria-pressed="'+(i===part)+'"><b>'+t+'</b><span>'+subtitle+'</span>'+ico('arrow-up-right')+'</button>').join('')+'</div>';
  right='<h3>'+title+'</h3><p>'+a+'</p>'+fields([[k,b],[l,c]])+'<div class="annotation">'+foot+'</div>';
 }
 html('#left',left+inside);
 html('#right',`<div class="spreadHead">DIRECTOR’S NOTES <span>${sections[page]}　 /　 ${pad(part+1)}</span></div>`+right);
 $('#folio').textContent=pad(page*2+1)+'　—　'+pad(page*2+2)+'　 /　08';
 $('#prevPage').disabled=!page;
 html('#nextPage',(page===3?'去 AI 剪辑台':'下一页')+ico('arrow-right'));
}
function leafTo(n,p=0,flip=true){
 if(n>=4)return go('lab');
 if(n<0)return;
 const turn=page!==n&&flip&&live()&&room==='book',forward=n>page;
 const leaf=$('#leaf');
 if(window.gsap)gsap.killTweensOf(leaf);
 leaf.replaceChildren();leaf.style.display='none';
 function clone(side,face){
  const node=$(side).cloneNode(true);node.removeAttribute('id');node.className=face;node.inert=true;node.setAttribute('aria-hidden','true');
  node.querySelectorAll('[id]').forEach(el=>el.removeAttribute('id'));return node;
 }
 const desktop=innerWidth>815;
 if(turn&&desktop)leaf.append(clone(forward?'#right':'#left','front'));
 page=n;part=p;bookContent();
 for(const s of ['#book','#left','#right'])$(s).scrollTop=0;
 if(turn&&desktop){
  leaf.append(clone(forward?'#left':'#right','reverse'));
  leaf.style.cssText='display:block;left:'+(forward?'50%':'0')+';transform-origin:'+(forward?'left':'right')+' center';
  gsap.fromTo(leaf,{rotationY:0},{rotationY:forward?-180:180,ease:'power2.inOut',duration:.82,onComplete(){leaf.style.display='none';leaf.replaceChildren()}});
 }else if(turn)from('.spread');
}
let runTrio=false,trioID=0;
function stopTrio(){
 if(!runTrio)return;
 runTrio=false;cancelAnimationFrame(trioID);
 $$('.proofs video').forEach(v=>{v.pause();v.remove()});
 $('.proofs')?.classList.remove('playing');
 if($('#syncAll'))html('#syncAll','三片同放');
}
function playTrio(){
 if(runTrio)return stopTrio();
 if(!$('.proofs'))return;
 runTrio=true;
 const videos=story.map(([id],i)=>{
  const v=document.createElement('video');v.src='media/cut'+id+'.mp4';v.muted=true;v.playsInline=true;v.preload='auto';
  $$('.proofs .still')[i].append(v);return v;
 });
 if(innerWidth<816)$('#right').scrollIntoView({block:'start'});
 html('#syncAll','停止对照');
 function advance(n){
  part=n;active('.beats [data-part]',n);
  $$('.proofs button').forEach((b,i)=>{
   const [id,name,...a]=story[i];
   b.dataset.at=a[3][n];b.querySelector('img').src='media/k'+id+'-'+n+'.webp';
   b.lastElementChild.innerHTML='<small>'+time(Math.floor(a[3][n]))+'　↗</small><b>'+name+'</b>'+a[n];
  });
  $('#right .spreadHead span').textContent='一拖多　 /　 '+pad(n+1);
 }
 advance(0);
 function syncShots(){
  if(!runTrio)return;
  const t=videos[0].currentTime;
  if(videos[0].ended||t>=8.92){stopTrio();return}
  if(t>0)$('.proofs').classList.add('playing');
  const i=Math.min(2,Math.floor(t/3));
  if(part!==i)advance(i);
  for(const v of videos.slice(1))if(v.readyState>2&&!v.seeking&&Math.abs(v.currentTime-t)>.17)v.currentTime=t;
  trioID=requestAnimationFrame(syncShots);
 }
 videos.forEach(v=>v.play().catch(stopTrio));syncShots();
}
function bookSelect(i){
 const yy=$('#left').scrollTop;
 part=i;bookContent();$('#left').scrollTop=yy;$('#right').scrollTop=0;
 from(page===2?'.proofs':'#right>*:not(.spreadHead)');
 if(innerWidth<=815&&$('#right').getBoundingClientRect().top>innerHeight*.43)$('#right').scrollIntoView({behavior:motion.matches?'instant':'smooth',block:'start'});
}


// Five distinct tool decisions. The preview track can also be scrubbed independently.
const operations=[
 ['需求与脚本','Gemini / GPT','口播文案与分镜表','产品卖点、投放人群、交付画幅和时长。','先列出可用的清场、排名、角色、关卡和尾板镜头。让模型按镜号输出口播、画面关键词、预估秒数和字幕。排名与地名从核对过的物料里取，文案不补写数值。','逐句脚本 → WorkBuddy','清场',0],
 ['任务编排','WorkBuddy','任务编排与素材匹配','脚本文档、原始录屏、音乐、音效和项目尾板。','把镜号关联到本地素材、音乐和音效路径，锁定尾板与画幅。口播按句匹配录屏，混剪按节拍选镜，关键帧动画固定运动轨迹。分别调用 VoiceStudio 配音和 OpenFilm 剪辑。','镜头清单与版本规则 → 配音和剪辑','排名',3.5],
 ['配音','VoiceStudio','分句配音与时长校准','分句文案和可用音色。','调用音色生成旁白，先试听排名数字、地名和角色读音。按每句实际时长安排画面，避免字幕说完，角色还没出场。','分句音频与时长 → OpenFilm','英雄',9.4],
 ['自动组接','OpenFilm','自动组接与样片检查','音频、镜头清单、竖版模板和固定品牌元素。','由 WorkBuddy 调用剪辑工具。按人声落字幕，把天数与对应波次对上，叠加音效和音乐。锁定尾板，生成第一版后检查裁切、缩放和错配。','竖版样片 → 人工确认与批量输出','关卡',15],
 ['质检复用','人工复核 × WorkBuddy','批量生产与验收','确认过的样片、可替换片段与版本清单。','先估算 50 到 100 条的模型积分与工时，再批量处理。按品牌标识、警示语、尾板、规格和重复度验收。若同类问题重复出现，回到模板统一修正。','交付清单、提示词、片头、音色和音乐库','尾板',26.6]
];
let tool=-1;
html('#toolTabs',operations.map(([name],i)=>`<button data-tool="${i}"><small>0${i+1}</small>${name}</button>`).join(''));
html('#clips',operations.map((v,i)=>`<button data-tool="${i}" aria-label="${v[6]}"><img src="media/k45-${i}.webp" alt=""><span>${time(Math.floor(v[7]))}　${v[6]}</span></button>`).join(''));
function toolFocus(n){
 if(tool===n)return;
 tool=n;active('#toolTabs button',n);active('#clips button',n);
 const [,app,title,input,logic,output]=operations[n];
 html('#toolCopy',`<div class="software">${app}</div><h3>${title}</h3><p><b>输入</b>${input}</p><p>${logic}</p><div class="handover"><b>交给下一步</b>${output}</div>`);
 from('#toolCopy',{y:8});
}
const scrub=$('#scrub');
function sync(){
 const t=monitor.currentTime,d=monitor.duration||30;
 scrub.value=t;scrub.max=d;$('#tc').textContent=time(Math.floor(t));
 $('.wave').style.setProperty('--ratio',t/d);
 toolFocus(Math.max(0,operations.filter(a=>t+.018>=a[7]).length-1));
}
function seek(t){
 monitor.pause();
 if(!monitor.readyState){monitor.preload='auto';monitor.load()}
 monitor.currentTime=t;sync();
}
monitor.ontimeupdate=monitor.onloadedmetadata=sync;
function toggle(){html('#run',ico(monitor.paused?'player-play-filled':'player-pause-filled'));sound()}
monitor.onplay=monitor.onpause=toggle;
$('#run').onclick=monitor.onclick=()=>monitor.paused?monitor.play().catch(()=>{}):monitor.pause();
scrub.oninput=()=>seek(+scrub.value);
function castMotion(){if(room==='people'&&!busy()&&live())gesture.play().catch(()=>{});else gesture.pause()}
function laboratory(){
 monitor.pause();$('#lab .labScroll').scrollTop=0;sync();toggle();from('#editView');
}
function casting(){
 if(!$('#portraits').children.length){
  html('#portraits',characters.map((name,i)=>`<button data-image="${i}"><img loading="lazy" src="media/small${i}.webp" alt=""><span>${pad(i+1)}　${name}</span></button>`).join(''));
  html('#castLarge','<img src="media/view23.webp" alt="古装人物三视图">'+ico('zoom-in'));
 }
 $('#castView').scrollTop=0;castMotion();from('#castView');
}
const large=$('#large'),zframe=$('#zoomFrame');
let kind='face',index=0,scale=1,dx=0,dy=0;
const labels=()=>kind==='face'?characters:['仿真人物 · 形象参考'];
function draw(){
 const boundX=Math.max(0,(large.offsetWidth*scale-zframe.clientWidth)/2);
 const boundY=Math.max(0,(large.offsetHeight*scale-zframe.clientHeight)/2);
 dx=Math.max(-boundX,Math.min(boundX,dx));dy=Math.max(-boundY,Math.min(boundY,dy));
 large.style.transform=`translate3d(${dx}px,${dy}px,0) scale(${scale})`;
 zframe.classList.toggle('grab',scale>1);
 $('#resetScale').textContent=Math.round(scale*100)+'%';
}
function zoomTo(s,ex=0,ey=0){
 const next=Math.max(1,Math.min(24,s)),ratio=next/scale;
 dx=ex+(dx-ex)*ratio;dy=ey+(dy-ey)*ratio;scale=next;draw();
}
function picture(n,k=kind){
 kind=k;const items=labels();
 index=(n+items.length)%items.length;
 $('#imgName').textContent=(items.length>1?pad(index+1)+' / '+items.length+'　　':'')+items[index];
 large.alt=items[index];
 large.src='media/'+(kind==='face'?'view'+index+'.webp':'selfie.webp');
 $$('[data-img]').forEach(b=>b.hidden=items.length<2);
 show(zoom);dx=dy=0;zoomTo(1);
}
function zoomAt(clientX,clientY,amount){
 const r=zframe.getBoundingClientRect();zoomTo(amount,clientX-r.x-r.width/2,clientY-r.y-r.height/2);
}
zframe.onwheel=e=>{e.preventDefault();zoomAt(e.clientX,e.clientY,scale*Math.exp(-e.deltaY*.002))};
zframe.ondblclick=e=>zoomAt(e.clientX,e.clientY,scale>1?1:2.8);
const fingers=new Map();
const distance=()=>{const [a,b]=[...fingers.values()];return Math.hypot(a.x-b.x,a.y-b.y)};
zframe.onpointerdown=e=>{zframe.setPointerCapture(e.pointerId);fingers.set(e.pointerId,{x:e.clientX,y:e.clientY})};
zframe.onpointermove=e=>{
 if(!fingers.has(e.pointerId))return;
 const old=fingers.size===2?distance():0,prev=fingers.get(e.pointerId),x=e.clientX,y=e.clientY;
 fingers.set(e.pointerId,{x,y});
 if(old)zoomTo(scale*distance()/old);
 else{dx+=x-prev.x;dy+=y-prev.y;draw()}
};
zframe.onlostpointercapture=e=>fingers.delete(e.pointerId);
large.draggable=false;
window.addEventListener('resize',()=>{if(zoom.open)draw()});
$('#resetScale').onclick=()=>zoomTo(1);

$('#copy').onclick=async()=>{
 try{await navigator.clipboard.writeText('l_xiter@163.com');html('#copy',ico('check'));setTimeout(()=>html('#copy',ico('copy')),2000)}
 catch{const range=document.createRange();range.selectNodeContents($('#card a'));const sel=window.getSelection();sel.removeAllRanges();sel.addRange(range);document.execCommand('copy')}
};
$('#flip').onclick=()=>{
 const b=$('#flip'),flipped=b.getAttribute('aria-pressed')!=='true';
 press(b,flipped);b.setAttribute('aria-label',flipped?'翻回个人照片':'翻转照片查看代表项目表现');
};
$('#contact').onclick=()=>{menu(false);show($('#card'))};
$('#prevPage').onclick=()=>leafTo(page-1);
$('#nextPage').onclick=()=>leafTo(page+1);
document.addEventListener('click',e=>{
 const b=e.target.closest('button,a');if(!b)return;
 if(b.matches('a[href^="#"]')){e.preventDefault();go(b.hash.slice(1));return}
 const d=b.dataset;
 if(d.play!=null){
  const id=d.play==='reel'?'reel':+d.play;
  play(id,id==='reel'?['reel',...sequence]:b.closest('#wall')?ids:b.closest('.proofs')?story.map(x=>x[0]):all.includes(id)?all:[id],+d.at||0);
 }
 if(d.contact!=null)show($('#card'));
 if(d.swap)swap(+d.swap);
 if(b.id==='syncAll')playTrio();
 if(d.skip)skip(+d.skip);
 if(d.mode){mode=d.mode;archive()}
 if(d.cat){category=+d.cat;if(mode==='pan'&&category)mode='grid';archive()}
 if(d.page)leafTo(+d.page);
 if(d.part)bookSelect(+d.part);
 if(d.plan){
  subplan=+d.plan;
  $('#right').innerHTML=$('#right .spreadHead').outerHTML+planSheet();
  $('#right').scrollTop=0;from('#right .brief',{y:6});
 }
 if(d.variant){
  variant=+d.variant;active('[data-variant]',variant);
  $('#hypo').textContent='《无尽冬日》测试方案　'+tests[variant][1];from('#hypo');
 }

 if(d.tool){seek(operations[+d.tool][7]);if(innerWidth<=815&&b.closest('#clips'))$('.labScroll').scrollTo({top:0,behavior:motion.matches?'instant':'smooth'})}
 if(d.selfie!=null)picture(0,'selfie');
 if(d.image)picture(+d.image,'face');
 if(d.img)picture(index+Number(d.img));
 if(d.scale)zoomTo(scale*Math.pow(1.5,+d.scale));
 if(d.link){
  const [r,n,,p]=links[d.link];movie.close();
  if(r==='book'){page=n;part=p??0}
  go(r,true);
 }
});
function openScene(r){
 stopTrio();
 stopPreview();monitor.pause();gesture.pause();hand=drag=null;
 room=r;document.body.dataset.room=r;
 scenes.forEach(s=>$('#'+s).hidden=s!==r);
 $$('#nav a').forEach(a=>a.hash==='#'+r?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current'));
 $('#'+r).scrollTop=0;
 if(r==='home')ribbonIntro();
 if(r==='films')archive();
 if(r==='book'){leafTo(page,part,false);from('.binding',{y:36})}
 if(r==='lab')laboratory();
 if(r==='people')casting();
 if(r==='about')from('.bio',{y:38});
}
let curtainFx;
function go(r,force=false,save=true){
 menu(false);if(!scenes.includes(r))r='home';
 if(save&&location.hash!=='#'+r){try{history.pushState(null,'','#'+r)}catch{location.hash=r}}
 if(curtainFx){curtainFx.kill();$('#curtain').style.visibility='hidden';changing=false}
 if(room===r&&!force)return;
 if(!live())return openScene(r);
 changing=true;$('#curtain').style.visibility='visible';
 const strips=$$('#curtain i');
 curtainFx=gsap.timeline({onComplete(){changing=false;$('#curtain').style.visibility='hidden';curtainFx=null}});
 curtainFx.fromTo(strips,{yPercent:101},{yPercent:0,stagger:.023,duration:.28,ease:'power3.inOut'}).call(()=>openScene(r)).to(strips,{yPercent:-101,stagger:.023,duration:.36,ease:'power3.inOut'},'+=.015');
}
window.addEventListener('popstate',()=>{for(const e of $$('dialog[open]'))e.close();go(location.hash.slice(1)||'home',false,false)});
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&document.body.classList.contains('open'))menu(false);
 if(e.target.matches('video,input')||e.ctrlKey||e.metaKey||e.altKey)return;
 const dir=e.key==='ArrowRight'?1:e.key==='ArrowLeft'?-1:0;
 if(dir){
  if(zoom.open)picture(index+dir);
  else if(movie.open)skip(dir);
  else if(busy())return;
  else if(room==='home')swap(dir);
  else if(room==='book')leafTo(page+dir);
  else if(room==='films'&&mode==='pan'){speed=-dir*40;inertia()}
  else if(room==='lab')seek(operations[mod(tool+dir,5)][7]);
  else return;
  e.preventDefault();
 }
 if(!busy()&&room==='home'&&e.key==='ArrowDown')go('films');
});
document.addEventListener('visibilitychange',()=>{if(document.hidden){stopTrio();stopPreview();film.pause();monitor.pause()}castMotion();refresh();sound()});
let reflow;
window.addEventListener('resize',()=>{
 if(innerWidth>900)menu(false);
 if(room==='home')geometry();
 if(room==='films'&&mode==='pan'){clearTimeout(reflow);reflow=setTimeout(()=>{if(room==='films')archive(false)},140)}
});
openScene(scenes.includes(location.hash.slice(1))?location.hash.slice(1):'home');
document.fonts.ready.then(()=>{if(room==='home')geometry()});

