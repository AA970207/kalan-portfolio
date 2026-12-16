'use strict';
const $=s=>document.querySelector(s), $$=s=>Array.from(document.querySelectorAll(s)),ico=n=>icons[n]||'',html=(e,s)=>$(e).innerHTML=s;
const pad=n=>String(n).padStart(2,'0'),time=n=>pad(Math.floor(n/60))+':'+pad(n%60),mod=(n,m)=>((n%m)+m)%m,clamp=(x,min,max)=>Math.min(max,Math.max(min,x));
const motion=matchMedia('(prefers-reduced-motion: reduce)'),live=()=>!motion.matches&&window.gsap;
const press=(el,b)=>el.setAttribute('aria-pressed',b),active=(s,n)=>$$(s).forEach((b,i)=>press(b,n===i));
const from=(s,params={})=>{if(live())gsap.fromTo(s,{opacity:0,y:16,...params},{y:0,opacity:1,duration:.5,ease:'power3.out',overwrite:true,clearProps:'transform,opacity'})};
$$('[data-i]').forEach(e=>e.innerHTML=ico(e.dataset.i));
const scenes=['home','films','book','lab','about'],track=$('#track'),movie=$('#movie'),film=$('#film'),zoom=$('#zoom'),monitor=$('#monitor'),gesture=$('#gesture');
let room='home',soundOn=false,changing=false,labIndex=0;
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
const sequence=[34,18,38,6,29,39,19,13,11,40,36,31];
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
 2:['book',0,'认知 · 片头的第一眼',0],20:['book',0,'兴趣 · 玩法的第一步',1],5:['book',0,'回流 · 老玩家的记忆',3],
 28:['book',3,'怎么读优质标签'],19:['book',3,'热点的第一帧'],22:['book',3,'把感觉写成分镜'],
 44:['lab',1,'人物三视图'],45:['lab',0,'剪辑台 · 生产流程']
};
let queue=[],current=0;
function play(id,order,at=0){
 if(order)queue=order;current=id;
 const reel=id==='reel',f=reel?{p:'作品混剪',t:'KALAN SHOWREEL',seconds:32,d:'从一场雨开场，把角色亮相、技能爆发和视觉包装剪进同一段节拍。'}:films[id];
 show(movie);
 movie.scrollTop=0;
 html('#filmcopy',`<small>${reel?'DIRECTOR’S CUT':cats[f.cat]}　 /　 ${time(Math.round(f.seconds))}</small><h2>${f.p}</h2><b>${f.t}</b><p>${f.d}</p>${links[id]?'<button class="related" data-link="'+id+'">'+links[id][2]+ico('arrow-up-right')+'</button>':''}<div class="filmNav" ${queue.length<2?'hidden':''}><button data-skip="-1" aria-label="上一部">${ico('arrow-left')}</button><span>${pad(queue.indexOf(id)+1)} / ${pad(queue.length)}</span><button data-skip="1" aria-label="下一部">${ico('arrow-right')}</button></div>`);
 film.poster='media/'+(reel?'hero34':pad(id))+'.webp';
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
 ['认知','路过的人','谁能让人停下来？',2,'把末日拍成一条自拍。','用 33 天的倒计时给观众一个期限。先让一个人直面镜头，再切到 AI 漫画里的逃亡。角色画风换了，求生的目标没换。','用同一段逃亡画面，比较自拍预警和漫画直入。','3 秒留存率、完播率'],
 ['兴趣','想了解玩法的人','接下来我能做什么？',20,'让角色带玩家逛江湖。','以 AI 角色的第一视角开口，说到战斗立刻切进录屏。每句只交代一个动作，镜头留到观众能看清结果。','保持战斗段不动，对照角色讲解与纯实录。','点击率、互动率、详情访问'],
 ['决策转化','下载前犹豫的人','这一局，我也能赢吗？',45,'让每个承诺都有证据。','《冰火防线》先提出地区排名挑战，再用英雄选择、敌人波次和天数变化解释排名的来历。把观众想追的目标带到下载页。','用同一版实机对照排名挑战和生存挑战，检查落地页能否兑现片头。','激活转化率、单次安装成本'],
 ['留存回流','熟悉游戏的老玩家','我还记得谁？',5,'网吧里的空位，留给老朋友。','用 AI 重现熟悉的电脑、插座和同伴，把镜头交回当年的操作界面。老玩家已认识游戏，回来的理由可以从一个人讲起。','对照好友重聚和进度继承，分别观察沉默玩家的反应。','回流率、七日留存率、付费率']
];
const guides=[
 ['策略经营','开局先选什么？',14,'把选择的代价拍出来。','SLG 可以从出生地、天气和城建路线开场。《无悔华夏》把官方介绍和玩家体验分开，前者讲朝代规则，后者演一次随机事件。','先给一块空地，再让两个玩家分别种田和扩张。第三镜用同一天的城池规模回答问题。','SLG、无悔华夏'],
 ['竞技对局','这一局怎么翻盘？',41,'先给局面，再给操作。','《三角洲行动》可拆成不同模式里的取舍。《英雄联盟手游》分英雄攻略、套路和逆风局。《宝可梦大集结》让经典角色带出组队分工。','同一个落后局面，先播结果吊起好奇，再回到决定胜负的那次配合，用解说追踪视线。','三角洲行动、英雄联盟手游、宝可梦大集结'],
 ['角色养成','为什么想选他？',6,'一个动作，让角色先开口。','乙女题材从通话邀请和聊天回复进入，古风从服装与身份进入。《延禧攻略》把服装展示变成赴宴选衣，把情节变成当场回应。','角色递来两套衣服。观众先选，下一镜才看到赴宴对象和选错的后果。','乙女、古风、延禧攻略之凤凰于飞'],
 ['卡牌与二次元','拿到角色之后呢？',26,'从被吸引到会搭配。','卡牌突出置换和资源成本，二次元用立绘或声音先识人。《胜利女神：妮姬》把角色互动延伸到编队，《重返未来》可用英文配音接角色故事。','一段原声、一张角色卡、一次换位。最后用同一关的两次结果交代配队价值。','卡牌、二次元、胜利女神：妮姬、重返未来'],
 ['动作与 IP','记忆怎样接上实机？',42,'把名场面剪成能操作的动作。','格斗方向可做原作与局内演出的并置。《航海王：壮志雄心》让角色故事接连招与组队。《彩虹岛》规划口播六成，混剪与实拍各两成。','用漫画里的眼神切到人物蓄势，在动作方向一致的瞬间接入对战，让玩家看清自己能做什么。','格斗、航海王：壮志雄心、彩虹岛'],
 ['轻度与模拟','点一下会发生什么？',21,'先让人猜，再当场验证。','轻度游戏可对照新手与高手，也可让观众选一个离奇结局。《落樱美食》规划六成解说、两成展示、两成实拍，围绕制作和装修发散。','开一家古代点心铺，先问哪种点心赚钱。揉面和蒸笼接到经营界面，最后揭晓收益。','轻度游戏、落樱美食'],
 ['内容与服务','用户此刻缺什么？',23,'先演麻烦，再录解决步骤。','哔哩哔哩可从番剧、知识或美食切入。猫耳用声音和剧情留白引人续听。天鹅到家用没时间做饭的日常，紧接预约录屏。','把同一种逻辑移到办公广告。先演临时接到汇报任务，再录下文案如何变成一页演示稿。','哔哩哔哩、猫耳、天鹅到家']
];
const story=[
 [7,'无尽冬日','暖屋与寒夜，上下分屏。','骑车砍树，寻找燃料。','熔炉升温，营地运转。',[0,10.6,18.6]],
 [4,'仙界大掌门','炼气弟子被封在柴房。','推门理论，坚持修炼。','从破屋切到自立宗门。',[0,19,23]],
 [29,'和平精英','段位太低，密钥被嫌弃。','不再等队友，单独行动。','开船出海，自己找密钥。',[0,23,27.5]]
];
const tests=[
 ['片头','把冻僵的手放到第一帧，第 3 秒揭开上下层温差。保留后段与配音，比较 3 秒留存率。'],
 ['口播','首句换成“最后一捆柴，你会先给谁？”固定画面与音色，用点击率判断代入感。'],
 ['音乐','开头只留低频脉冲，点燃火炉时再进鼓点。镜头不挪，比较转折前后的留存。'],
 ['实机','把营地全景换成同样时长的升温操作。看懂玩法的人有没有更多，观察点击后激活率。']
];
const notes=[
 ['双优标签',28,'优质就是高点击吗？','在《和平精英》的 2,618 条样本里，1,268 条获优质标签。无标签组的点击率中位数是 2.26%，优质加首发组为 1.82%。这组差异不能说明标签导致点击下降。','内容质量和投放反应分开读。先检查画面和信息完整度，再在同题材、相似人群中比较点击和激活。','拼豆片仅作同项目示例，统计对应整组样本。'],
 ['热点迁移',19,'一个梗能留住谁？','把模板减到一个动作和一句话。认识这个梗的人，第一帧就能认出来。不认识的人，前三秒也需要看懂角色在做什么。','手指点过玩偶的五官，下一镜接到游戏里的同一张脸。对照大盘时保留这个动作关系，另找产品自己的角色与落点。','做一次静音试映，请没看过脚本的人复述片头。'],
 ['提示词',22,'怎么把感觉写成镜头？','正向从人物、动作与场景出发，再补机位、光线和节拍。逆向从参考片找切点，只保留两镜之间的关系，换成自己项目的内容。','提示词示例　夏日傍晚，小城街口。手持中近景跟随女生向前走，第二拍她回头，第三拍切到亮起的路灯。保留环境声，让下一句歌接住她的视线。','先看动作，再对音乐。两条线在同一拍上相遇。'],
 ['首发校准',35,'首发前该备哪些片？','先分开看大盘跑量结构与自有样片。大盘里出现轻信息的角色快切，就在预约期留出一组固定版式，每次只换人物、名字和底色。上线前再测试玩法承接。','片头和实机要共享同一个目标。试着删掉过渡口播，如果看不出角色为什么进入下一镜，就改动作或换承接画面。','主观风格调整先改 1 至 3 条，确认样片后再同步全组。']
];
let page=0,part=0,variant=0;
const titles=['玩家走到哪一步？','找一个能拍的切口。','一拖多。','再看一遍。'];
const guidesub=['一条片只接一个任务。先判断玩家和游戏之间的距离，再决定第一帧放什么。','从 21 份素材规划里整理出 7 组问题。选一个品类，看卖点怎样变成可执行的镜头。','《疯狂水世界》从船员患病讲到木筏扩建。换项目时，保留困境、决定和变化，重新设计每个镜头。','把大盘信号翻译成下一条片要验证的事。先找差异，再选一个能被改动的变量。'];
const tabButtons=(a,attr,cur)=>a.map((t,i)=>`<button data-${attr}="${i}" aria-pressed="${i===cur}">${t}</button>`).join('');
const paperFilm=(id)=>`<button class="sample" data-play="${id}">${workImg(id)}<span>${films[id].p}　/　${films[id].t}　↗</span></button>`;
function bookContent(){
 stopTrio();
 html('#bookTabs',tabButtons(sections,'page',page));
 const items=[funnel,guides,story,notes][page];
 const left=`<div class="spreadHead">KALAN　 /　 创意手册 <span>0${page+1}</span></div><h2>${titles[page]}</h2><p>${guidesub[page]}</p>`;
 let inside='',right='';
 if(page===0){
  const [,,q,id,title,body,test,metric]=funnel[part];
  inside=`<div class="layers">${funnel.map(([t,a],i)=>`<button style="--n:${i}" data-part="${i}" aria-pressed="${i===part}"><b>${t}</b>${a}</button>`).join('')}</div>`;
  right=`<h3>${q}</h3>${paperFilm(id)}<h4>${title}</h4><p>${body}</p><p class="inknote">${test}</p><div class="annotation">观察　 /　 ${metric}</div>`;
 }else if(page===1){
  const [,q,id,title,body,script,sources]=guides[part];
  inside='<div class="guideList">'+guides.map(([t,qq],i)=>`<button data-part="${i}" aria-pressed="${i===part}"><small>${pad(i+1)}</small><b>${t}</b><span>${qq}</span>${ico('arrow-up-right')}</button>`).join('')+'</div>';
  right=`<h3>${title}</h3><p>${body}</p><p class="inknote"><b>试拍</b>　${script}</p>${paperFilm(id)}<div class="annotation">方向来源　/　${sources}</div>`;
 }else if(page===2){
  inside=`<div class="rules"><b>01　选母片</b><p>点击和转化都高于项目均值，先扩两版。只有一项好，围绕弱项设计下一轮。</p><b>02　每轮只改一项</b><div class="switcher">${tabButtons(tests.map(v=>v[0]),'variant',variant)}</div><p id="hypo">《无尽冬日》试验方案　${tests[variant][1]}</p><b>03　复查与停投</b><p>登记版本和假设，首轮 48 小时复查成本。衰退后换一次开头或口播，仍无改善就归档。</p></div>`;
  right=`<h3>把一个困境，拍成三条片。</h3><div class="switcher beats">${tabButtons(['遇险','做选择','看到变化'],'part',part)}<button id="syncAll">三片同放</button></div><div class="proofs">${story.map(([id,name,...a])=>`<button data-play="${id}" data-at="${a[3][part]}">${workImg(id,'k'+id+'-'+part)}<span><small>${time(Math.floor(a[3][part]))}　↗</small><b>${name}</b>${a[part]}</span></button>`).join('')}</div>`;
 }else{
  const [,id,q,body,check,foot]=notes[part];
  inside='<div class="guideList notes">'+notes.map(([t,,title],i)=>`<button data-part="${i}" aria-pressed="${i===part}"><b>${t}</b><span>${title}</span>${ico('arrow-up-right')}</button>`).join('')+'</div>';
  right=`<h3>${q}</h3>${paperFilm(id)}<p>${body}</p><p class="inknote">${check}</p><div class="annotation">${foot}</div>`;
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
 if(innerWidth<=815&&$('#right').getBoundingClientRect().top>innerHeight*.64)$('#right').scrollIntoView({behavior:motion.matches?'instant':'smooth',block:'start'});
}


// Five distinct tool decisions. The preview track can also be scrubbed independently.
const operations=[
 ['需求与脚本','豆包','拆解口播，写成分镜。','产品卖点、投放人群、交付画幅和时长。','把任务写成“第一秒用冰系清场留人，接地区排名，再展示英雄和关卡”。文案按句拆开，每句标注要找的画面。','逐句脚本 → WorkBuddy','清场',0],
 ['任务编排','WorkBuddy','把脚本与物料配对。','脚本文档、原始录屏、音乐、音效和项目尾板。','在同一工作区整理素材清单，标记可替换项和固定项。口播片按句匹配实机，混剪跟音乐重拍，关键帧动画固定运动轨迹再换主体。','镜头清单与版本规则 → 配音和剪辑','排名',3.5],
 ['配音','VoiceStudio','先听一句，再决定镜头多长。','分句文案和可用音色。','调用音色生成旁白，先试听排名数字、地名和角色读音。按每句实际时长安排画面，避免字幕说完，角色还没出场。','分句音频与时长 → OpenFilm','英雄',9.4],
 ['自动组接','OpenFilm','先跑通一条样片。','音频、镜头清单、竖版模板和固定品牌元素。','由 WorkBuddy 调用剪辑工具。按人声落字幕，把天数与对应波次对上，叠加音效和音乐。锁定尾板，生成第一版后检查裁切、缩放和错配。','竖版样片 → 人工确认与批量输出','关卡',15],
 ['质检复用','人工复核 × WorkBuddy','修正规则，再扩到一批。','确认过的样片、可替换片段与版本清单。','先估算 50 到 100 条的模型积分与工时，再批量处理。按品牌标识、警示语、尾板、规格和重复度验收。若同类问题重复出现，回到模板统一修正。','交付清单、提示词、片头、音色和音乐库','尾板',26.6]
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
function castMotion(){if(room==='lab'&&labIndex===1&&!busy()&&live())gesture.play().catch(()=>{});else gesture.pause()}
function laboratory(n){
 labIndex=n;monitor.pause();
 active('[data-lab]',n);$('#editView').hidden=!!n;$('#castView').hidden=!n;
 if(n&&!$('#portraits').children.length){
  html('#portraits',characters.map((name,i)=>`<button data-image="${i}"><img loading="lazy" src="media/small${i}.webp" alt=""><span>${pad(i+1)}　${name}</span></button>`).join(''));
  html('#castLarge','<img src="media/view23.webp" alt="古装人物三视图">'+ico('zoom-in'));
 }
 $('.labScroll').scrollTop=0;castMotion();sync();toggle();
 from(n?'#castView':'#editView');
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
 if(d.variant){
  variant=+d.variant;active('[data-variant]',variant);
  $('#hypo').textContent='《无尽冬日》试验方案　'+tests[variant][1];from('#hypo');
 }
 if(d.lab)laboratory(+d.lab);
 if(d.tool){seek(operations[+d.tool][7]);if(innerWidth<=815&&b.closest('#clips'))$('.labScroll').scrollTo({top:0,behavior:motion.matches?'instant':'smooth'})}
 if(d.selfie!=null)picture(0,'selfie');
 if(d.image)picture(+d.image,'face');
 if(d.img)picture(index+Number(d.img));
 if(d.scale)zoomTo(scale*Math.pow(1.5,+d.scale));
 if(d.link){
  const [r,n,,p]=links[d.link];movie.close();
  if(r==='book'){page=n;part=p??({19:1,22:2}[d.link]||0)}else labIndex=n;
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
 if(r==='lab')laboratory(labIndex);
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
  else if(room==='lab'&&!labIndex)seek(operations[mod(tool+dir,5)][7]);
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

