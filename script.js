'use strict';
(() => {
 const en=document.documentElement.lang==='en';
 const t=(ru,enText)=>en?enText:ru;
 const $=(s,root=document)=>root.querySelector(s), $$=(s,root=document)=>[...root.querySelectorAll(s)];
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const format=n=>new Intl.NumberFormat(en?'en-US':'ru-RU',{style:'currency',currency:en?'USD':'RUB',maximumFractionDigits:0}).format(n);
 const nav=$('#navlinks'), menu=$('.menu');
 if(menu&&nav){
  const close=()=>{nav.classList.remove('open');menu.setAttribute('aria-expanded','false')};
  menu.addEventListener('click',()=>{const open=nav.classList.toggle('open');menu.setAttribute('aria-expanded',String(open))});
  nav.addEventListener('click',e=>{if(e.target.closest('a'))close()});
  document.addEventListener('keydown',e=>{if(e.key==='Escape')close()});
  document.addEventListener('click',e=>{if(!e.target.closest('.header'))close()});
 }
 // Native sticky header stays in document flow; offset anchored navigation by its actual height.
 const header=$('.header');
 if(header){
  const measureHeader=()=>document.documentElement.style.setProperty('--header-offset',(header.getBoundingClientRect().height+12)+'px');
  measureHeader();addEventListener('resize',measureHeader,{passive:true});
  if('ResizeObserver' in window)new ResizeObserver(measureHeader).observe(header);
 }
 const progress=$('.progress');
 const scrollUpdate=()=>{if(progress){const max=document.documentElement.scrollHeight-innerHeight;progress.style.transform='scaleX('+(max>0?Math.min(1,scrollY/max):0)+')'}};
 addEventListener('scroll',scrollUpdate,{passive:true});addEventListener('resize',scrollUpdate);scrollUpdate();
 // Keep language links explicit, including the current section anchor.
 $$('.language').forEach(a=>a.addEventListener('click',()=>{if(location.hash&&document.getElementById(location.hash.slice(1)))a.hash=location.hash}));
 if('IntersectionObserver' in window&&!reduced.matches){
  const obs=new IntersectionObserver(entries=>entries.forEach(e=>{if(e.isIntersecting){e.target.classList.add('visible');obs.unobserve(e.target)}}),{threshold:.06});
  $$('.section-head,.contact-inner').forEach(el=>{if(el.getBoundingClientRect().top>innerHeight+30){el.classList.add('reveal-managed');obs.observe(el)}});
 }
 async function copy(text){
  if(navigator.clipboard&&window.isSecureContext){try{await navigator.clipboard.writeText(text);return true}catch{}}
  const el=document.createElement('textarea');el.value=text;el.setAttribute('readonly','');
  el.style.cssText='position:fixed;top:0;left:0;width:1px;height:1px;opacity:0;font-size:16px;pointer-events:none';
  const previous=document.activeElement;document.body.append(el);
  let ok=false;try{el.focus({preventScroll:true});el.select();el.setSelectionRange(0,text.length);ok=document.execCommand('copy')}catch{}
  el.remove();if(previous&&previous.focus)try{previous.focus({preventScroll:true})}catch{}
  return ok;
 }
 $$('.copy-contact').forEach(btn=>btn.addEventListener('click',async()=>{const ok=await copy(btn.dataset.copy);const fb=$('.contact-feedback',btn.closest('.contact-panel'));if(fb)fb.textContent=ok?t('Контакт скопирован','Contact copied'):t('Скопируйте @deywex72 вручную','Copy @deywex72 manually')}));
 if(matchMedia('(hover: hover) and (pointer: fine)').matches&&!reduced.matches){
  $$('.service-card,.project-card').forEach(card=>{
   card.addEventListener('pointermove',e=>{const r=card.getBoundingClientRect();const x=(e.clientX-r.left)/r.width-.5,y=(e.clientY-r.top)/r.height-.5;card.style.setProperty('--tilt-x',(-y*3)+'deg');card.style.setProperty('--tilt-y',(x*3)+'deg')});
   card.addEventListener('pointerleave',()=>{card.style.removeProperty('--tilt-x');card.style.removeProperty('--tilt-y')});
  });
 }
 const calc=$('#calculator');
 if(calc){
  const total=$('#calc-total'), month=$('#monthly-total'), saving=$('#calc-saving'),list=$('#selection-list'),support=$('#support'),discount=$('#discount'),send=$('#calc-send'),feedback=$('#calc-feedback');
  let estimate='',shown=0,frame=0;
  function animatePrice(to){
   cancelAnimationFrame(frame);
   if(reduced.matches){shown=to;total.textContent=format(to);return}
   const from=shown,start=performance.now();
   function step(now){const p=Math.min(1,(now-start)/280);shown=Math.round(from+(to-from)*(1-(1-p)**3));total.textContent=format(shown);if(p<1)frame=requestAnimationFrame(step)}
   frame=requestAnimationFrame(step);
  }
  function update(animate=true){
   const choices=$$('input[data-label]:checked',calc).filter(i=>Number(i.value)>0);
   const base=choices.reduce((a,b)=>a+Number(b.value),0);
   const off=discount?.checked?Math.round(base*.1):0,amount=base-off,monthly=support.checked?Number(support.value):0;
   if(animate&&shown!==amount)animatePrice(amount);else{cancelAnimationFrame(frame);shown=amount;total.textContent=format(amount)}
   month.textContent=format(monthly);
   saving.hidden=!off;saving.textContent=off?t('Скидка на первый заказ: −','First order discount: −')+format(off):'';
   list.replaceChildren();
   const add=text=>{const li=document.createElement('li');li.textContent=text;list.append(li)};
   const entries=choices.map(i=>i.dataset.label+' — '+format(Number(i.value)));
   if(monthly)entries.push(t('Поддержка','Support')+' — '+format(monthly)+t('/мес.','/mo'));
   if(entries.length)entries.forEach(add);else add(t('Выберите нужные функции','Select the features you need'));
   estimate=t('Здравствуйте! Хочу обсудить проект с DEYWEX.','Hello! I’d like to discuss a project with DEYWEX.')+'\n'+(entries.length?'\n'+entries.join('\n')+'\n':'')+'\n'+t('Разовая разработка: ','One-time development: ')+format(amount)+(off?' ('+t('скидка','discount')+' '+format(off)+')':'')+'\n'+t('Поддержка в месяц: ','Monthly support: ')+format(monthly)+'\n'+t('Понимаю, что это предварительная оценка.','I understand this is a preliminary estimate.');
   send.href='https://t.me/deywex72?text='+encodeURIComponent(estimate);feedback.textContent='';
  }
  calc.addEventListener('change',()=>update());$('#reset-calc').addEventListener('click',()=>{calc.reset();update()});
  $('#copy-estimate').addEventListener('click',async()=>{
   if(await copy(estimate)){feedback.textContent=t('Оценка скопирована','Estimate copied');return}
   feedback.textContent=t('Скопируйте оценку вручную или откройте Telegram.','Copy the estimate manually or open Telegram.');
   const field=document.createElement('textarea');field.className='copy-manual';field.value=estimate;
   field.readOnly=true;field.setAttribute('aria-label',t('Текст оценки','Estimate text'));feedback.append(field);
   field.addEventListener('focus',()=>field.select());
  });
  update(false);
 }
 // Accessible image gallery; only local screenshots.
 let lightbox=null,previousFocus=null;
 function closeLightbox(){if(!lightbox)return;lightbox.remove();lightbox=null;document.body.classList.remove('lightbox-open');previousFocus?.focus()}
 $$('[data-image]').forEach(btn=>btn.addEventListener('click',()=>{
  if(lightbox)closeLightbox();previousFocus=btn;
  lightbox=document.createElement('div');lightbox.className='lightbox';lightbox.setAttribute('role','dialog');lightbox.setAttribute('aria-modal','true');lightbox.setAttribute('aria-label',btn.dataset.caption);
  const img=document.createElement('img');img.src=btn.dataset.image;img.alt=btn.dataset.caption;
  const caption=document.createElement('p');caption.textContent=btn.dataset.caption;
  const close=document.createElement('button');close.type='button';close.textContent='×';close.setAttribute('aria-label',t('Закрыть','Close'));close.addEventListener('click',closeLightbox);
  lightbox.append(img,caption,close);lightbox.addEventListener('click',e=>{if(e.target===lightbox)closeLightbox()});document.body.append(lightbox);document.body.classList.add('lightbox-open');close.focus();
 }));
 document.addEventListener('keydown',e=>{if(lightbox){if(e.key==='Escape')closeLightbox();if(e.key==='Tab'){e.preventDefault();$('button',lightbox).focus()}}});
 // Playground: entirely local, with fictional data and no submissions.
 const demo=$('#demo-content');
 if(demo){
  const title=$('#demo-title'),desc=$('#demo-desc'),brand=$('#demo-brand');
  const services={bot:t('Telegram-бот','Telegram bot'),web:t('Сайт','Website'),ai:t('AI-решение','AI solution')};
  const scenarios={
   bot:['DEYWEX Bot',t('От сообщения до заявки','From message to request'),t('Попробуйте пройти сценарий клиента: выбрать услугу и отправить демонстрационную заявку.','Try a customer flow: choose a service and submit a sample request.')],
   mini:['DEYWEX Mini App',t('Личный кабинет в Telegram','An account inside Telegram'),t('Управляйте условным балансом и активируйте демонстрационный тариф.','Manage a sample balance and activate a demonstration plan.')],
   automation:['DEYWEX Automation',t('От события до результата','From event to outcome'),t('Запустите пример обработки заявки: проверка, запись в CRM и уведомление.','Run a sample request workflow: validation, CRM entry and notification.')]
  };
  let mode='bot',chosen='',balance=2450,active=false,history=[],runId=0;
  function escapeHtml(s){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
  const bubble=(s,mine=false)=>'<div class="bubble'+(mine?' mine':'')+'">'+escapeHtml(s)+'</div>';
  const action=(a,label,value='')=>'<button type="button" class="demo-action" data-action="'+a+'" data-value="'+value+'">'+escapeHtml(label)+'</button>';
  function bot(stage=0){
   if(stage===0){demo.innerHTML=bubble(t('Привет! Выберите услугу, чтобы начать.','Hi! Choose a service to begin.'))+'<div class="demo-options">'+Object.entries(services).map(([v,n])=>action('service',n,v)).join('')+'</div>'}
   else if(stage===1){demo.innerHTML=bubble(t('Какой проект вас интересует?','What are you interested in?'))+bubble(services[chosen],true)+bubble(t('Подготовим демонстрационную заявку. Подтвердить?','Let’s prepare a sample request. Confirm?'))+action('submit',t('Подтвердить демо-заявку','Confirm sample request'))}
   else{demo.innerHTML=bubble(t('Заявка #DEMO создана в симуляции.','Request #DEMO created in the simulation.'))+'<div class="demo-record"><strong>'+t('✓ Принято (демо)','✓ Accepted (demo)')+'</strong><span>'+escapeHtml(services[chosen])+'</span><p>'+t('Реальный запрос не отправлен.','No real request was sent.')+'</p></div>'+action('restart',t('Новая демо-заявка','New sample request'))}
  }
  function mini(){
   const value=x=>en?'$'+(x/10).toFixed(0):format(x);
   demo.innerHTML='<div class="demo-panel"><div class="balance-display"><span>'+t('Демо-баланс','Demo balance')+'</span><strong>'+value(balance)+'</strong></div><div class="demo-row"><span>'+t('Подписка','Subscription')+'</span><b>'+(active?t('Активна (демо)','Active (demo)'):t('Не активна','Inactive'))+'</b></div><div class="demo-row"><span>'+t('Тариф','Plan')+'</span><b>'+value(500)+'</b></div>'+(active?'<div class="demo-record">'+t('✓ Демо-тариф активирован','✓ Demo plan activated')+'</div>':action('activate',t('Активировать демо-тариф','Activate demo plan')))+action('topup',t('Добавить демо-баланс','Add demo balance'))+(history.length?'<p>'+escapeHtml(history[history.length-1])+'</p>':'')+'</div>';
  }
  const steps=[t('Получена тестовая заявка','Sample request received'),t('Поля проверены','Fields validated'),t('Создана демо-запись CRM','Demo CRM record created'),t('Демо-уведомление сформировано','Demo notification prepared')];
  function automation(n=0,busy=false){demo.innerHTML='<div class="demo-pipeline">'+steps.map((s,i)=>'<div class="'+(i<n?'done':'')+'">'+(i<n?'✓ ':'○ ')+escapeHtml(s)+'</div>').join('')+'</div>'+(busy?'<p>'+t('Обработка примера…','Processing example…')+'</p>':action('run',n?t('Запустить снова','Run again'):t('Запустить сценарий','Run workflow')))}
  function reset(){
   runId++;chosen='';balance=2450;active=false;history=[];
   const s=scenarios[mode];brand.textContent=s[0];title.textContent=s[1];desc.textContent=s[2];
   if(mode==='bot')bot();else if(mode==='mini')mini();else automation();
  }
  $$('.demo-tab').forEach(el=>el.addEventListener('click',()=>{mode=el.dataset.demo;$$('.demo-tab').forEach(b=>{b.classList.toggle('active',b===el);b.setAttribute('aria-pressed',String(b===el))});reset()}));
  $('#demo-reset').addEventListener('click',reset);
  demo.addEventListener('click',e=>{
   const b=e.target.closest('button[data-action]');if(!b)return;
   const a=b.dataset.action;
   if(a==='service'){chosen=b.dataset.value;bot(1)}else if(a==='submit')bot(2);else if(a==='restart')reset();else if(a==='activate'&&!active&&balance>=500){balance-=500;active=true;history.push(t('Демо-списание: 500 ₽','Demo deduction: $50'));mini()}else if(a==='topup'){balance+=500;history.push(t('Демо-пополнение: 500 ₽','Demo top-up: $50'));mini()}else if(a==='run'){
    const id=++runId;
    if(reduced.matches){automation(4);return}
    automation(0,true);
    for(let i=1;i<=4;i++)setTimeout(()=>{if(id===runId&&mode==='automation')automation(i,i<4)},i*400);
   }
  });
  reset();
 }
 // Lightweight, actual 3D projection of an original exploded processor.
 // Canvas only; no external libraries, video, texture downloads, or WebGL requirement.
 const canvas=$('#core-canvas'),stage=$('#core-stage');
 if(!canvas||!stage)return;
 const ctx=canvas.getContext('2d',{alpha:true});
 if(!ctx)return;
 let w=0,h=0,scale=1,raf=0,visible=true,last=0,clock=0,px=0,py=0,tx=0,ty=0;
 const coarse=matchMedia('(pointer:coarse)').matches;
 let touchYaw=0,drag=null;
 const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
 const model=[];
 const addPoly=(pts,fill,stroke='#83cda75c',width=1,bias=0)=>model.push({kind:'poly',pts,fill,stroke,width,bias});
 const addLine=(pts,stroke,width=1,bias=.004)=>model.push({kind:'line',pts,stroke,width,bias});
 const p=(x,y,z)=>[x,y,z];
 const flat=(x1,z1,x2,z2,y,fill,stroke='transparent',bias=.012)=>addPoly([p(x1,y,z1),p(x2,y,z1),p(x2,y,z2),p(x1,y,z2)],fill,stroke,.55,bias);
 function plate(size,top,thick,bevel,colors,centerX=0,centerZ=0){
  const s=size/2,b=bevel,outline=[[-s+b,-s],[s-b,-s],[s,-s+b],[s,s-b],[s-b,s],[-s+b,s],[-s,s-b],[-s,-s+b]];
  const ring=y=>outline.map(([x,z])=>p(x+centerX,y,z+centerZ));
  const A=ring(top),B=ring(top-thick);
  addPoly(B,colors[2]||'#0d2920','#487d63a0',.7);
  for(let i=0;i<8;i++){let j=(i+1)%8;addPoly([A[i],A[j],B[j],B[i]],colors[1][i%colors[1].length],colors[3]||'#79be9460',.8)}
  addPoly(A,colors[0],colors[3]||'#a6e9b5b0',1.25);
  return A;
 }
 // Base board, raised layers and a machined central silicon die.
 plate(3.55,-1.03,.22,.21,['#183a2b',['#12291f','#0d2219','#224c36','#132d23'],'#0b1c15','#73b18c']);
 plate(3.32,-.96,.07,.18,['#28503a',['#19382a','#214936'],'#12251a','#8dc29a']);
 // gold board contacts and etched routes
 for(let side=0;side<4;side++){
  for(let i=-6;i<=6;i++){
   let x=i*.202,z=1.48;
   const rot=(a,b)=>{for(let k=0;k<side;k++)[a,b]=[-b,a];return [a,b]};
   const verts=[[x-.055,z-.14],[x+.055,z-.14],[x+.055,z+.08],[x-.055,z+.08]].map(([a,b])=>{const [u,v]=rot(a,b);return p(u,-.952,v)});
   addPoly(verts,i%3===0?'#d7e4a0':'#b0a96b','#f4e3a766',.4,.016);
   const paths=[[x,z-.14],[x,z-.28],[x*.75,z-.43],[x*.75,z-.62]].map(([a,b])=>{const [u,v]=rot(a,b);return p(u,-.944,v)});
   addLine(paths,i%4===0?'#9cf8b1':'#5e9f75',i%4===0?1.1:.6,.021);
  }
 }
 for(const x of [-1.43,1.43])for(const z of [-1.43,1.43]){
  flat(x-.09,z-.09,x+.09,z+.09,-.941,'#0b2418','#8cc59d');flat(x-.04,z-.04,x+.04,z+.04,-.934,'#8dd0a0');
 }
 plate(2.85,-.37,.19,.17,['#214939',['#183328','#0f251b','#285640','#1b3d2c'],'#0e241b','#8bd2a0']);
 plate(2.62,-.30,.075,.16,['#316148',['#23503a','#1a3829'],'#183a27','#b8e4ba']);
 for(let i=0;i<10;i++){
  const q=-1.02+i*.226;
  flat(q-.044,-1.27,q+.044,-1.00,-.289,'#b3c58b');
  flat(q-.044,1.00,q+.044,1.27,-.289,'#b3c58b');
  flat(-1.27,q-.044,-1.00,q+.044,-.289,'#b3c58b');
  flat(1.00,q-.044,1.27,q+.044,-.289,'#b3c58b');
  addLine([p(q,-.28,-1),p(q*.77,-.28,-.85),p(q*.77,-.28,-.66)],'#7fe5a9',.7,.025);
  addLine([p(q,-.28,1),p(q*.77,-.28,.85),p(q*.77,-.28,.66)],'#8dcd9a',.65,.025);
 }
 // Four standoffs / capacitors on exposed corners.
 for(const x of [-.94,.94])for(const z of [-.94,.94]){
  plate(.24,-.12,.17,.035,['#b6cfb0',['#5d886d','#426a53'],'#263e31','#a1bbaa'],x,z)
 }
 plate(2.03,.29,.26,.13,['#365f4d',['#2d4d40','#142d24','#527f66','#213d30'],'#192d22','#afe7b4']);
 plate(1.82,.38,.09,.105,['#72a98a',['#3b6b50','#2c4d39'],'#1e3227','#b8f5c5']);
 flat(-.7,-.7,.7,.7,.394,'#193d2d','#c2f6cc',.022);
 for(let i=-5;i<=5;i++){
  let q=i*.118;
  addLine([p(-.68,.405,q),p(-.48,.405,q),p(-.37,.405,q*.7)],'#62b884',.8,.025);
  addLine([p(.68,.405,q),p(.48,.405,q),p(.37,.405,q*.7)],'#62b884',.8,.025);
  addLine([p(q,.405,-.68),p(q,.405,-.48),p(q*.7,.405,-.37)],'#62b884',.8,.025);
  addLine([p(q,.405,.68),p(q,.405,.48),p(q*.7,.405,.37)],'#62b884',.8,.025);
 }
 // Floating top core, with green translucent edge and distinctive DEYWEX mark.
 plate(1.39,1.02,.29,.12,['#4a8f69',['#386c53','#214c37','#8fc59c','#3c7855'],'#1d4b34','#a7ffd1']);
 plate(1.22,1.085,.065,.09,['#1d4d35',['#4d976d','#245b3d'],'#2d6846','#a8f7bd']);
 flat(-.495,-.495,.495,.495,1.096,'#0d3120','#83d9a1',.032);
 // small metal inlay, not a font/texture
 for(const [x,a,b] of [[-.27,-.19,.18],[-.045,-.32,.29],[.18,-.13,.14]]){
  addPoly([p(x,1.109,a),p(x+.13,1.109,a-.055),p(x+.13,1.109,b-.055),p(x,1.109,b)],'#c0ffd2','#aaffc8',.8,.035);
 }
 // Border details
 for(let i=0;i<7;i++){
  const q=-.40+i*.133;
  flat(q-.023,-.54,q+.023,-.49,1.10,'#b7dfac','transparent',.04);
  flat(q-.023,.49,q+.023,.54,1.10,'#b7dfac','transparent',.04);
 }
 // Ambient orbit arcs are 3D polylines, not a simulated status indicator.
 const rings=[];
 for(let j=0;j<3;j++){
  const pts=[];
  for(let i=0;i<=64;i++){const a=i/64*Math.PI*2;const r=2.28+j*.21;pts.push(p(Math.cos(a)*r,-1.34-j*.015,Math.sin(a)*r))}
  rings.push(pts)
 }
 function resize(){
  const rect=stage.getBoundingClientRect();w=rect.width;h=rect.height;
  const dpr=Math.min(devicePixelRatio||1,1.7);canvas.width=Math.max(1,Math.round(w*dpr));canvas.height=Math.max(1,Math.round(h*dpr));
  ctx.setTransform(dpr,0,0,dpr,0,0);scale=Math.min(w,h)/6.35;draw(clock)
 }
 function draw(time){
  if(!w||!h)return;
  ctx.clearRect(0,0,w,h);
  const yaw=.68+Math.sin(time*.00065)*(coarse ? .24 : .13)+px*.26+touchYaw,pitch=.62+py*.13+(typeof scrollY==='number'&&!reduced.matches?Math.min(scrollY,650)*.00008:0);
  const cy=Math.cos(yaw),sy=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch),float=Math.sin(time*.00115)*.055;
  function proj([x,y,z]){y+=float;const X=x*cy-z*sy,Z=x*sy+z*cy,depth=y*sp+Z*cp;const f=8/(8-depth);return [w*.5+X*scale*f,h*.50+(-y*cp+Z*sp)*scale*f,depth]}
  function path(pts,close){ctx.beginPath();pts.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));if(close)ctx.closePath()}
  // Soft ground glow and subtle orbit guides.
  const glow=ctx.createRadialGradient(w/2,h*.57,10,w/2,h*.57,Math.min(w,h)*.47);glow.addColorStop(0,'#5aff9d22');glow.addColorStop(.58,'#49e68b0c');glow.addColorStop(1,'#48dd8700');ctx.fillStyle=glow;ctx.fillRect(0,0,w,h);
  rings.forEach((r,j)=>{path(r.map(proj),false);ctx.strokeStyle=['#a2e8b44d','#72bc9238','#70ad8b28'][j];ctx.lineWidth=j===0?1:.7;ctx.stroke()});
  const all=model.map(o=>{const pts=o.pts.map(proj);return {...o,projected:pts,depth:pts.reduce((a,b)=>a+b[2],0)/pts.length+(o.bias||0)}});
  // Top decals should remain above the surface on which they are etched, including at the far edge.
  // Sort by layer's surface depth for coplanar details, then bias.
  function layerDepth(o){
   const y=o.pts[0][1];if(o.pts.every(pt=>Math.abs(pt[1]-y)<.00001)){
    const match=[-1.03,-.96,-.37,-.30,.29,.38,1.02,1.085].find(v=>y>=v-.001&&y<v+.051);
    if(match!==undefined)return proj([0,match,0])[2]+(y-match)*sp+(o.bias||0);
   }
   return o.depth;
  }
  all.sort((a,b)=>layerDepth(a)-layerDepth(b));
  all.forEach(o=>{
   path(o.projected,o.kind==='poly');
   if(o.kind==='poly'){ctx.fillStyle=o.fill;ctx.fill()}
   if(o.stroke&&o.stroke!=='transparent'){ctx.lineWidth=o.width;ctx.strokeStyle=o.stroke;ctx.lineJoin='round';ctx.lineCap='round';ctx.stroke()}
  });
  for(let i=0;i<10;i++){
   const a=i/10*Math.PI*2+time*.00024,rad=2.5+.15*Math.sin(i*3),q=proj([Math.cos(a)*rad,-1.31+Math.sin(i*1.6)*.14,Math.sin(a)*rad]);const alpha=.45+.35*Math.sin(time*.001+i);
   ctx.beginPath();ctx.arc(q[0],q[1],1.2+(i%3)*.65,0,Math.PI*2);ctx.fillStyle='rgba(153,255,190,'+alpha+')';ctx.shadowColor='#9bffc8';ctx.shadowBlur=9;ctx.fill();ctx.shadowBlur=0;
  }
 }
 function loop(now){
  raf=0;if(!visible||document.hidden||reduced.matches)return;
  if(now-last>32){clock+=Math.min(60,now-last);last=now;px+=(tx-px)*.10;py+=(ty-py)*.10;draw(clock)}
  raf=requestAnimationFrame(loop);
 }
 function sync(){cancelAnimationFrame(raf);raf=0;if(visible&&!document.hidden&&!reduced.matches){last=performance.now();raf=requestAnimationFrame(loop)}else draw(clock)}
 // Horizontal drag rotates the core, while normal vertical scrolling and pinch-zoom remain native.
 function startDrag(id,x,y){drag={id,x,y,yaw:touchYaw,axis:null}}
 function moveDrag(id,x,y){
  if(!drag||drag.id!==id)return;
  const dx=x-drag.x,dy=y-drag.y;
  if(!drag.axis&&Math.max(Math.abs(dx),Math.abs(dy))>=6)drag.axis=Math.abs(dx)>Math.abs(dy)?'x':'y';
  if(drag.axis!=='x')return;
  touchYaw=clamp(drag.yaw+dx/Math.max(w,1)*1.5,-.85,.85);
  // Respect reduced motion: no autoplay, but intentional interaction is still responsive.
  if(reduced.matches||!raf)draw(clock);
 }
 function endDrag(id){if(drag&&drag.id===id)drag=null}
 if('PointerEvent' in window){
  stage.addEventListener('pointerdown',e=>{if(e.pointerType==='touch'&&e.isPrimary!==false){startDrag(e.pointerId,e.clientX,e.clientY);try{stage.setPointerCapture(e.pointerId)}catch{}}});
  stage.addEventListener('pointermove',e=>{
   if(e.pointerType==='touch'){moveDrag(e.pointerId,e.clientX,e.clientY);return}
   if(reduced.matches)return;
   const r=stage.getBoundingClientRect();tx=(e.clientX-r.left)/r.width*2-1;ty=(e.clientY-r.top)/r.height*2-1;
  });
  for(const name of ['pointerup','pointercancel','lostpointercapture'])stage.addEventListener(name,e=>endDrag(e.pointerId));
  stage.addEventListener('pointerleave',e=>{if(e.pointerType!=='touch'){tx=ty=0}});
 }else{
  // Older touch browsers: keep the vertical gesture native, horizontal updates only.
  stage.addEventListener('touchstart',e=>{if(e.touches.length===1){const f=e.touches[0];startDrag(f.identifier,f.clientX,f.clientY)}},{passive:true});
  stage.addEventListener('touchmove',e=>{if(e.touches.length===1){const f=e.touches[0];moveDrag(f.identifier,f.clientX,f.clientY)}},{passive:true});
  for(const name of ['touchend','touchcancel'])stage.addEventListener(name,e=>{for(const f of e.changedTouches)endDrag(f.identifier)},{passive:true});
 }
 if('ResizeObserver'in window)new ResizeObserver(resize).observe(stage);else addEventListener('resize',resize);
 if('IntersectionObserver'in window)new IntersectionObserver(e=>{visible=e[0].isIntersecting;sync()},{threshold:.03}).observe(stage);
 document.addEventListener('visibilitychange',sync);if(reduced.addEventListener)reduced.addEventListener('change',sync);
 resize();stage.classList.add('canvas-ready');sync();
})();
