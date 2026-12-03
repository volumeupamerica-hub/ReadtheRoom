/* =====================================================================
   PIXEL RENDERER (ported from reference/character-template.html)
   One offscreen WebGL canvas renders the 180×100 scene; visible 2D
   canvases copy it at a whole-number scale with nearest-neighbour.
   ===================================================================== */
const RTR=(function(){
/* ---------- character sheets ---------- */
const CHARACTERS={
 maya:{
  name:'Maya', scene:'coffee',
  skin:'#c78a60', hair:{style:'bob', color:'#3b2519'}, eyes:'#5a3a24', lips:'#b05c4a', blush:'#d9705e',
  face:'oval', top:{style:'crew', color:'#3f6f8f'},
  details:['pencilBehindEar','hoopRight','bagStrap','eggPin'],
  accent:['#211e24','#3a3640','#5c5864'],
  moodOverrides:{0:{gaze:[-1,1],headDy:1}}
 },
 june:{
  name:'June', scene:'bookstore',
  skin:'#efc6a2', hair:{style:'bun', color:'#8b4a26'}, eyes:'#56785a', lips:'#c47262', blush:'#e48a7a',
  face:'round', top:{style:'sweater', color:'#6b8f4e'},
  details:['glasses','freckles'],
  accent:['#2b211d','#4a3a32','#6a564a'],
  moodOverrides:{0:{gaze:[-1,0]},2:{gaze:[0,1]},3:{eyes:'warm'}},
  reactionOverrides:{amused:{gaze:[0,1],blush:1}}
 },
 sam:{
  name:'Sam', scene:'wedding',
  skin:'#8d5a3b', hair:{style:'curly', color:'#1d1410'}, eyes:'#3a2418', lips:'#9a4a3c', blush:'#c0604e',
  face:'oval', top:{style:'blazer', color:'#7a3e8f'},
  details:['flowerInHair'],
  accent:['#8f2f55','#e0708f','#f6a5b8'],
  moodOverrides:{0:{gaze:[1,0]}},          // eyes drifting to the dance floor
  reactionOverrides:{amused:{mouth:'happy',blush:1}}   // theatrical: amused becomes a full grin
 }
};

/* ---------- shared template ---------- */
const MOODS=[
 {eyes:'closed', brows:'low',     mouth:'closed',  blush:0, gaze:[0,1], headDy:0, warm:0},
 {eyes:'open',   brows:'neutral', mouth:'neutral', blush:0, gaze:[1,0], headDy:0, warm:.33},
 {eyes:'warm',   brows:'neutral', mouth:'warm',    blush:1, gaze:[0,0], headDy:0, warm:.66},
 {eyes:'happy',  brows:'raised',  mouth:'happy',   blush:2, gaze:[0,0], headDy:0, warm:1}
];
const REACTIONS={
 cringe:  {eyes:'wince',  brows:'furrow',   mouth:'grimace',  blush:0, gaze:[-1,0], headDx:-1, extras:['noseScrunch'], warmShift:-.3, hold:1.5},
 confused:{eyes:'open',   brows:'confused', mouth:'squiggle', gaze:[1,-1], headDx:1, hold:1.4},
 amused:  {eyes:'warm',   brows:'amused',   mouth:'smirk',    gaze:[1,0], warmShift:.15, hold:1.4},
 thinking:{eyes:'open',   brows:'thinking', mouth:'pressed',  gaze:[-1,0], hold:2.2}
};
const REACT_BY_TAG={creep:'cringe', miss:'confused', good:'amused', ok:null};

const S=[1,2,3,4,5], H=[6,7,8,9,10], C=[11,12,13,14], E=[15,16,17], K=18, W=19, V=20, L=[21,22,23], M=24, T=25, BL=26, G=[27,28,29], A=[30,31,32], GL=33, Y=34, DR=35;
const OUT=new Uint8Array(64);for(let i=0;i<64;i++)OUT[i]=i;
for(let i=1;i<=5;i++)OUT[i]=1;for(let i=6;i<=10;i++)OUT[i]=6;for(let i=11;i<=14;i++)OUT[i]=11;for(let i=27;i<=29;i++)OUT[i]=27;for(let i=30;i<=32;i++)OUT[i]=30;
const isHair=i=>i>=6&&i<=10, isSkin=i=>i>=1&&i<=5;

const side=(e,s)=>(e&&e.l)?e[s]:e;
const EYES={
 open:  ['.ssss.','kkkkk.','kwwwwv','.wwww.','..ss..'],
 warm:  ['.ssss.','kkkkk.','kwwwwv','.swws.','......'],
 happy: ['......','.kkkk.','k....k','.ssss.','......'],
 closed:['......','.ssss.','kkkkkk','.wwww.','..ss..'],
 blink: ['......','......','......','kkkkk.','..ss..'],
 wince: {l:['......','......','kkkkkk','..kkk.','......'],
         r:['......','.ssss.','kkkkkk','.wwww.','..ss..']}
};
const BROWS={
 neutral: {rows:['..bbbbb','bb....B'],dy:0},
 raised:  {rows:['..bbbbb','bb....B'],dy:-1},
 low:     {rows:['.bbbbbb','b......'],dy:1},
 furrow:  {rows:['bbbbb..','.....bB'],dy:0},
 confused:{l:{rows:['.bbbbb.','b.....B'],dy:-2}, r:{rows:['.......','bbbbbbB'],dy:0}},
 amused:  {l:{rows:['..bbbbb','bb....B'],dy:0},  r:{rows:['.bbbbb.','b.....B'],dy:-2}},
 thinking:{l:{rows:['..bbbbb','bb....B'],dy:-1}, r:{rows:['.......','bbbbbbB'],dy:0}}
};
const MOUTHS={
 closed:  ['........','..dddd..','.d.ll.d.','........'],
 neutral: ['........','.dddddd.','..lhll..','........'],
 warm:    ['d......d','.dddddd.','..lhll..','........'],
 happy:   ['d......d','.dttttd.','..mmmm..','...ll...'],
 smirk:   ['.......d','..ddddd.','...lhl..','........'],
 grimace: ['......d.','.ddddd.d','d..ll...','........'],
 squiggle:['........','..dd..d.','....dd..','...ll...'],
 pressed: ['........','...ddddd','....ll..','........']
};
const EXTRAS={
 noseScrunch(){[[30,26,S[2]],[31,26,S[2]],[33,26,S[2]],[34,26,S[2]]].forEach(a=>{if(isSkin(Gt(a[0],a[1])))P(...a);});},
 sweatDrop(){[[48,13,DR],[47,14,DR],[48,14,GL],[47,15,DR],[48,15,DR],[48,16,DR]].forEach(a=>P(...a));}
};
const FACES={
 oval: {12:9,13:11,14:12,15:13,32:12,33:12,34:11,35:11,36:10,37:9,38:8,39:7,40:5,41:3},
 round:{12:9,13:11,14:12,15:13,32:13,33:12,34:12,35:12,36:11,37:10,38:9,39:7,40:5,41:3}
};

/* ---------- pixel buffer ---------- */
const SW=180,SH=100,OX=58,OY=24;
const buf=new Uint8Array(SW*SH);
let DY=0,DX=0;
function P(x,y,i){x=Math.round(x)+OX+DX;y=Math.round(y)+OY+DY;if(x<0||y<0||x>=SW||y>=SH)return;buf[y*SW+x]=i;}
function Gt(x,y){x=Math.round(x)+OX+DX;y=Math.round(y)+OY+DY;if(x<0||y<0||x>=SW||y>=SH)return 0;return buf[y*SW+x];}
function sprite(rows,x0,y0,map,mirror){rows.forEach((r,j)=>{const n=r.length;for(let i=0;i<n;i++){const c=mirror?r[n-1-i]:r[i];if(c!=='.')P(x0+i,y0+j,map[c]);}});}
const dn=c=>c>H[0]&&c<=H[4]?c-1:c;

/* curl texture for the 'curly' style: 4×4 cells, staggered, lit from the left */
const CURL=['.hh.','h..m','h..m','.mm.'];
function curlCol(x,y){
 const cx=((x%4)+4)%4, cy=(((y+((x>>2)&1)*2)%4)+4)%4, k=CURL[cy][cx];
 if(x<25)return k==='h'?H[4]:k==='m'?H[1]:H[3];
 if(x>38)return k==='h'?H[2]:k==='m'?H[0]:H[1];
 return k==='h'?H[3]:k==='m'?H[0]:H[2];
}

/* ---------- hair styles ---------- */
const HAIR={
 bob:{
  hw:y=>y<3||y>43?0:({3:6,4:10,5:12,6:14,7:15,8:16})[y]||(y<=14?17:y<=42?18:17),
  hl(x){if(x<=25)return 13+(25-x)*.7;if(x<=44)return 13+(x-25)*.42+((x>=35&&x%3===0)?1:0);return 18;},
  back(){for(let y=3;y<=43;y++){const hw=this.hw(y);for(let x=32-hw;x<=31+hw;x++){if(y===43&&(x&1))continue;let c=H[1];if(x<=33-hw)c=H[2];if(y>22&&y<42&&x%5===2)c=H[0];P(x,y,c);}}},
  front(){
   for(let y=3;y<=24;y++){const hw=this.hw(y);for(let x=32-hw;x<=31+hw;x++){const hl=this.hl(x);if(y>=hl)continue;
     let c=H[2];if(x<24)c=H[3];if(x>38)c=H[1];
     if(x>25&&(((x-2*y)%7)+7)%7===0)c=dn(c);
     if(x<25&&(x+y)%6===0)c=dn(c);
     if(x===25&&y<12)c=H[1];
     if(y===Math.ceil(hl)-1&&x>25&&x<45)c=H[1];
     const d=Math.hypot(x-31.5,y-26);if(Math.abs(d-20)<.75&&y<12&&x>17&&x<38)c=x%2?H[3]:H[4];
     P(x,y,c);}}
   for(let y=17;y<=40;y++){const xr=20-(y>=35?(y-35)>>1:0),xl=15+(y>=38?1:0);for(let x=xl;x<=xr;x++){let c=H[1];if(x===xl)c=H[2];if(x===18&&y%3===0)c=H[0];P(x,y,c);}}
  }
 },
 bun:{
  hw:y=>y<5||y>31?0:({5:8,6:11,7:13,8:14})[y]||15,
  back(){
   for(let y=5;y<=31;y++){const hw=this.hw(y);for(let x=32-hw;x<=31+hw;x++){if(y===31&&(x&1))continue;let c=H[1];if(x<=33-hw)c=H[2];P(x,y,c);}}
   for(let y=-5;y<=9;y++)for(let x=24;x<=39;x++){const d=Math.hypot(x-31.5,(y-2)*1.05);if(d>6.6)continue;
     let c=H[2];const s=(x-31.5)+(y-2);if(s<-4)c=H[3];if(s>4)c=H[1];if(Math.abs(d-3.4)<.55&&x>30)c=H[1];if(d<1.2)c=H[1];P(x,y,c);}
  },
  front(){
   for(let y=4;y<=23;y++){const hw=this.hw(y);if(!hw)continue;for(let x=32-hw;x<=31+hw;x++){
     const ax=Math.abs(x-31.5);let hl=(x<19||x>44)?22:13+ax*.5;if(ax<1)hl=12;if(y>=hl)continue;
     let c=H[2];if(x<26)c=H[3];if(x>38)c=H[1];
     if(x<31&&(x+y)%5===0)c=dn(c);if(x>32&&(((x-y)%5)+5)%5===0)c=dn(c);
     if(ax<1)c=H[1];
     const d=Math.hypot(x-31.5,y-26);if(Math.abs(d-20)<.75&&y<12&&x>17&&x<38&&ax>=1)c=x%2?H[3]:H[4];
     P(x,y,c);}}
   for(let y=17;y<=35;y++){P(18+Math.round(Math.sin(y*.7)),y,H[2]);P(45+Math.round(Math.sin(y*.7+1.6)),y,H[2]);}
  }
 },
 /* NEW: big shoulder-length curls with a scalloped silhouette and a curly fringe */
 curly:{
  hw:y=>y<1||y>41?0:({1:7,2:11,3:14,4:16,5:18,6:19,7:20,8:21})[y]||(y<=31?22:22-((y-31)>>1)),
  back(){
   for(let y=1;y<=41;y++){const hw=this.hw(y);for(let x=32-hw;x<=31+hw;x++){
     const edge=x<=33-hw||x>=30+hw||y<=2||y>=40;
     if(edge&&(((x*3+y*5)%4)+4)%4===0)continue;
     P(x,y,curlCol(x,y));}}
  },
  front(){
   for(let y=1;y<=34;y++){const hw=this.hw(y);if(!hw)continue;for(let x=32-hw;x<=31+hw;x++){
     const ax=Math.abs(x-31.5);let hl;
     if(x<=20||x>=43)hl=34-(((x+1)>>1)&1);
     else hl=14+(ax>8?(ax-8)*.9:0)+(((x>>1)+(x>>2))&1);
     if(y>=hl)continue;
     P(x,y,curlCol(x,y));}}
  }
 }
};

/* ---------- signature details ---------- */
const DETAILS={
 pencilBehindEar:{layer:'head',draw(){for(let t=0;t<=8;t++){const x=44+Math.round(t/2),y=15+t;P(x,y,t===0?BL:t===8?A[0]:t===7?S[4]:G[1]);if(t>0&&t<7)P(x+1,y,G[0]);}}},
 hoopRight:{layer:'head',draw(){[[46,31,G[2]],[45,32,G[1]],[47,32,G[1]],[45,33,G[1]],[47,33,G[0]],[46,34,G[0]]].forEach(a=>P(...a));}},
 bagStrap:{layer:'body',draw(){for(let x=14;x<=52;x++){const y=Math.round(50+(x-14)*.8);P(x,y,A[2]);P(x,y+1,A[1]);P(x,y+2,A[0]);}}},
 eggPin:{layer:'body',draw(){sprite(['.ww..','wwyyw','.wyw.','..w..'],28,61,{w:W,y:Y});}},
 glasses:{layer:'face',draw(){
   [[22,29],[34,41]].forEach(([a,b])=>{for(let x=a;x<=b;x++){P(x,21,A[0]);P(x,27,A[0]);}for(let y=21;y<=27;y++){P(a,y,A[0]);P(b,y,A[0]);}});
   for(let x=30;x<=33;x++)P(x,23,A[1]);for(let x=19;x<=21;x++)P(x,23,A[0]);for(let x=42;x<=44;x++)P(x,23,A[0]);
   P(23,22,GL);P(35,22,GL);}},
 freckles:{layer:'face',draw(){[[24,29],[26,28],[28,29],[35,29],[37,28],[39,29],[30,27],[34,27]].forEach(([x,y])=>{if(isSkin(Gt(x,y)))P(x,y,S[2]);});}},
 /* NEW: a pink flower tucked into the hair, viewer's left */
 flowerInHair:{layer:'head',draw(){sprite(['.c.c..','ccbcc.','.byb..','ccbcc.','.c.c..'],12,8,{c:A[2],b:A[1],y:Y});P(17,11,A[1]);}}
};

/* ---------- base body + face ---------- */
const bodyHW=y=>({47:8,48:12,49:16,50:19,51:21,52:23,53:24,54:25})[y]||(y>=55?26+Math.floor((y-55)/8):0);
const inU=(x,y)=>{const d=x-31.5;return Math.abs(d)<7&&y<47+4*(1-(d/7)**2);};
function drawBody(ch){
 const sw=ch.top.style==='sweater', bz=ch.top.style==='blazer';
 for(let y=47;y<=80;y++){const hw=bodyHW(y);for(let x=32-hw;x<=31+hw;x++){
  if(inU(x,y)){P(x,y,y<=48?S[1]:(x>33?S[2]:S[3]));continue;}
  let c=C[2];const R=31+hw-x,Lf=x-(32-hw);
  if((Lf<=2&&y<58)||(y<=50&&x<31))c=C[3];
  if(R<=3)c=C[1];
  if(y>=58&&(x===13||x===50))c=C[1];
  if(sw&&x%4===0&&y>53)c=Math.max(C[0],c-1);
  if(inU(x,y-1)||inU(x-1,y)||inU(x+1,y))c=sw?C[3]:C[1];else if(sw&&inU(x,y-2))c=C[1];
  if(bz&&y>=48){ /* NEW: blazer: open V with a blouse, lighter lapels, two buttons */
   const d=Math.abs(x-31.5),vw=8-(y-47)*.5;
   if(d<vw-1)c=x>33?V:W; else if(d<vw)c=C[0]; else if(d<vw+2.4&&y<67)c=x<31?C[3]:C[2];
   if(x===31&&(y===67||y===73))c=C[0];
  }
  P(x,y,c);}}
}
function drawNeck(){for(let y=36;y<=48;y++)for(let x=27;x<=36;x++){let c=S[2];if(x>=35||y<=43)c=S[1];P(x,y,c);}}
function drawEars(){
 for(let y=24;y<=30;y++){P(18,y,S[3]);P(45,y,S[2]);}
 for(let y=25;y<=29;y++){P(17,y,S[3]);P(46,y,S[2]);}
 for(let y=26;y<=28;y++){P(18,y,S[2]);P(45,y,S[1]);}
}
function drawFace(ch){
 const Tt=FACES[ch.face]||FACES.oval;
 for(let y=12;y<=41;y++){const hw=Tt[y]!==undefined?Tt[y]:13;for(let x=32-hw;x<=31+hw;x++){
  let c=S[3];const R=31+hw-x;
  if(R<=2)c=S[2];if(R===0&&y>16)c=S[1];
  if(y>=35&&R<=3)c=S[2];
  if(y>=39)c=x<31?S[3]:S[2];
  if(y===28&&x>=21&&x<=24)c=S[4];
  P(x,y,c);}}
 P(31,37,S[2]);P(32,37,S[2]);
 [[32,27,S[2]],[32,28,S[2]],[31,28,S[4]],[33,29,S[2]],[30,30,S[2]],[31,30,S[1]],[32,30,S[1]],[33,30,S[2]]].forEach(a=>P(...a));
}
function drawBlush(level){
 if(!level)return;
 const rows=level===1?[[29,1]]:[[29,0],[30,1]];
 rows.forEach(([y,checker])=>{[[22,25],[38,41]].forEach(([a,b])=>{for(let x=a;x<=b;x++){if(checker&&((x+y)&1))continue;if(isSkin(Gt(x,y)))P(x,y,BL);}});});
}
function drawEye(x0,rows,mirror,gaze){
 sprite(rows,x0,22,{s:S[2],k:K,w:W,v:V},mirror);
 const ix=x0+2+gaze[0],iy=24+gaze[1];
 for(let a=0;a<2;a++)for(let b=0;b<2;b++){const X=ix+a,Yy=iy+b,cur=Gt(X,Yy);
  if(cur===W||cur===V)P(X,Yy,(a===1&&b===0&&gaze[1]===0)?GL:(b===0?E[0]:E[1]));}
}
function compose(ch,m,blink,breath,gaze){
 buf.fill(0);
 const hair=HAIR[ch.hair.style],hd=m.headDy+breath,hx=m.headDx||0;
 const det=l=>ch.details.forEach(d=>DETAILS[d]&&DETAILS[d].layer===l&&DETAILS[d].draw());
 DY=hd;DX=hx;hair.back();
 DY=breath;DX=0;drawBody(ch);drawNeck();
 DY=hd;DX=hx;drawEars();drawFace(ch);drawBlush(m.blush);
 const e=EYES[(blink&&m.eyes!=='happy')?'blink':m.eyes];
 drawEye(23,side(e,'l'),false,gaze);drawEye(35,side(e,'r'),true,gaze);
 const br=BROWS[m.brows],bl=side(br,'l'),brr=side(br,'r');
 sprite(bl.rows,22,19+bl.dy,{b:H[1],B:H[0]},false);sprite(brr.rows,35,19+brr.dy,{b:H[1],B:H[0]},true);
 sprite(MOUTHS[m.mouth],28,33,{d:L[0],l:L[1],h:L[2],m:M,t:T},false);
 (m.extras||[]).forEach(x=>EXTRAS[x]&&EXTRAS[x]());
 det('face');hair.front();det('head');
 DY=breath;DX=0;det('body');
 const src=buf.slice();
 for(let y=1;y<SH;y++)for(let x=1;x<SW;x++){const i=y*SW+x,v=src[i];if(v!==S[3]&&v!==S[4])continue;
   if(isHair(src[i-SW])||isHair(src[i-1]))buf[i]=S[2];}
 const s2=buf.slice();
 for(let y=0;y<SH;y++)for(let x=0;x<SW;x++){const i=y*SW+x,v=s2[i];if(!v)continue;
   const t=y===0||!s2[i-SW],l=x===0||!s2[i-1],r=x===SW-1||!s2[i+1],b=y<SH-1&&!s2[i+SW];
   if(t||l||r||b)buf[i]=OUT[v];}
}

/* ---------- palette ---------- */
function hex(h){h=h.replace('#','');return[0,2,4].map(i=>parseInt(h.substr(i,2),16)/255);}
function rgb2hsl([r,g,b]){const mx=Math.max(r,g,b),mn=Math.min(r,g,b);let h=0,s=0;const l=(mx+mn)/2;
 if(mx!==mn){const d=mx-mn;s=l>.5?d/(2-mx-mn):d/(mx+mn);h=mx===r?(g-b)/d+(g<b?6:0):mx===g?(b-r)/d+2:(r-g)/d+4;h*=60;}return[h,s,l];}
function hsl2rgb([h,s,l]){h=((h%360)+360)%360;const c=(1-Math.abs(2*l-1))*s,x=c*(1-Math.abs((h/60)%2-1)),m=l-c/2;
 const [r,g,b]=h<60?[c,x,0]:h<120?[x,c,0]:h<180?[0,c,x]:h<240?[0,x,c]:h<300?[x,0,c]:[c,0,x];return[r+m,g+m,b+m];}
function ramp(base,steps){const [h,s,l]=rgb2hsl(hex(base));return steps.map(([f,dh,ds])=>{
 const nl=f<=1?l*f:l+(f-1)*Math.max(l,.25);return hsl2rgb([h+dh,Math.min(1,Math.max(0,s+ds)),Math.min(.97,Math.max(.03,nl))]);});}
const PAL={};
function palette(ch){
 if(PAL[ch.name])return PAL[ch.name];
 const pal=new Uint8Array(64*4);const set=(i,c)=>{pal[i*4]=c[0]*255;pal[i*4+1]=c[1]*255;pal[i*4+2]=c[2]*255;pal[i*4+3]=255;};
 ramp(ch.skin,[[.5,-10,.08],[.72,-6,.05],[.87,-3,.02],[1,0,0],[1.12,5,-.04]]).forEach((c,k)=>set(S[k],c));
 ramp(ch.hair.color,[[.45,-6,0],[.7,-3,0],[1,0,0],[1.3,3,-.02],[1.65,6,-.06]]).forEach((c,k)=>set(H[k],c));
 ramp(ch.top.color,[[.5,-6,0],[.75,-3,0],[1,0,0],[1.25,4,-.05]]).forEach((c,k)=>set(C[k],c));
 ramp(ch.eyes,[[.55,0,0],[1,0,0],[1.4,0,0]]).forEach((c,k)=>set(E[k],c));
 ramp(ch.lips,[[.6,-4,0],[1,0,0],[1.2,4,0]]).forEach((c,k)=>set(L[k],c));
 set(K,hex('#1a0f0c'));set(W,hex('#f3ede7'));set(V,hex('#cdbfb8'));set(M,hex('#4a1a1c'));set(T,hex('#f6f1e8'));
 set(BL,hex(ch.blush));['#8a5a12','#d9a634','#f6dc84'].forEach((c,k)=>set(G[k],hex(c)));
 ch.accent.forEach((c,k)=>set(A[k],hex(c)));set(GL,hex('#ffffff'));set(Y,hex('#f2b632'));set(DR,hex('#8fd3f0'));
 return PAL[ch.name]=pal;
}

/* ---------- WebGL scenes (coffee + bookstore from the template, wedding is new) ---------- */
const VS='attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
const FS=`precision highp float;
uniform sampler2D uIdx,uPal;uniform float uTime,uWarm,uScene;
float h1(float n){return fract(sin(n*127.1)*43758.5453);}
float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float bay2(vec2 a){a=floor(a);return fract(dot(a,vec2(.5,a.y*.75)));}
float bay4(vec2 a){return bay2(.5*a)*.25+bay2(a);}
float R(vec2 p,float x0,float y0,float x1,float y1){return step(x0,p.x)*step(p.x,x1)*step(y0,p.y)*step(p.y,y1);}
vec3 leaf(vec3 c,vec2 p,vec2 o,float r){vec2 d=p-o;if(length(d)<=r){c=vec3(.28,.46,.29);if(d.x+d.y<-r*.6)c=vec3(.42,.62,.38);if(d.x+d.y>r*.7)c=vec3(.19,.33,.22);}return c;}
vec3 pendant(vec3 c,vec2 p,float bd,float lx){
 float dx=p.x-lx;float d=length(vec2(dx,(p.y-12.)*1.1));
 if(bd<(1.-d/34.)*(.35+.65*uWarm)*.7)c=c*1.12+vec3(.04,.05,0.);
 if(dx==0.&&p.y<7.)c=vec3(.12,.10,.09);
 if(p.y>=7.&&p.y<=11.){float hw=1.+(p.y-7.);if(abs(dx)<=hw){c=vec3(.78,.96,.20);if(p.y==11.)c=vec3(.52,.68,.10);if(p.y==7.||(dx<=-hw+1.&&p.y<10.))c=vec3(.90,1.,.55);}}
 if(p.y==12.&&abs(dx)<=1.)c=vec3(1.,.97,.80);
 return c;}
vec3 bulb(vec3 c,vec2 p,float bd,float lx){
 float dx=p.x-lx;float d=length(vec2(dx,p.y-11.));
 if(bd<(1.-d/30.)*(.4+.6*uWarm)*.75)c=c*1.15+vec3(.06,.04,0.);
 if(dx==0.&&p.y<8.)c=vec3(.10,.09,.08);
 if(p.y==8.&&abs(dx)<=1.)c=vec3(.25,.22,.18);
 if(p.y>=9.&&p.y<=13.&&abs(dx)<=((p.y==9.||p.y==13.)?1.:2.)){c=vec3(1.,.80,.42);if(dx==0.&&p.y>=10.&&p.y<=12.)c=vec3(1.,.97,.80);}
 return c;}
vec3 coffee(vec2 p,float bd){
 vec3 c=vec3(.40,.28,.20);
 if(mod(p.x,16.)<1.)c=vec3(.35,.24,.17);
 if(bd<(1.-p.y/26.)*.9)c*=.8;
 if(R(p,10.,14.,50.,62.)>.5){c=vec3(.25,.17,.12);
  if(R(p,12.,16.,48.,60.)>.5){float g=(p.y-16.)/44.;c=bd<g?vec3(.88,.74,.50):vec3(.96,.88,.66);
   if(mod(p.x-12.+(p.y-16.)*.7,24.)<2.)c=vec3(1.,.96,.82);
   if(p.x==30.||p.y==38.)c=vec3(.30,.21,.15);}}
 if(R(p,8.,63.,52.,64.)>.5)c=p.y==63.?vec3(.62,.44,.30):vec3(.42,.29,.20);
 if(R(p,126.,16.,170.,54.)>.5){c=vec3(.48,.32,.21);if(p.y==16.||p.x==126.)c=vec3(.60,.42,.28);
  if(R(p,128.,18.,168.,52.)>.5){c=vec3(.13,.19,.16);if(h2(p)>.93)c=vec3(.17,.24,.20);
   for(int i=0;i<5;i++){float ry=23.+float(i)*6.;float len=i==0?30.:14.+floor(h1(float(i)+3.)*16.);
    if(p.y==ry&&p.x>=132.&&p.x<=132.+len)c=vec3(.84,.82,.74);
    if(i>0&&p.y==ry&&p.x>=160.&&p.x<=161.)c=vec3(.78,.96,.20);}}}
 if(p.y>=70.){c=vec3(.33,.21,.14);if(mod(p.x,22.)<1.)c=vec3(.26,.16,.11);if(p.y==70.)c=vec3(.66,.45,.29);if(p.y==71.)c=vec3(.50,.33,.21);}
 if(R(p,136.,57.,166.,69.)>.5){c=vec3(.62,.65,.67);if(p.y<=58.)c=vec3(.80,.83,.85);if(p.x==136.)c=vec3(.78,.80,.82);if(p.y==63.)c=vec3(.33,.35,.37);
  if(R(p,143.,64.,147.,67.)>.5||R(p,155.,64.,159.,67.)>.5)c=vec3(.18,.19,.20);}
 if(R(p,140.,54.,143.,56.)>.5||R(p,148.,54.,151.,56.)>.5)c=vec3(.93,.90,.85);
 c=leaf(c,p,vec2(18.,57.),4.5);c=leaf(c,p,vec2(24.,55.),4.5);c=leaf(c,p,vec2(21.,51.),4.);c=leaf(c,p,vec2(27.,59.),3.5);
 if(R(p,16.,62.,26.,69.)>.5)c=p.x<19.?vec3(.74,.40,.27):vec3(.62,.32,.22);
 if(R(p,15.,61.,27.,61.)>.5)c=vec3(.80,.47,.32);
 c=pendant(c,p,bd,38.);c=pendant(c,p,bd,142.);
 return c;}
float glyph(float i){return i<.5?31183.:i<1.5?29263.:i<2.5?29847.:i<3.5?448.:i<4.5?5071.:29847.;}
vec3 books(vec2 p,float bd){
 vec3 c=vec3(.17,.12,.10);
 if(bd<(1.-p.y/26.)*.9)c*=.8;
 for(int r=0;r<3;r++){float fr=float(r);float bt=4.+fr*22.,bb=bt+20.,o=fr*13.;
  if(p.y>bt&&p.y<bb){float id=floor((p.x+o)/3.);float hh=11.+floor(h1(id*1.7+fr*9.)*8.);
   if(p.y>=bb-hh&&h1(id*5.3+fr)<.9){float k=h1(id*7.1+fr*3.);
    vec3 b=k<.16?vec3(.58,.26,.20):k<.32?vec3(.20,.26,.42):k<.48?vec3(.74,.57,.22):k<.62?vec3(.24,.39,.28):k<.76?vec3(.82,.76,.62):k<.88?vec3(.40,.23,.33):vec3(.20,.40,.42);
    if(mod(p.x+o,3.)>=2.)b*=.72;
    if(p.y==bb-hh+3.&&h1(id*3.3)>.45)b=b*1.25+.05;
    if(p.y==bb-hh)b*=1.1;
    c=b;}}
  if(p.y==bb)c=vec3(.62,.43,.28);if(p.y==bb+1.)c=vec3(.40,.27,.18);}
 float m=mod(p.x,60.);if(m<2.)c=m<1.?vec3(.50,.34,.22):vec3(.36,.24,.16);
 if(p.y>=72.){c=vec3(.24,.16,.12);if(p.y==72.)c=vec3(.58,.40,.26);if(p.y==73.)c=vec3(.42,.28,.18);if(mod(p.x,30.)<1.)c=vec3(.18,.12,.09);}
 if(R(p,128.,17.,158.,25.)>.5){c=vec3(.12,.10,.09);if(p.y==17.||p.y==25.||p.x==128.||p.x==158.)c=vec3(.78,.96,.20);
  float lx=p.x-132.,ry=p.y-19.;
  if(lx>=0.&&lx<24.&&ry>=0.&&ry<5.){float cx=mod(lx,4.);if(cx<3.){float n=ry*3.+cx;
   if(mod(floor(glyph(floor(lx/4.))/exp2(n)),2.)>.5)c=vec3(.90,.86,.74);}}}
 if((p.x==134.||p.x==152.)&&p.y>=14.&&p.y<17.)c=vec3(.10,.09,.08);
 c=bulb(c,p,bd,38.);c=bulb(c,p,bd,143.);
 return c;}
vec3 tier(vec3 c,vec2 p,float x0,float y0,float x1,float y1){
 if(R(p,x0,y0,x1,y1)>.5){c=vec3(.97,.93,.86);if(p.x<=x0+1.)c=vec3(1.,.98,.93);if(p.x>=x1-2.)c=vec3(.86,.80,.74);
  if(p.y==y0)c=vec3(1.,.99,.96);if(p.y==floor((y0+y1)*.5)&&mod(p.x,2.)<1.)c=vec3(.96,.65,.72);}
 return c;}
vec3 wedding(vec2 p,float bd){
 float g=p.y/72.;
 vec3 c=mix(vec3(.17,.13,.26),vec3(.36,.22,.34),g);
 if(bd<fract(g*5.)*.6)c=mix(c,vec3(.30,.20,.33),.35);
 float f=mod(p.x,14.);
 if(p.y<72.){if(f<2.)c*=.8;else if(f>=9.&&f<11.)c*=1.1;}
 float sw=3.+floor(abs(sin(p.x*.105))*4.);
 if(p.y<=sw){c=vec3(.90,.84,.82);if(p.y==sw)c=vec3(.70,.60,.62);if(p.y<1.)c=vec3(.80,.74,.74);}
 float wy=floor(11.+9.*sin(3.14159*p.x/180.));
 if(p.y==wy)c=vec3(.10,.08,.11);
 float bi=floor(p.x/12.);float bx=bi*12.+6.;float by=floor(11.+9.*sin(3.14159*bx/180.))+2.;
 vec2 dd=p-vec2(bx,by);float dl=length(dd);
 bool lime=mod(bi,3.)<.5;
 if(bd<(1.-dl/10.)*(.35+.65*uWarm)*.8)c=c*1.12+(lime?vec3(.03,.05,0.):vec3(.06,.04,.01));
 if(p.x==bx&&p.y==by-1.)c=vec3(.10,.08,.11);
 if(abs(dd.x)<=1.&&abs(dd.y)<=1.&&abs(dd.x)+abs(dd.y)<2.){c=lime?vec3(.78,.96,.20):vec3(1.,.82,.46);if(dd.x==0.&&dd.y==0.)c=lime?vec3(.92,1.,.62):vec3(1.,.97,.82);}
 if(p.y>=72.){float row=floor((p.y-72.)/4.);c=vec3(.40,.27,.20);if(mod(p.x+mod(row,2.)*7.,14.)<1.)c=vec3(.30,.20,.15);if(mod(p.y-72.,4.)<1.)c=vec3(.34,.23,.17);if(p.y==72.)c=vec3(.58,.41,.30);}
 if(R(p,124.,57.,179.,71.)>.5){c=vec3(.93,.91,.89);if(mod(p.x-124.,9.)<1.&&p.y>59.)c=vec3(.80,.77,.76);if(p.y==57.)c=vec3(1.,.99,.97);if(p.y==71.)c=vec3(.64,.60,.60);}
 if(R(p,146.,57.,153.,66.)>.5)c=p.y==66.?vec3(.52,.68,.10):vec3(.78,.96,.20);
 c=tier(c,p,139.,48.,159.,56.);c=tier(c,p,143.,41.,155.,47.);c=tier(c,p,146.,35.,152.,40.);
 if(R(p,148.,32.,150.,34.)>.5)c=vec3(.96,.65,.72);
 if(R(p,127.,56.,136.,56.)>.5)c=vec3(.80,.83,.86);
 if(R(p,129.,53.,134.,55.)>.5){c=vec3(.96,.88,.66);if(p.y==55.)c=vec3(.66,.46,.28);if(p.y==53.)c=vec3(.84,.30,.36);}
 if(R(p,4.,61.,36.,71.)>.5){c=vec3(.93,.91,.89);if(mod(p.x-4.,7.)<1.&&p.y>62.)c=vec3(.80,.77,.76);if(p.y==61.)c=vec3(1.,.99,.97);if(p.y==71.)c=vec3(.64,.60,.60);}
 if(R(p,18.,54.,22.,60.)>.5)c=p.x==18.?vec3(.80,.88,.92):vec3(.58,.68,.74);
 c=leaf(c,p,vec2(15.,52.),3.5);c=leaf(c,p,vec2(25.,51.),3.5);
 vec2 fl=p-vec2(20.,48.);if(length(fl)<=4.){c=vec3(.95,.62,.72);if(fl.x+fl.y<-2.)c=vec3(1.,.80,.86);if(fl.x+fl.y>3.)c=vec3(.78,.42,.55);}
 if(length(p-vec2(14.,46.))<=2.5||length(p-vec2(26.,46.))<=2.5)c=vec3(.98,.95,.90);
 return c;}
void main(){
 vec2 f=floor(gl_FragCoord.xy);vec2 p=vec2(f.x,99.-f.y);float bd=bay4(p);
 vec3 c=uScene<.5?coffee(p,bd):uScene<1.5?books(p,bd):wedding(p,bd);
 c*=.9;
 float v=length((p-vec2(90.,50.))/vec2(110.,75.));if(bd<(v-.72)*2.2)c*=.85;
 float idx=floor(texture2D(uIdx,(p+.5)/vec2(180.,100.)).r*255.+.5);
 if(idx>.5)c=texture2D(uPal,vec2((idx+.5)/64.,.5)).rgb;
 c*=mix(vec3(.88,.93,1.04),vec3(1.06,1.,.90),uWarm);
 gl_FragColor=vec4(c,1.);
}`;
const SCENE_ID={coffee:0,bookstore:1,wedding:2};
const FALLBACK_BG={coffee:[90,61,44],bookstore:[43,30,24],wedding:[58,38,64]};

/* source canvas: WebGL if possible, else a flat-background 2D fallback */
const src=document.createElement('canvas');src.width=SW;src.height=SH;
let gl=null,U={},idxTex,palTex,fb2d=null,fbImg=null,lastPal=null;
try{
 gl=src.getContext('webgl',{preserveDrawingBuffer:true,antialias:false});
 if(gl){
  const sh=(t,s)=>{const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(o));return o;};
  const prog=gl.createProgram();gl.attachShader(prog,sh(gl.VERTEX_SHADER,VS));gl.attachShader(prog,sh(gl.FRAGMENT_SHADER,FS));gl.linkProgram(prog);
  if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(prog));
  gl.useProgram(prog);
  const vb=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,vb);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);
  const al=gl.getAttribLocation(prog,'p');gl.enableVertexAttribArray(al);gl.vertexAttribPointer(al,2,gl.FLOAT,false,0,0);
  ['uIdx','uPal','uTime','uWarm','uScene'].forEach(n=>U[n]=gl.getUniformLocation(prog,n));
  gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);
  const mk=unit=>{const t=gl.createTexture();gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,t);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);return t;};
  idxTex=mk(0);palTex=mk(1);gl.uniform1i(U.uIdx,0);gl.uniform1i(U.uPal,1);gl.viewport(0,0,SW,SH);
 }
}catch(e){console.warn('WebGL unavailable, using 2D fallback:',e.message);gl=null;}
let out=src;
if(!gl){out=document.createElement('canvas');out.width=SW;out.height=SH;fb2d=out.getContext('2d');fbImg=fb2d.createImageData(SW,SH);}

function draw(ch,warm,t){
 const pal=palette(ch);
 if(gl){
  gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,idxTex);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.LUMINANCE,SW,SH,0,gl.LUMINANCE,gl.UNSIGNED_BYTE,buf);
  if(lastPal!==pal){gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,palTex);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,64,1,0,gl.RGBA,gl.UNSIGNED_BYTE,pal);lastPal=pal;}
  gl.uniform1f(U.uTime,t||0);gl.uniform1f(U.uWarm,warm);gl.uniform1f(U.uScene,SCENE_ID[ch.scene]||0);
  gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
 }else{
  const bg=FALLBACK_BG[ch.scene]||[30,30,36],d=fbImg.data;
  for(let i=0;i<SW*SH;i++){const v=buf[i],o=i*4;if(v){d[o]=pal[v*4];d[o+1]=pal[v*4+1];d[o+2]=pal[v*4+2];}else{d[o]=bg[0];d[o+1]=bg[1];d[o+2]=bg[2];}d[o+3]=255;}
  fb2d.putImageData(fbImg,0,0);
 }
}
function blit(target,sx=0,sy=0,sw=SW,sh=SH){
 const ctx=target.getContext('2d');ctx.imageSmoothingEnabled=false;
 ctx.drawImage(out,sx,sy,sw,sh,0,0,target.width,target.height);
}

/* ---------- live state: mood + reaction layer ---------- */
let anim=1,live=null,ch=CHARACTERS.maya,moodI=1,warm=MOODS[1].warm;
let reaction=null,reactUntil=0,pendingMood=null,forceBlink=0;
if(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches)anim=0;
const nowS=()=>performance.now()/1000;
function moodFor(c,mi,rx){
 const m=Object.assign({},MOODS[mi],(c.moodOverrides||{})[mi]||{});
 if(rx){Object.assign(m,REACTIONS[rx],(c.reactionOverrides||{})[rx]||{});
  m.warm=Math.max(0,Math.min(1,MOODS[mi].warm+(m.warmShift||0)));}
 return m;
}
function setMood(i){if(i===moodI)return;moodI=i;forceBlink=1;}
function react(name,opts={}){
 if(!name||!REACTIONS[name]){if(opts.thenMood!=null)setMood(opts.thenMood);return;}
 reaction=name;forceBlink=1;pendingMood=opts.thenMood!=null?opts.thenMood:null;
 const hold=opts.hold!=null?opts.hold:REACTIONS[name].hold;
 reactUntil=nowS()+hold;
}
function endReaction(thenMood){
 if(thenMood!=null)pendingMood=thenMood;
 if(!reaction){if(pendingMood!=null)setMood(pendingMood);pendingMood=null;return;}
 reaction=null;forceBlink=1;
 if(pendingMood!=null&&pendingMood!==moodI)moodI=pendingMood;
 pendingMood=null;
}

let last=performance.now(),t=0,nextBlink=2,blinkEnd=-1,jit=0,nextJit=3,jitEnd=0;
function frame(now){
 requestAnimationFrame(frame);
 const dt=Math.min(.05,(now-last)/1000);last=now;
 if(!live)return;
 if(anim)t+=dt;
 if(reaction&&now/1000>reactUntil)endReaction();
 const m=moodFor(ch,moodI,reaction);
 if(forceBlink){blinkEnd=t+.12;forceBlink=0;if(!anim)blinkEnd=-1;}
 if(anim&&t>nextBlink){blinkEnd=t+.13;nextBlink=t+2.4+Math.random()*3.4;}
 const blink=t<blinkEnd;
 if(anim&&t>nextJit){jit=Math.random()<.5?(Math.random()<.5?-1:1):0;jitEnd=t+.7+Math.random()*1.2;nextJit=t+2+Math.random()*3;}
 if(t>jitEnd)jit=0;
 const open=!reaction&&(m.eyes==='open'||m.eyes==='warm');
 const gaze=[Math.max(-1,Math.min(1,m.gaze[0]+(open&&anim?jit:0))),m.gaze[1]];
 const breath=anim&&Math.sin(t*1.7)<-.35?1:0;
 compose(ch,m,blink,breath,gaze);
 warm+=(m.warm-warm)*(anim?Math.min(1,dt*3):1);
 draw(ch,warm,t);
 blit(live);
}
requestAnimationFrame(frame);

return {
 CHARACTERS,REACTIONS,REACT_BY_TAG,MOODS,SW,SH,webgl:!!gl,
 reactionForChoice:c=>c.react||REACT_BY_TAG[c.tag]||null,
 /* start (or re-target) the live animated render */
 live(target,charId,mood){
  if(charId&&CHARACTERS[charId]!==ch){ch=CHARACTERS[charId];reaction=null;pendingMood=null;}
  if(mood!=null){moodI=mood;warm=MOODS[mood].warm;reaction=null;}
  live=target;
 },
 stop(){live=null;reaction=null;pendingMood=null;},
 setMood,react,endReaction,
 get mood(){return moodI;},
 /* one still frame (no blink, no breathing) copied into a target, optionally cropped */
 snapshot(charId,mood,target,crop){
  const c=CHARACTERS[charId],m=moodFor(c,mood,null);
  compose(c,m,false,0,m.gaze);draw(c,m.warm,0);
  if(crop)blit(target,crop[0],crop[1],crop[2],crop[3]);else blit(target);
 }
};
})();
window.RTR=RTR;
