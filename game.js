'use strict';
const cv=document.getElementById('c'),g=cv.getContext('2d'),$=i=>document.getElementById(i),W=960,H=540,R=Math.random,sg=Math.sign;
cv.width=W;cv.height=H;
const CH={
 kaito:{n:'KAITO',role:'Agile Duelist',c:'#38BDF8',spd:300,jmp:640,hp:100,s1:4},
 lyra:{n:'LYRA',role:'Ranged Zoner',c:'#C084FC',spd:260,jmp:600,hp:85,s1:3},
 zarek:{n:'ZAREK',role:'Heavy Tank',c:'#FBBF24',spd:210,jmp:560,hp:150,s1:3},
 nyx:{n:'NYX',role:'Shadow Assassin',c:'#F43F5E',spd:350,jmp:660,hp:90,s1:3}};
const PL=[{x:250,y:400,w:460},{x:30,y:300,w:200},{x:730,y:300,w:200},{x:380,y:215,w:200}];
const PC={blade:'#38BDF8',orb:'#C084FC',bolt:'#C084FC'};
let sel='kaito',mode=0,sock=null,net=0,me,foe,proj=[],rproj=[],parts=[],fxs=[],hs=0,shake=0,score=[0,0],over=null,ot=0,T=0,tk=0,pressed={};
const keys={},KM={ArrowLeft:'l',KeyA:'l',ArrowRight:'r',KeyD:'r',ArrowUp:'u',KeyW:'u',Space:'u',ArrowDown:'dn',KeyS:'dn',KeyJ:'a',KeyK:'s',KeyL:'d',ShiftLeft:'d',KeyU:'x',KeyI:'x'};
addEventListener('keydown',e=>{const k=KM[e.code];if(!k||e.target.tagName==='INPUT')return;e.preventDefault();if(!keys[k])pressed[k]=1;keys[k]=1});
addEventListener('keyup',e=>{const k=KM[e.code];if(k)keys[k]=0});
document.querySelectorAll('[data-k]').forEach(b=>{const k=b.dataset.k;
 b.addEventListener('pointerdown',e=>{e.preventDefault();b.setPointerCapture(e.pointerId);if(!keys[k])pressed[k]=1;keys[k]=1});
 ['pointerup','pointercancel'].forEach(v=>b.addEventListener(v,()=>keys[k]=0))});

const mk=(ch,x,remote)=>({ch,x,y:-60,px:x,py:-60,nx:x,ny:-60,vx:0,vy:0,f:1,hp:CH[ch].hp,g:0,j:2,gr:0,fu:1.6,cd:{a:0,s:0,d:0},dT:0,stun:0,inv:0,sh:0,shT:0,cb:0,cbT:0,at:0,ult:null,dead:0,remote,sx:x,gh:[],droT:0,drT:1,dash:0,cl:0,hd:0});

/* ---------- effects ---------- */
function burst(x,y,c,n=10,s=260){for(let i=0;i<n;i++){const a=R()*6.28,v=s*(.3+R()*.7);parts.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,l:.5,m:.5,c,s:2+R()*3})}}
function addFx(o){o.l=o.m=o.m||.3;fxs.push(o)}
function emit(o){if(net)sock.emit('m',{t:'fx',o:{...o}});addFx(o)}

/* ---------- combat ---------- */
function hurt(t,h,a){
 if(t.dead>0||t.inv>0)return;
 a.g=Math.min(100,a.g+h.d*1.6);hs=Math.max(hs,.05);shake=Math.max(shake,Math.min(14,h.d/2.5));
 burst(t.x,t.y-34,CH[a.ch].c,8);
 if(t.remote)sock.emit('m',{t:'hit',h});else recv(t,h);
}
function recv(t,h){
 if(t.dead>0||t.inv>0||t.ult)return;
 let d=h.d,kx=h.kx,blk=0;
 if(t.sh>0&&!h.pierce&&sg(h.ax-t.x)===t.f){d*=.1;kx*=.2;blk=1;burst(t.x+t.f*26,t.y-34,'#FBBF24',8)}
 t.hp-=d;t.g=Math.min(100,t.g+d*.8);t.vx=kx;t.vy=h.ky;t.stun=blk?0:Math.max(h.st||0,.18);t.inv=.08;
 hs=Math.max(hs,.06);shake=Math.max(shake,Math.min(14,d/2.5));
 if(t.hp<=0)ko(t);
}
function ko(t){
 t.hp=0;t.dead=2;t.ult=null;t.cl=0;burst(t.x,t.y-30,CH[t.ch].c,40,500);shake=18;hs=.15;
 if(t===me){score[1]++;if(net)sock.emit('m',{t:'ko'})}else score[0]++;
 chk();
}
function chk(){if(score[0]>=3)over='VICTORY';else if(score[1]>=3)over='DEFEAT'}
function melee(p,w,d,kx,ky,st){
 const t=p.foe;if(t.dead>0)return 0;
 const x0=p.f>0?p.x:p.x-w;
 if(t.x+18>x0&&t.x-18<x0+w&&Math.abs(t.y-p.y)<70){hurt(t,{d,kx:p.f*kx,ky,st,ax:p.x},p);return 1}
 return 0;
}
function attack(p){
 const c=p.cd,col=CH[p.ch].c,x=p.x+p.f*30,y=p.y-36;p.at=.25;
 if(p.ch==='kaito'){const n=p.cb=p.cb%3+1,big=n===3;p.cbT=.7;c.a=big?.5:.25;emit({k:'arc',x,y,f:p.f,c:col,m:.2,s:big?1.4:1});melee(p,86,big?11:6,big?420:150,big?-320:-80,0)}
 else if(p.ch==='nyx'){p.cb=p.cb%2+1;p.cbT=.5;c.a=.16;emit({k:'arc',x,y,f:p.f,c:col,m:.15,s:.8});melee(p,62,5,130,-60,0)}
 else if(p.ch==='zarek'){c.a=.55;emit({k:'arc',x,y,f:p.f,c:col,m:.25,s:1.5});melee(p,90,13,480,-280,.25)}
 else{c.a=.36;proj.push({o:p,x,y,vx:p.f*640,vy:0,t:'bolt',d:4,l:1.3,r:7,kx:80})}
}
function skill(p,i,dt){
 const c=p.cd,col=CH[p.ch].c;
 if(p.ch==='zarek'){ // hold to raise the golden shield (max 2s, then cooldown)
  if(i.s&&c.s<=0){p.sh=.1;p.shT+=dt;if(p.shT>2){c.s=3;p.shT=0}}else p.shT=Math.max(0,p.shT-dt*.6);
  return;
 }
 if(!i.s||c.s>0)return;
 const t=p.foe;
 if(p.ch==='kaito'){c.s=CH.kaito.s1;p.at=.25;for(let k=-1;k<2;k++)proj.push({o:p,x:p.x+p.f*30,y:p.y-38+k*16,vx:p.f*680,vy:k*30,t:'blade',d:4,l:1.1,r:8,st:.8,kx:0})}
 else if(p.ch==='lyra'){c.s=CH.lyra.s1;p.at=.25;proj.push({o:p,x:p.x+p.f*24,y:p.y-40,vx:p.f*330,vy:-120,t:'orb',d:11,l:3,r:12,hm:1,kx:200})}
 else if(p.ch==='nyx'&&t.dead<=0){ // Shadow Blink: pixel-teleport behind the enemy
  c.s=CH.nyx.s1;burst(p.x,p.y-30,col,20,300);
  p.x=Math.max(30,Math.min(930,t.x-t.f*55));p.y=t.y;p.px=p.x;p.py=p.y;p.f=sg(t.x-p.x)||1;p.vx=p.vy=0;p.inv=.25;
  burst(p.x,p.y-30,col,20,300);melee(p,70,8,260,-150,.2);
 }
}

/* ---------- ultimates ---------- */
function startUlt(p){p.g=0;p.ult={t:0,s:0,n:0};p.cl=p.ch==='nyx'?1:0;shake=10;emit({k:'ring',x:p.x,y:p.y-34,c:CH[p.ch].c,m:.5})}
function endUlt(p){p.ult=null;p.cl=0;p.vx=0;p.vy=0}
function ult(p,dt){
 const u=p.ult,t=p.foe,col=CH[p.ch].c;u.t+=dt;p.inv=.1;
 if(t.dead>0)return endUlt(p);
 if(p.ch==='kaito'){ // Astral Slash: pin with blades, then dash through
  if(u.t<.5){p.vx=p.vy=0;if(!u.s){u.s=1;u.d=sg(t.x-p.x)||p.f;p.f=u.d;hurt(t,{d:4,kx:0,ky:0,st:1.2,ax:p.x,pierce:1},p);emit({k:'ring',x:t.x,y:t.y-34,c:col,m:.6})}}
  else if(u.t<.85){
   if(u.s<2){u.s=2;p.x=Math.max(-40,Math.min(1000,t.x-u.d*380));p.y=t.y;p.px=p.x;p.py=p.y}
   p.vx=u.d*1900;p.vy=0;p.dash=1;
   if(!u.h&&Math.abs(p.x-t.x)<70){u.h=1;emit({k:'sl',x:t.x,y:t.y-34,a:-.4,c:col,m:.3});hurt(t,{d:40,kx:u.d*600,ky:-350,st:.5,ax:p.x,pierce:1},p)}
  }else endUlt(p);
 }else if(p.ch==='lyra'){ // Plasma Nova: drones merge into one big beam
  p.vx=p.vy=0;
  if(u.t<.5){if(!u.s){u.s=1;emit({k:'ring',x:p.x,y:p.y-60,c:col,m:.5})}}
  else if(u.t<1.7){
   if(u.s<2){u.s=2;emit({k:'beam',x:p.x+p.f*20,y:p.y-42,f:p.f,c:col,m:1.2})}
   u.n-=dt;if(u.n<=0){u.n=.12;if((t.x-p.x)*p.f>0&&Math.abs(t.y-32-(p.y-42))<50)hurt(t,{d:7,kx:p.f*180,ky:-100,st:.15,ax:p.x,pierce:1},p)}
  }else endUlt(p);
 }else if(p.ch==='zarek'){ // Meteor Impact: rocket off-screen, track, slam
  if(u.s<1){u.s=1}
  if(u.s===1){p.vy=-1700;p.vx=0;if(u.t>.45)u.s=2}
  else if(u.s===2){p.y=-220;p.vy=0;p.vx=(t.x-p.x)*8;if(u.t>.95){u.s=3;p.vx=0;p.vy=2400}}
  else{
   p.vy=2400;p.vx=0;
   if((p.gr&&u.t>1)||u.t>3){
    emit({k:'shock',x:p.x,y:p.y,c:col,m:.5});shake=24;hs=.12;
    if(Math.abs(t.x-p.x)<260&&Math.abs(t.y-p.y)<140)hurt(t,{d:45,kx:(sg(t.x-p.x)||1)*700,ky:-650,st:.6,ax:p.x,pierce:1},p);
    endUlt(p);
   }
  }
 }else{ // Crimson Eclipse: vanish, then 7 slashes from random angles
  p.vx=p.vy=0;
  if(u.t>.3){
   u.n-=dt;
   if(u.n<=0&&u.s<7){
    u.n=.13;u.s++;const a=R()*6.28,last=u.s===7;
    p.x=t.x+Math.cos(a)*85;p.y=Math.min(t.y,t.y-34+Math.sin(a)*55);p.px=p.x;p.py=p.y;p.f=sg(t.x-p.x)||1;
    emit({k:'sl',x:t.x,y:t.y-34,a,c:col,m:.25});burst(p.x,p.y-30,col,8,200);
    hurt(t,{d:last?16:6,kx:p.f*(last?500:60),ky:last?-400:-40,st:.3,ax:p.x,pierce:1},p);
   }
   if(u.s>=7){u.e=(u.e||0)+dt;if(u.e>.3)endUlt(p)}
  }
 }
}

/* ---------- simulation ---------- */
function respawn(p){p.hp=CH[p.ch].hp;p.x=p.sx;p.y=-60;p.px=p.x;p.py=-60;p.vx=p.vy=0;p.inv=1.6;p.stun=0;p.dT=0;p.sh=0;p.cd.a=p.cd.s=p.cd.d=0}
function step(p,i,dt){
 const C=CH[p.ch],c=p.cd;
 for(const k in c)c[k]=Math.max(0,c[k]-dt);
 p.stun=Math.max(0,p.stun-dt);p.inv=Math.max(0,p.inv-dt);p.at=Math.max(0,p.at-dt);p.sh=Math.max(0,p.sh-dt);p.droT-=dt;p.cbT-=dt;if(p.cbT<0)p.cb=0;
 if(p.dead>0){p.dead-=dt;if(p.dead<=0&&!over)respawn(p);return}
 p.dash=0;let gv=1800;
 if(p.ult){ult(p,dt);gv=0}
 else if(p.dT>0){p.dT-=dt;gv=0;p.dash=1;p.vy=0;if(p.ch==='zarek'&&!p.hd&&melee(p,60,15,500,-250,.3))p.hd=1}
 else if(p.stun<=0){
  const dir=(i.r?1:0)-(i.l?1:0),sp=C.spd*(p.sh>0?.35:1);
  p.vx+=(dir*sp-p.vx)*Math.min(1,dt*(p.gr?14:7));
  if(dir)p.f=dir;else if(i.fc)p.f=i.fc;
  if(i.dn&&p.gr)p.droT=.22;
  if(!p.gr&&p.j>1)p.j=1;
  if(i.u&&p.j>0){p.vy=-C.jmp*(p.j<2?.9:1);p.j--;burst(p.x,p.y,C.c,8,150)}
  if(p.ch==='lyra'){ // hover with jetpack while holding jump
   if(p.gr)p.fu=1.6;
   else if(i.uh&&p.vy>60&&p.fu>0){p.vy=60;p.fu-=dt;if(R()<.5)burst(p.x,p.y,C.c,1,80)}
  }
  if(i.d&&c.d<=0){p.dT=.16;c.d=1.1;p.hd=0;p.vx=p.f*(p.ch==='zarek'?820:950);burst(p.x,p.y-30,C.c,10,200)}
  if(i.a&&c.a<=0)attack(p);
  skill(p,i,dt);
  if(i.x&&p.g>=100)startUlt(p);
 }else p.vx*=p.gr?.88:.995;
 if(p.ch==='lyra'&&!p.ult){ // auto-firing drones
  p.drT-=dt;const t=p.foe;
  if(p.drT<=0&&t.dead<=0&&Math.hypot(t.x-p.x,t.y-p.y)<520){p.drT=1.1;const a=Math.atan2(t.y-34-(p.y-50),t.x-p.x);proj.push({o:p,x:p.x,y:p.y-50,vx:Math.cos(a)*520,vy:Math.sin(a)*520,t:'bolt',d:3,l:1.2,r:6,kx:60})}
 }
 p.vy+=gv*dt;if(!p.ult)p.vy=Math.min(p.vy,1100);
 p.px=p.x;p.py=p.y;p.x+=p.vx*dt;p.y+=p.vy*dt;p.gr=0;
 if(p.vy>=0&&p.droT<=0)for(const l of PL)if(p.x>l.x-8&&p.x<l.x+l.w+8&&p.py<=l.y+1&&p.y>=l.y){p.y=l.y;p.vy=0;p.gr=1;p.j=2;break}
 if(p.y>700||p.x<-120||p.x>1080)ko(p);
}
function updProj(dt){
 for(let n=proj.length;n--;){
  const q=proj[n],tg=q.rv?q.o:q.o.foe;q.l-=dt;
  if(q.hm&&!q.rv&&tg.dead<=0){const dx=tg.x-q.x,dy=tg.y-34-q.y,m=Math.hypot(dx,dy)||1;q.vx+=(dx/m*430-q.vx)*dt*3.5;q.vy+=(dy/m*430-q.vy)*dt*3.5}
  q.x+=q.vx*dt;q.y+=q.vy*dt;
  let rm=q.l<=0||q.x<-60||q.x>1020||q.y<-120||q.y>650;
  if(!rm&&tg.dead<=0&&Math.abs(q.x-tg.x)<q.r+18&&q.y>tg.y-68&&q.y<tg.y+4){
   if(!q.rv&&tg.sh>0&&sg(q.x-tg.x)===tg.f){q.rv=1;q.vx*=-1.3;q.vy*=-1.3;q.hm=0;burst(q.x,q.y,'#FBBF24',8);hs=Math.max(hs,.04)} // shield reflect
   else{hurt(tg,{d:q.d,kx:sg(q.vx)*(q.kx??150),ky:q.st?0:-100,st:q.st||0,ax:q.x-sg(q.vx)*20},q.rv?tg.foe:q.o);rm=1}
  }
  if(rm)proj.splice(n,1);
 }
}

/* ---------- bot ---------- */
function ai(p,dt){
 const t=p.foe,dx=t.x-p.x,ad=Math.abs(dx),i={fc:sg(dx)||1},ly=p.ch==='lyra',want=ly?260:70;
 const need=p.y>360&&(p.x<240||p.x>720);
 const dir=need?sg(480-p.x):(ad>want+40?sg(dx):(ly&&ad<want-60?-sg(dx):0));
 i.l=dir<0;i.r=dir>0;
 i.u=(need&&p.vy>0&&p.j>0&&R()<.15)||(p.gr&&(t.y<p.y-90||R()<.006));i.uh=need;
 i.a=t.dead<=0&&ad<(ly?600:90)&&R()<.5;
 i.s=p.ch==='zarek'?proj.some(q=>q.o===t&&Math.abs(q.x-p.x)<260):(R()<.02&&ad<500);
 i.d=R()<.008;i.x=p.g>=100&&ad<450;
 return i;
}

/* ---------- main loop ---------- */
const inp=()=>({l:keys.l,r:keys.r,dn:keys.dn,a:keys.a,s:keys.s,uh:keys.u,u:pressed.u,d:pressed.d,x:keys.x});
function tick(dt){
 T+=dt;if(!mode)return;
 if(hs>0){hs-=dt;return}
 tk++;
 if(!over){
  step(me,inp(),dt);
  if(net){foe.x+=(foe.nx-foe.x)*.45;foe.y+=(foe.ny-foe.y)*.45;foe.at=Math.max(0,foe.at-dt)}else step(foe,ai(foe,dt),dt);
  updProj(dt);
 }else if(!ot)ot=setTimeout(()=>{ot=0;toMenu(over==='VICTORY'?'You won! Pick a fighter and go again.':'Defeated. Pick a fighter and go again.')},2600);
 for(const p of [me,foe]){if(p.dash&&tk%2===0)p.gh.push({x:p.x,y:p.y,l:.3});for(const o of p.gh)o.l-=dt;p.gh=p.gh.filter(o=>o.l>0)}
 for(const q of parts){q.l-=dt;q.x+=q.vx*dt;q.y+=q.vy*dt;q.vy+=500*dt;q.vx*=.98}
 parts=parts.filter(q=>q.l>0);for(const f of fxs)f.l-=dt;fxs=fxs.filter(f=>f.l>0);
 if(net&&tk%2===0)sock.emit('m',{t:'s',s:{x:me.x|0,y:me.y|0,f:me.f,hp:me.hp,g:me.g|0,sh:me.sh>0?1:0,dh:me.dash,at:me.at>0?1:0,dd:me.dead>0?1:0,cl:me.cl,iv:me.inv>0?1:0,gr:me.gr,vx:me.vx|0},pr:proj.map(q=>[q.x|0,q.y|0,q.t,q.rv?1:0,sg(q.vx)])});
 pressed={};
}
let last=performance.now(),acc=0;
function loop(now){acc+=Math.min(.1,(now-last)/1000);last=now;while(acc>=1/60){tick(1/60);acc-=1/60}render();requestAnimationFrame(loop)}

/* ---------- rendering ---------- */
function bg(){
 const gr=g.createLinearGradient(0,0,0,H);gr.addColorStop(0,'#0a0f2c');gr.addColorStop(.6,'#3b1d6e');gr.addColorStop(1,'#be4a7a');g.fillStyle=gr;g.fillRect(0,0,W,H);
 g.fillStyle='#fff';for(let i=0;i<50;i++){g.globalAlpha=.3+.4*Math.abs(Math.sin(T*.8+i));g.fillRect((i*197)%W,(i*83)%300,2,2)}g.globalAlpha=1;
 g.fillStyle='#e0e7ff';g.beginPath();g.arc(740,110,46,0,7);g.fill();
 g.strokeStyle='rgba(165,180,252,.5)';g.lineWidth=3;g.beginPath();g.ellipse(740,110,90,20,-.4,0,7);g.stroke();
 g.fillStyle='rgba(20,15,60,.6)';for(let i=0;i<4;i++){const x=i*260+60,y=450+Math.sin(T*.5+i)*8;g.beginPath();g.moveTo(x,y);g.lineTo(x+120,y);g.lineTo(x+60,y+50);g.fill()}
 for(const l of PL){
  g.fillStyle='#1e1b4b';g.beginPath();g.moveTo(l.x,l.y);g.lineTo(l.x+l.w,l.y);g.lineTo(l.x+l.w*.78,l.y+38);g.lineTo(l.x+l.w*.5,l.y+100);g.lineTo(l.x+l.w*.22,l.y+38);g.fill();
  g.fillStyle='#67e8f9';g.shadowColor='#67e8f9';g.shadowBlur=10;g.fillRect(l.x,l.y-3,l.w,5);g.shadowBlur=0;
 }
}
function drawP(p){
 if(p.dead>0)return;
 const C=CH[p.ch],col=C.c,z=p.ch==='zarek'?1.22:1;
 for(const o of p.gh){g.globalAlpha=Math.min(.5,o.l*1.4);g.fillStyle=col;g.fillRect(o.x-14*z,o.y-62*z,28*z,62*z)}
 g.save();g.translate(p.x,p.y);g.scale(p.f*z,z);
 const ba=p.cl?.1+.12*Math.abs(Math.sin(T*30)):(p.inv>0&&(T*24|0)%2?.45:1);g.globalAlpha=ba;
 const sw=Math.abs(p.vx)>40&&p.gr?Math.sin(T*18)*5:0,dk=p.ch==='zarek'?'#374151':'#0f172a';
 const wp=(len,w,c,o=0)=>{const a=(p.at>0?-1.3+(1-p.at/.25)*2.6:.7)+o;g.save();g.translate(10,-38);g.rotate(a);g.strokeStyle=c;g.lineWidth=w;g.shadowColor=c;g.shadowBlur=10;g.beginPath();g.moveTo(0,0);g.lineTo(len,0);g.stroke();g.restore()};
 g.fillStyle=dk;g.fillRect(-9+sw,-26,8,26);g.fillRect(1-sw,-26,8,26);
 g.fillStyle=p.ch==='lyra'?'#1e1b3a':dk;g.fillRect(-12,-52,24,28);
 g.shadowColor=col;g.shadowBlur=12;g.fillStyle=col;g.fillRect(-12,-40,24,3);g.shadowBlur=0;
 g.fillStyle='#f1d3b3';g.beginPath();g.arc(0,-60,9,0,7);g.fill();
 if(p.ch==='kaito'){
  g.fillStyle='#020617';g.beginPath();g.arc(0,-62,10,3.14,6.28);g.fill();
  g.shadowBlur=8;g.fillStyle=col;g.fillRect(2,-62,8,3);wp(46,4,col);
  for(let k=0;k<4;k++){const a=T*3+k*1.57;g.save();g.translate(Math.cos(a)*36,-36+Math.sin(a)*14);g.rotate(a);g.fillStyle=col;g.fillRect(-7,-2,14,4);g.restore()}
 }else if(p.ch==='lyra'){
  g.fillStyle='#e5e7eb';g.fillRect(-10,-70,20,8);g.fillRect(-13,-64,6,28);
  g.fillStyle='#6d28d9';g.fillRect(-19,-50,7,22);
  if(!p.gr){g.fillStyle=col;g.fillRect(-18,-28,5,6+R()*8)}
  g.shadowColor=col;g.shadowBlur=12;g.fillStyle=col;g.beginPath();g.arc(14,-36,6,0,7);g.fill();
  for(let k=0;k<3;k++){const a=T*2.5+k*2.09;g.beginPath();g.arc(Math.cos(a)*40,-40+Math.sin(a)*16,5,0,7);g.fill()}
 }else if(p.ch==='zarek'){
  g.fillStyle='#ea580c';g.fillRect(-15,-52,30,10);
  g.fillStyle='#4b5563';g.fillRect(-9,-70,18,12);
  g.shadowColor='#fb923c';g.shadowBlur=10;g.fillStyle='#fb923c';g.fillRect(1,-64,9,3);
  const hx=(cx,cy,r)=>{g.beginPath();for(let k=0;k<6;k++){const a=k*1.047;g.lineTo(cx+Math.cos(a)*r,cy+Math.sin(a)*r)}g.closePath()};
  g.strokeStyle=col;g.fillStyle='rgba(251,191,36,.28)';g.shadowColor=col;g.shadowBlur=14;g.lineWidth=3;
  hx(16,-38,p.sh>0?32:11);if(p.sh>0)g.fill();g.stroke();
  g.fillStyle='#ea580c';g.beginPath();g.arc(p.dash?26:-14,-34,p.dash?9:7,0,7);g.fill();
  if(p.dash){g.fillStyle=col;g.fillRect(2,-37,14,6)}
 }else{
  g.fillStyle='#111827';g.fillRect(-9,-58,18,6);g.fillRect(-9,-71,18,8);
  g.shadowColor=col;g.shadowBlur=8;g.fillStyle=col;g.fillRect(1,-63,3,2);g.fillRect(6,-63,3,2);
  wp(30,3,col);wp(30,3,col,-.6);
  for(let k=0;k<9;k++){g.globalAlpha=ba*(1-k/9)*.9;g.fillStyle=col;g.fillRect(-10-k*6,-52+Math.sin(T*9+k)*4,6-k*.4,6-k*.4)}
 }
 g.restore();g.globalAlpha=1;
}
function drawProj(x,y,t,rv,d){
 g.save();g.translate(x,y);g.shadowColor=g.fillStyle=PC[t];g.shadowBlur=12;
 if(t==='blade'){g.scale(d||1,1);g.beginPath();g.moveTo(-10,0);g.lineTo(0,-4);g.lineTo(12,0);g.lineTo(0,4);g.fill()}
 else{const r=t==='orb'?12:6;g.beginPath();g.arc(0,0,r,0,7);g.fill();g.fillStyle='#fff';g.beginPath();g.arc(0,0,r*.45,0,7);g.fill()}
 if(rv){g.strokeStyle='#FBBF24';g.lineWidth=2;g.beginPath();g.arc(0,0,16,0,7);g.stroke()}
 g.restore();
}
function drawFx(){
 for(const f of fxs){
  const a=f.l/f.m,p=1-a;g.save();g.globalAlpha=Math.min(1,a*1.5);g.strokeStyle=g.fillStyle=f.c;g.shadowColor=f.c;g.shadowBlur=14;
  if(f.k==='arc'){g.translate(f.x,f.y);g.scale(f.f*(f.s||1),f.s||1);g.lineWidth=7*a+2;g.beginPath();g.arc(-20,0,56,-1.1,1.1);g.stroke()}
  else if(f.k==='ring'){g.lineWidth=5*a;g.beginPath();g.arc(f.x,f.y,20+p*90,0,7);g.stroke()}
  else if(f.k==='shock'){g.lineWidth=12*a;g.beginPath();g.ellipse(f.x,f.y,30+p*260,10+p*30,0,0,7);g.stroke()}
  else if(f.k==='sl'){g.translate(f.x,f.y);g.rotate(f.a);g.lineWidth=5;g.beginPath();g.moveTo(-70,0);g.lineTo(70,0);g.stroke()}
  else if(f.k==='beam'){const h=(60+8*Math.sin(T*50))*Math.min(1,a*3,p*8+.2);g.fillRect(f.x,f.y-h/2,f.f*1100,h);g.fillStyle='#fff';g.fillRect(f.x,f.y-h/5,f.f*1100,h*.4)}
  g.restore();
 }
}
function hud(){
 for(const [p,x,d] of [[me,30,1],[foe,W-30,-1]]){
  const C=CH[p.ch],hp=Math.max(0,p.hp/C.hp);
  g.save();g.translate(x,30);g.scale(d,1);g.transform(1,0,-.35,1,0,0);
  g.fillStyle='rgba(0,0,0,.55)';g.fillRect(0,0,380,22);g.fillStyle=hp>.3?C.c:'#ef4444';g.fillRect(0,0,380*hp,22);
  g.fillStyle='rgba(0,0,0,.55)';g.fillRect(0,26,300,10);g.fillStyle=p.g>=100?'#fff':'#fbbf24';g.fillRect(0,26,300*Math.min(1,p.g/100),10);
  g.restore();
  g.fillStyle='#fff';g.font='italic 800 16px "Trebuchet MS",sans-serif';g.textAlign=d>0?'left':'right';g.fillText(C.n+(p===me?' (you)':''),x,24);
 }
 for(let k=0;k<3;k++){for(const [s,dx] of [[score[0],-1],[score[1],1]]){g.beginPath();g.arc(W/2+dx*(24+k*20),42,7,0,7);g.fillStyle=k<s?'#fde68a':'rgba(255,255,255,.2)';g.fill()}}
 const ic=(x,l,cd,mx,rdy)=>{const y=84;g.beginPath();g.arc(x,y,17,0,7);g.fillStyle='rgba(0,0,0,.6)';g.fill();
  if(cd>0){g.beginPath();g.moveTo(x,y);g.arc(x,y,17,-1.57,-1.57+6.28*cd/mx);g.fillStyle='rgba(255,255,255,.35)';g.fill()}
  g.lineWidth=2;g.strokeStyle=rdy?CH[me.ch].c:'#64748b';g.beginPath();g.arc(x,y,17,0,7);g.stroke();
  g.fillStyle='#fff';g.font='bold 12px sans-serif';g.textAlign='center';g.fillText(l,x,y+4)};
 ic(50,'J',me.cd.a,.5,me.cd.a<=0);ic(94,'K',me.cd.s,CH[me.ch].s1,me.cd.s<=0);ic(138,'L',me.cd.d,1.1,me.cd.d<=0);ic(182,'U',100-me.g,100,me.g>=100);
 g.textAlign='center';
 if(over){g.fillStyle='#fff';g.shadowColor=over==='VICTORY'?'#fde68a':'#f43f5e';g.shadowBlur=30;g.font='italic 900 84px "Arial Black",sans-serif';g.fillText(over,W/2,H/2);g.shadowBlur=0}
 else if(me.dead>0||foe.dead>0){g.fillStyle='#fff';g.shadowColor='#f43f5e';g.shadowBlur=20;g.font='italic 900 64px "Arial Black",sans-serif';g.fillText('K.O.',W/2,H/2-30);g.shadowBlur=0}
}
function render(){
 g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,W,H);
 g.save();if(shake>.3)g.translate((R()-.5)*shake,(R()-.5)*shake);shake*=.86;
 bg();
 if(mode){
  drawP(foe);drawP(me);
  for(const q of proj)drawProj(q.x,q.y,q.t,q.rv,sg(q.vx));
  if(net)for(const q of rproj)drawProj(q[0],q[1],q[2],q[3],q[4]);
  drawFx();
  for(const q of parts){g.globalAlpha=q.l/q.m;g.fillStyle=q.c;g.fillRect(q.x,q.y,q.s,q.s)}g.globalAlpha=1;
 }
 g.restore();
 if(mode)hud();
}

/* ---------- menu & networking ---------- */
const cards=$('chars');
for(const k in CH){const C=CH[k],b=document.createElement('button');b.className='card'+(k===sel?' on':'');b.style.setProperty('--c',C.c);b.innerHTML=`<b>${C.n}</b><span>${C.role}</span>`;
 b.onclick=()=>{sel=k;cards.querySelectorAll('.card').forEach(x=>x.classList.remove('on'));b.classList.add('on')};cards.appendChild(b)}
function begin(opp,sl){
 mode=1;over=null;score=[0,0];proj=[];rproj=[];parts=[];fxs=[];hs=0;
 const a=sl?630:330,b=sl?330:630;
 me=mk(sel,a,0);foe=mk(opp,b,net);me.foe=foe;foe.foe=me;me.f=a<b?1:-1;foe.f=-me.f;
 $('menu').style.display='none';
}
function toMenu(msg){
 clearTimeout(ot);ot=0;mode=0;net=0;over=null;if(sock)sock.emit('leave');
 $('menu').style.display='flex';$('msg').textContent=msg||'';
}
function conn(){
 if(typeof io==='undefined'){$('msg').textContent='Online play needs the server: run "npm start" and open http://localhost:3000';return 0}
 if(!sock){
  sock=io();
  sock.on('start',d=>{net=1;begin(d.opp,d.slot)});
  sock.on('left',()=>{if(mode)toMenu('Opponent left the room.');else $('msg').textContent='Opponent left the room.'});
  sock.on('m',d=>{
   if(!mode||!net)return;
   if(d.t==='s'){const s=d.s;foe.nx=s.x;foe.ny=s.y;Object.assign(foe,{f:s.f,hp:s.hp,g:s.g,sh:s.sh,dash:s.dh,at:s.at?.25:0,dead:s.dd,cl:s.cl,inv:s.iv,gr:s.gr,vx:s.vx});
    if(!foe.got){foe.got=1;foe.x=foe.nx;foe.y=foe.ny}rproj=d.pr}
   else if(d.t==='hit')recv(me,d.h);
   else if(d.t==='ko'){score[0]++;chk()}
   else if(d.t==='fx')addFx(d.o);
  });
 }
 return sock;
}
$('bot').onclick=()=>{net=0;const o=Object.keys(CH).filter(k=>k!==sel);begin(o[R()*3|0],0)};
$('mk').onclick=()=>{if(conn())sock.emit('create',sel,c=>$('msg').textContent='Room code: '+c+'. Waiting for an opponent to join...')};
$('jn').onclick=()=>{
 const c=$('code').value.trim().toUpperCase();
 if(c.length!==4)return $('msg').textContent='Enter the 4-letter room code.';
 if(conn())sock.emit('join',c,sel,r=>{if(r.err)$('msg').textContent=r.err});
};
requestAnimationFrame(loop);
