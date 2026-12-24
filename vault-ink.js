/* ---------- Viết tay bằng Apple Pencil ngay trên bài (Vault) ----------
   • Nét viết lưu RIÊNG, không nằm trong HTML của bài → không làm bài bị tính là "đã sửa".
   • Mỗi cụm nét neo vào một CHỮ (hoặc hình/công thức); bài đổi bề rộng hay sửa chữ thì nét đi theo chữ đó.
   • Dạ quang và gạch chân bám theo đoạn chữ (từ chữ nào tới chữ nào), nên luôn khớp dòng ở mọi màn hình.
   • Máy: IndexedDB "ink@<tài khoản>@<bài>". Đám mây: tài liệu kind "vault-ink", chia nhỏ để không quá 1 MB.
   Dữ liệu 1 bài: {i:{<mã nét>: nét | số mảnh nếu đã xoá}, a:{<mã neo>: neo}, d:[mảnh chưa đồng bộ]} */
/* perfect-freehand (MIT, © Steve Ruiz): tạo nét đậm nhạt theo lực nhấn */
var PF=(()=>{var Q=Object.defineProperty;var Ln=Object.getOwnPropertyDescriptor;var Pn=Object.getOwnPropertyNames;var zn=Object.prototype.hasOwnProperty;var An=(n,t)=>{for(var r in t)Q(n,r,{get:t[r],enumerable:!0})},bn=(n,t,r,u)=>{if(t&&typeof t=="object"||typeof t=="function")for(let i of Pn(t))!zn.call(n,i)&&i!==r&&Q(n,i,{get:()=>t[i],enumerable:!(u=Ln(t,i))||u.enumerable});return n};var In=n=>bn(Q({},"__esModule",{value:!0}),n);var Kn={};An(Kn,{getStroke:()=>dn});var{PI:Tn}=Math,F=Tn+1e-4,rn=.5,un=[1,1];function on(n,t,r,u=i=>i){return n*u(.5-t*(.5-r))}var{min:U}=Math;function gn(n,t,r){let u=U(1,t/r);return U(1,n+(U(1,1-u)-n)*(u*.275))}function jn(n){return[-n[0],-n[1]]}function g(n,t){return[n[0]+t[0],n[1]+t[1]]}function en(n,t,r){return n[0]=t[0]+r[0],n[1]=t[1]+r[1],n}function k(n,t){return[n[0]-t[0],n[1]-t[1]]}function X(n,t,r){return n[0]=t[0]-r[0],n[1]=t[1]-r[1],n}function S(n,t){return[n[0]*t,n[1]*t]}function V(n,t,r){return n[0]=t[0]*r,n[1]=t[1]*r,n}function wn(n,t){return[n[0]/t,n[1]/t]}function vn(n){return[n[1],-n[0]]}function W(n,t){let r=t[0];return n[0]=t[1],n[1]=-r,n}function sn(n,t){return n[0]*t[0]+n[1]*t[1]}function Fn(n,t){return n[0]===t[0]&&n[1]===t[1]}function On(n){return Math.hypot(n[0],n[1])}function cn(n,t){let r=n[0]-t[0],u=n[1]-t[1];return r*r+u*u}function Mn(n){return wn(n,On(n))}function Rn(n,t){return Math.hypot(n[1]-t[1],n[0]-t[0])}function Y(n,t,r){let u=Math.sin(r),i=Math.cos(r),e=n[0]-t[0],o=n[1]-t[1],c=e*i-o*u,v=e*u+o*i;return[c+t[0],v+t[1]]}function ln(n,t,r,u){let i=Math.sin(u),e=Math.cos(u),o=t[0]-r[0],c=t[1]-r[1],v=o*e-c*i,y=o*i+c*e;return n[0]=v+r[0],n[1]=y+r[1],n}function fn(n,t,r){return g(n,S(k(t,n),r))}function _n(n,t,r,u){let i=r[0]-t[0],e=r[1]-t[1];return n[0]=t[0]+i*u,n[1]=t[1]+e*u,n}function mn(n,t,r){return g(n,S(t,r))}var l=[0,0],d=[0,0],x=[0,0];function qn(n,t){let r=mn(n,Mn(vn(k(n,g(n,[1,1])))),-t),u=[],i=1/13;for(let e=i;e<=1;e+=i)u.push(Y(r,n,F*2*e));return u}function Bn(n,t,r){let u=[],i=1/r;for(let e=i;e<=1;e+=i)u.push(Y(t,n,F*e));return u}function Cn(n,t,r){let u=k(t,r),i=S(u,.5),e=S(u,.51);return[k(n,i),k(n,e),g(n,e),g(n,i)]}function Dn(n,t,r,u){let i=[],e=mn(n,t,r),o=1/u;for(let c=o;c<1;c+=o)i.push(Y(e,n,F*3*c));return i}function En(n,t,r){return[g(n,S(t,r)),g(n,S(t,r*.99)),k(n,S(t,r*.99)),k(n,S(t,r))]}function hn(n,t,r){return n===!1||n===void 0?0:n===!0?Math.max(t,r):n}function Gn(n,t,r){return n.slice(0,10).reduce((u,i)=>{let e=i.pressure;return t&&(e=gn(u,i.distance,r)),(u+e)/2},n[0].pressure)}function Hn(n,t={}){let{size:r=16,smoothing:u=.5,thinning:i=.5,simulatePressure:e=!0,easing:o=s=>s,start:c={},end:v={},last:y=!1}=t,{cap:M=!0,easing:O=s=>s*(2-s)}=c,{cap:f=!0,easing:h=s=>--s*s*s+1}=v;if(n.length===0||r<=0)return[];let p=n[n.length-1].runningLength,A=hn(c.taper,r,p),b=hn(v.taper,r,p),Z=(r*u)**2,I=[],z=[],$=Gn(n,e,r),a=on(r,i,n[n.length-1].pressure,o),C,D=n[0].vector,T=n[0].point,R=T,L=T,P=R,E=!1;for(let s=0;s<n.length;s++){let{pressure:K}=n[s],{point:m,vector:j,distance:xn,runningLength:w}=n[s],q=s===n.length-1;if(!q&&p-w<3)continue;i?(e&&(K=gn($,xn,r)),a=on(r,i,K,o)):a=r/2,C===void 0&&(C=a);let Sn=w<A?O(w/A):1,kn=p-w<b?h((p-w)/b):1;a=Math.max(.01,a*Math.min(Sn,kn));let nn=(q?n[s]:n[s+1]).vector,N=q?1:sn(j,nn),yn=sn(j,D)<0&&!E,tn=N!==null&&N<0;if(yn||tn){W(l,D),V(l,l,a);for(let B=0;B<=1;B+=.07692307692307693)X(d,m,l),ln(d,d,m,F*B),L=[d[0],d[1]],I.push(L),en(x,m,l),ln(x,x,m,F*-B),P=[x[0],x[1]],z.push(P);T=L,R=P,tn&&(E=!0);continue}if(E=!1,q){W(l,j),V(l,l,a),I.push(k(m,l)),z.push(g(m,l));continue}_n(l,nn,j,N),W(l,l),V(l,l,a),X(d,m,l),L=[d[0],d[1]],(s<=1||cn(T,L)>Z)&&(I.push(L),T=L),en(x,m,l),P=[x[0],x[1]],(s<=1||cn(R,P)>Z)&&(z.push(P),R=P),$=K,D=j}let G=[n[0].point[0],n[0].point[1]],H=n.length>1?[n[n.length-1].point[0],n[n.length-1].point[1]]:g(n[0].point,[1,1]),J=[],_=[];if(n.length===1){if(!(A||b)||y)return qn(G,C||a)}else{A||b&&n.length===1||(M?J.push(...Bn(G,z[0],13)):J.push(...Cn(G,I[0],z[0])));let s=vn(jn(n[n.length-1].vector));b||A&&n.length===1?_.push(H):f?_.push(...Dn(H,s,a,29)):_.push(...En(H,s,a))}return I.concat(_,z.reverse(),J)}var an=[0,0];function pn(n){return n!=null&&n>=0}function Jn(n,t={}){let{streamline:r=.5,size:u=16,last:i=!1}=t;if(n.length===0)return[];let e=.15+(1-r)*.85,o=Array.isArray(n[0])?n:n.map(({x:f,y:h,pressure:p=rn})=>[f,h,p]);if(o.length===2){let f=o[1];o=o.slice(0,-1);for(let h=1;h<5;h++)o.push(fn(o[0],f,h/4))}o.length===1&&(o=[...o,[...g(o[0],un),...o[0].slice(2)]]);let c=[{point:[o[0][0],o[0][1]],pressure:pn(o[0][2])?o[0][2]:.25,vector:[...un],distance:0,runningLength:0}],v=!1,y=0,M=c[0],O=o.length-1;for(let f=1;f<o.length;f++){let h=i&&f===O?[o[f][0],o[f][1]]:fn(M.point,o[f],e);if(Fn(M.point,h))continue;let p=Rn(h,M.point);if(y+=p,f<O&&!v){if(y<u)continue;v=!0}X(an,M.point,h),M={point:h,pressure:pn(o[f][2])?o[f][2]:rn,vector:Mn(an),distance:p,runningLength:y},c.push(M)}return c[0].vector=c[1]?.vector||[0,0],c}function dn(n,t={}){return Hn(Jn(n,t),t)}return In(Kn);})();
(()=>{
const getStroke=PF.getStroke;
const COL=["#4A3856","#C0392B","#3B7DD6","#2A9A6E","#7A58D6"],HCOL=["#FFE680","#B5F0D3","#BFDDFF","#FFC7DE","#DCCBFF"],SZ=[2,3.2,5];
const NS="http://www.w3.org/2000/svg",paper=document.querySelector(".paper"),doc=$("doc"),SHARD=350000;
let on=false,hide=false,tool="pen",pc=0,hc=0,sz=1,lid=null,ink=null,iAcct=null,iUnsub=null,subKey="",blocks=[],undoS=[],redoS=[],els=new Map(),pos=new Map(),grp=null,live=null,lastPen=0,saveT=0,syncT=0,layT=0,loadN=0;
try{const p=JSON.parse(localStorage.getItem("kv-ink")||"{}");pc=p.pc|0;hc=p.hc|0;sz=p.sz==null?1:p.sz|0}catch(e){}
const pref=()=>{try{localStorage.setItem("kv-ink",JSON.stringify({pc,hc,sz}))}catch(e){}};
const mk=(n,a)=>{const e=document.createElementNS(NS,n);for(const k in a)e.setAttribute(k,a[k]);return e};
const svg=mk("svg",{id:"inkSvg","aria-hidden":"true"}),gm=document.createElement("div"),gp=mk("g",{});gm.id="inkHl";svg.append(gp);paper.append(gm,svg);
const cv=document.createElement("canvas");cv.id="inkLive";document.body.append(cv);const cx=cv.getContext("2d");

/* ---------- Khối chữ và đơn vị chữ ---------- */
const INL=/^(B|STRONG|I|EM|U|MARK|SPAN|A|SUB|SUP|CODE|FONT|SMALL)$/,norm=s=>s.replace(/\s+/g," ").trim();
const owner=n=>{let e=n.parentElement;while(e&&e!==doc&&INL.test(e.tagName))e=e.parentElement;return e};
/* Chạy ngay sau khi dựng bài, lúc công thức còn là chữ $$…$$, để dấu nhận diện không phụ thuộc MathJax */
function scan(){const m=new Map(),w=document.createTreeWalker(doc,NodeFilter.SHOW_TEXT|NodeFilter.SHOW_ELEMENT);
  while(w.nextNode()){const n=w.currentNode;
    if(n.nodeType===1){if(n.tagName==="IMG")m.set(n,"");continue}
    if(!n.data.trim()||n.parentElement.closest("mjx-container"))continue;const o=owner(n);if(!o)continue;m.set(o,(m.get(o)||"")+n.data)}
  blocks=[...m].map(([el,t],n)=>{t=norm(t);return{el,n,tag:el.tagName,h:t.slice(0,100),z:t.length>100?t.slice(-60):"",u:null}})}
const toks=s=>new Set(s.toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(Boolean));
function sim(a,b){if(a===b)return 1;const A=toks(a),B=toks(b);if(!A.size||!B.size)return 0;let k=0;A.forEach(x=>{if(B.has(x))k++});return k/Math.max(A.size,B.size)}
/* Tìm lại khối của một neo: trùng chữ → gần giống → (chỉ nét viết) khối gần vị trí cũ nhất */
function find(a){let best=null,bs=0;const at=a.N?a.n/a.N*blocks.length:a.n;
  for(const b of blocks){let s;if(a.tag==="IMG"){if(b.tag!=="IMG")continue;s=.8}
    else{if(b.tag==="IMG")continue;s=a.h===b.h&&a.z===b.z?2:Math.max(sim(a.h,b.h),a.z&&b.z?sim(a.z,b.z):0);if(s<.55)continue}
    s-=Math.min(.3,Math.abs(b.n-at)/Math.max(20,blocks.length)*.3);if(s>bs){bs=s;best=b}}
  if(best)return{b:best,ok:true};
  let near=null;for(const b of blocks)if(!near||Math.abs(b.n-at)<Math.abs(near.n-at))near=b;return near?{b:near,ok:false}:null}
/* Đơn vị = từng từ hoặc từng công thức. Công thức tính là 1 ký tự trong chuỗi. */
function units(b){if(b.u)return b.u;let t="";const L=[];
  if(b.tag!=="IMG"){const w=document.createTreeWalker(b.el,NodeFilter.SHOW_TEXT|NodeFilter.SHOW_ELEMENT,{acceptNode(n){
      if(n.nodeType===1){if(n.tagName==="MJX-CONTAINER"){L.push({s:t.length,e:t.length+1,el:n});t+="\uFFFC";return NodeFilter.FILTER_REJECT}return INL.test(n.tagName)?NodeFilter.FILTER_SKIP:NodeFilter.FILTER_REJECT}return NodeFilter.FILTER_ACCEPT}});
    while(w.nextNode()){const n=w.currentNode,re=/\S+/g;let m;while(m=re.exec(n.data))L.push({s:t.length+m.index,e:t.length+m.index+m[0].length,n,i:m.index,j:m.index+m[0].length});t+=n.data}}
  return b.u={t,L}}
const box=el=>{const p=paper.getBoundingClientRect(),r=el.getBoundingClientRect();return{x:r.left-p.left-paper.clientLeft,y:r.top-p.top-paper.clientTop,w:r.width,h:r.height}};
const rg=document.createRange();
function ur(u){if(u.el)return[box(u.el)];rg.setStart(u.n,u.i);rg.setEnd(u.n,u.j);const p=paper.getBoundingClientRect();return[...rg.getClientRects()].filter(r=>r.width>.5).map(r=>({x:r.left-p.left-paper.clientLeft,y:r.top-p.top-paper.clientTop,w:r.width,h:r.height}))}
const dist=(r,x,y)=>Math.hypot(Math.max(r.x-x,0,x-r.x-r.w),Math.max(r.y-y,0,y-r.y-r.h));
function nearBlock(x,y){let best=null,bd=1e9,ba=1e18;for(const b of blocks){if(!b.el.isConnected)continue;const r=box(b.el);if(!r.w||!r.h)continue;const d=dist(r,x,y),a=r.w*r.h;if(d<bd-.5||(Math.abs(d-bd)<=.5&&a<ba)){best=b;bd=d;ba=a}}return best&&{b:best,d:bd}}
/* Khoảng cách dọc nặng hơn ngang để chọn đúng dòng trước, đúng chữ sau */
function nearUnit(b,x,y){let best=null,bd=1e9;for(const u of units(b).L)for(const r of ur(u)){const dx=Math.max(r.x-x,0,x-r.x-r.w),dy=Math.max(r.y-y,0,y-r.y-r.h),d=dx+dy*8;if(d<bd){bd=d;best={u,r}}}return best}
const quote=(t,s)=>({o:s,q:t.slice(s,s+16),p:t.slice(Math.max(0,s-10),s)});
function locate(t,o,q,p){if(t.substr(o,q.length)===q)return o;let i=-1,b=-1,bs=-1e9;while((i=t.indexOf(q,i+1))>=0){const s=(p&&t.slice(Math.max(0,i-p.length),i)===p?1000:0)-Math.abs(i-o);if(s>bs){bs=s;b=i}}
  if(b<0){const w=q.trim().split(/\s+/)[0];if(w&&w!==q&&w.length>1)return locate(t,o,w,p)}return b}
const unitAt=(L,o)=>L.find(u=>o<u.e)||L[L.length-1];
const fp=b=>({n:b.n,N:blocks.length,tag:b.tag,h:b.h,z:b.z});
const fz=el=>parseFloat(getComputedStyle(el).fontSize)||16;

/* ---------- Neo ---------- */
function mkAnchor(x,y){const f=nearBlock(x,y);if(!f)return null;const b=f.b,a=fp(b);let r;const u=nearUnit(b,x,y);
  if(u&&!u.u.el){Object.assign(a,quote(units(b).t,u.u.s),{m:"c",f:fz(u.u.n.parentElement)});r=u.r}
  else{const e=u&&u.u.el;if(e)Object.assign(a,quote(units(b).t,u.u.s));a.m=e?"f":"b";r=box(e||b.el);a.f=r.w||1}
  a.x0=0;a.k=shard();a.u=Date.now();return{a,p:{x:r.x,y:r.y,s:1}}}
function place(a){const f=find(a);if(!f)return null;const b=f.b;if(!b.el.getClientRects().length)return null;const o=f.ok?1:.45;
  if(f.ok&&(a.h!==b.h||a.z!==b.z)&&a.tag!=="IMG"){Object.assign(a,fp(b),{u:Date.now()});dirty(a.k)}
  if((a.m==="c"||a.m==="f")&&f.ok){const U=units(b);let s=locate(U.t,a.o,a.q,a.p);if(s<0)s=Math.min(a.o,U.t.length-1);const u=unitAt(U.L,Math.max(0,s));if(u){const r=ur(u)[0];if(!r)return null;
      return{x:r.x,y:r.y,s:a.m==="c"?(u.el?1:fz(u.n.parentElement)/a.f):Math.min(1.5,r.w/a.f),o}}}
  const r=box(b.el);return{x:r.x,y:r.y,s:a.m==="b"&&f.ok?r.w/a.f:1,o}}
function shard(){const z={};for(const k in ink.i){const v=ink.i[k],s=typeof v==="number"?v:ink.a[v.a]?ink.a[v.a].k:0;z[s]=(z[s]||0)+(typeof v==="number"?14:(v.p?v.p.length*3.5:0)+60)}let k=0;while((z[k]||0)>SHARD)k++;return k}

/* ---------- Vẽ ---------- */
function outline(pts,w,s,done,sim){return getStroke(pts,{size:w*1.7*s,thinning:.55,smoothing:.5,streamline:.35,simulatePressure:sim,last:done})}
function dPath(o){if(!o.length)return"";let d="M"+o[0][0].toFixed(1)+" "+o[0][1].toFixed(1)+"Q";for(let i=0;i<o.length;i++){const a=o[i],b=o[(i+1)%o.length];d+=a[0].toFixed(1)+" "+a[1].toFixed(1)+" "+((a[0]+b[0])/2).toFixed(1)+" "+((a[1]+b[1])/2).toFixed(1)+" "}return d+"Z"}
const pts=it=>{const r=[],p=it.p;let x=0,y=0;for(let i=0;i<p.length;i+=3){x+=p[i];y+=p[i+1];r.push([x/10,y/10,p[i+2]/100])}return r};
const bb=P=>{let a=1e9,b=1e9,c=-1e9,d=-1e9;for(const p of P){a=Math.min(a,p[0]);b=Math.min(b,p[1]);c=Math.max(c,p[0]);d=Math.max(d,p[1])}return[a,b,c,d]};
const alive=k=>ink&&ink.i[k]&&typeof ink.i[k]==="object";
function markRects(it,a){const f=find(a);if(!f||!f.ok||!f.b.el.getClientRects().length)return[];const U=units(f.b);if(!U.L.length)return[];
  let s=locate(U.t,a.o,a.q,a.p),e=locate(U.t,a.o2,a.q2,"");if(s<0&&e<0)return[];if(s<0)s=Math.max(0,e-(a.o2-a.o));if(e<0||e<s)e=s+(a.o2-a.o);
  if(a.h!==f.b.h||a.z!==f.b.z){Object.assign(a,fp(f.b),{u:Date.now()});dirty(a.k)}
  const R=[];for(const u of U.L){if(u.e<=s||u.s>e)continue;for(const r of ur(u)){const l=R[R.length-1];if(l&&Math.abs(l.y+l.h/2-r.y-r.h/2)<Math.max(l.h,r.h)*.55&&r.x>=l.x-2){const y2=Math.max(l.y+l.h,r.y+r.h);l.w=Math.max(l.w,r.x+r.w-l.x);l.y=Math.min(l.y,r.y);l.h=y2-l.y}else R.push({...r})}}return R}
function drawMark(g,R,t,c){g.replaceChildren(...R.map(r=>{const e=document.createElement("i"),h=t==="h";e.className=h?"h":"";e.style.cssText=`left:${(r.x-(h?1:0)).toFixed(1)}px;top:${(h?r.y:r.y+r.h-1).toFixed(1)}px;width:${(r.w+(h?2:0)).toFixed(1)}px;height:${h?r.h.toFixed(1):2.4}px;background:${c}`;return e}))}
/* Đặt lại vị trí mọi nét theo bài đang hiển thị. Chỉ đổi transform của từng cụm nên rẻ. */
function layout(only){only=only instanceof Set?only:null;if(!ink||editing||!cur)return;if(!only)for(const b of blocks)b.u=null;
  const by={};for(const k in ink.i)if(alive(k)&&(!only||only.has(ink.i[k].a))){const it=ink.i[k];(by[it.a]=by[it.a]||[]).push(k)}
  for(const [k,e] of els)if(!by[k]&&(!only||only.has(k))){e.g.remove();els.delete(k);pos.delete(k)}
  const W=paper.clientWidth;
  for(const id in by){const a=ink.a[id];if(!a)continue;let e=els.get(id);const isM=!!a.q2;
    if(!e){e={g:isM?document.createElement("div"):mk("g",{}),m:new Map()};els.set(id,e);(isM?gm:gp).append(e.g)}
    if(isM){const it=ink.i[by[id][0]],R=markRects(it,a);drawMark(e.g,R,it.t,it.c);pos.set(id,{R});continue}
    const ks=new Set(by[id]);for(const [k,p] of e.m)if(!ks.has(k)){p.el.remove();e.m.delete(k)}
    for(const k of by[id])if(!e.m.has(k)){const it=ink.i[k],P=pts(it),el=mk("path",{d:dPath(outline(P,it.w,1,true,!!it.v)),fill:it.c});e.g.append(el);e.m.set(k,{el,P,b:bb(P)})}
    const p=place(a);if(!p){e.g.setAttribute("display","none");pos.delete(id);continue}
    /* Không để cụm nét tràn khỏi trang khi màn hình hẹp hơn lúc viết */
    let x1=1e9,x2=-1e9;for(const v of e.m.values()){x1=Math.min(x1,v.b[0]);x2=Math.max(x2,v.b[2])}
    if((x2-x1)*p.s>W-8)p.s=(W-8)/(x2-x1);if(p.x+x2*p.s>W-4)p.x=W-4-x2*p.s;if(p.x+x1*p.s<4)p.x=4-x1*p.s;
    pos.set(id,p);e.g.removeAttribute("display");e.g.setAttribute("opacity",p.o);e.g.setAttribute("transform",`translate(${p.x.toFixed(1)} ${p.y.toFixed(1)}) scale(${p.s.toFixed(4)})`)}
  bar()}
const lay=()=>{if(live){clearTimeout(layT);layT=setTimeout(lay,300);return}cancelAnimationFrame(layR);layR=requestAnimationFrame(layout)};let layR=0;
new ResizeObserver(lay).observe(doc);addEventListener("resize",lay);
function wipe(){els.clear();pos.clear();gm.replaceChildren();gp.replaceChildren()}

/* ---------- Lưu trên máy ---------- */
const KEY=(a,l)=>"ink@"+a+"@"+l,fresh=()=>({i:{},a:{},d:[]});
async function rd(a,l){try{if(useIdb!==false){const v=await idbGet(KEY(a,l));if(v)return v}}catch(e){}try{return JSON.parse(localStorage.getItem(KEY(a,l))||"null")}catch(e){return null}}
async function wr(a,l,v){try{if(useIdb!==false){await idbSet(KEY(a,l),v);return}}catch(e){}try{localStorage.setItem(KEY(a,l),JSON.stringify(v))}catch(e){toast("⚠ Chưa lưu được nét viết trên máy này")}}
function dirty(k){if(ink&&!ink.d.includes(k))ink.d.push(k);clearTimeout(saveT);saveT=setTimeout(saveNow,400);clearTimeout(syncT);syncT=setTimeout(push,1500)}
function saveNow(){clearTimeout(saveT);saveT=0;if(ink&&lid)return wr(iAcct,lid,ink)}
/* ---------- Đồng bộ: gộp theo từng nét, hai máy cùng viết không đè nhau ---------- */
const CID=(l,k)=>"vink_"+l.replace(/[^A-Za-z0-9_-]/g,"_")+"_"+k;
function part(I,k){const o={i:{},a:{}};for(const id in I.a)if(I.a[id].k===k)o.a[id]=I.a[id];for(const id in I.i){const v=I.i[id];if(typeof v==="number"?v===k:o.a[v.a])o.i[id]=v}return o}
async function pushOf(l,I,c){for(const k of I.d.slice()){I.d=I.d.filter(x=>x!==k);try{await c.doc(CID(l,k)).set({kind:"vault-ink",lid:l,k,data:JSON.stringify(part(I,k)),updated:Date.now()})}catch(e){if(!I.d.includes(k))I.d.push(k);throw e}}}
let busy=false;async function push(){clearTimeout(syncT);if(!ink||!lid||!ink.d.length)return;const c=col,I=ink,l=lid,a=iAcct;if(!c||a!==acct)return;if(busy){syncT=setTimeout(push,1500);return}busy=true;
  try{await pushOf(l,I,c);await wr(a,l,I);setStatus("Đã đồng bộ")}catch(e){setStatus("Nét viết chưa đồng bộ được"+(e&&e.code?" ("+e.code+")":"")+" · vẫn lưu trên máy này");clearTimeout(syncT);syncT=setTimeout(push,20000)}busy=false}
function merge(I,r,k){let ch=false,mine=false;
  for(const id in r.a||{}){const x=I.a[id],y=r.a[id];if(!x||(y.u||0)>(x.u||0)){I.a[id]=y;ch=true}else if((x.u||0)>(y.u||0))mine=true}
  for(const id in r.i||{}){const x=I.i[id],y=r.i[id];if(x===undefined||(typeof y==="number"&&typeof x!=="number")){I.i[id]=y;ch=true}else if(typeof x==="number"&&typeof y!=="number")mine=true}
  const p=part(I,k);if(!mine)for(const id in p.i)if(!(id in (r.i||{}))){mine=true;break}
  return{ch,mine}}
function sub(){const c=col,key=(iAcct||"")+"|"+(lid||"")+"|"+!!c;if(key===subKey)return;subKey=key;if(iUnsub){iUnsub();iUnsub=null}if(!c||!lid||!ink)return;const l=lid,I=ink;let first=true;
  iUnsub=c.where("kind","==","vault-ink").where("lid","==",l).onSnapshot(s=>{if(ink!==I)return;let ch=false;const seen=new Set();
    for(const x of s.docChanges()){if(x.type==="removed")continue;const d=x.doc.data();let r=null;try{r=JSON.parse(d.data)}catch(e){}if(!r)continue;const m=merge(I,r,d.k);ch=ch||m.ch;if(m.mine)dirty(d.k)}
    if(first&&!s.metadata.fromCache){first=false;s.docs.forEach(d=>seen.add(d.data().k));for(const id in I.a)if(!seen.has(I.a[id].k))dirty(I.a[id].k);if(I.d.length)dirty(I.d[0])}
    if(ch){saveNow();lay()}},()=>{subKey=""})}
async function flushOld(){const a=iAcct,c=col;if(!c||useIdb===false)return;try{const d=await idb(),pre="ink@"+a+"@";const ks=await new Promise((res,rej)=>{const q=d.transaction("kv").objectStore("kv").getAllKeys(IDBKeyRange.bound(pre,pre+"\uffff"));q.onsuccess=()=>res(q.result);q.onerror=rej});
    for(const k of ks){const l=k.slice(pre.length);if(l===lid||!lessons[l])continue;const I=await idbGet(k);if(!I||!I.d||!I.d.length)continue;
      for(const s of I.d.slice()){const g=await c.doc(CID(l,s)).get();if(g.exists)try{merge(I,JSON.parse(g.data().data),s)}catch(e){}}
      if(l===lid||a!==acct)continue;await pushOf(l,I,c);await wr(a,l,I)}}catch(e){}}

/* ---------- Móc với vault.html ---------- */
window.inkRender=async()=>{ // gọi mỗi lần dựng bài hoặc về thư viện
  if(!cur||editing){if(on)setOn(false);svg.style.display=gm.style.display="none";$("inkBtn").hidden=editing;if(!cur){await saveNow();push();lid=null;ink=null;wipe();sub()}return}
  $("inkBtn").hidden=false;svg.style.display=gm.style.display=hide?"none":"";scan();
  if(lid!==cur||iAcct!==acct){const n=++loadN,l=cur,a=acct;await saveNow();push();if(n!==loadN)return;ink=null;lid=null;wipe();undoS=[];redoS=[];grp=null;
    const v=await rd(a,l);if(n!==loadN||cur!==l||acct!==a)return;ink=v&&v.i?v:fresh();ink.d=ink.d||[];lid=l;iAcct=a;sub()}
  lay()};
window.inkLayout=lay;
window.inkSync=()=>{subKey="";if(iAcct===null)iAcct=acct;sub();const a=acct;setTimeout(()=>{if(acct===a){iAcct=iAcct||a;if(iAcct===a)flushOld()}},4000)};
window.inkDrop=async l=>{const a=acct,c=col;if(lid===l){clearTimeout(saveT);clearTimeout(syncT);ink=null;lid=null;wipe();subKey="";if(iUnsub){iUnsub();iUnsub=null}}
  try{await idbDel(KEY(a,l))}catch(e){}try{localStorage.removeItem(KEY(a,l))}catch(e){}if(c)try{const s=await c.where("kind","==","vault-ink").where("lid","==",l).get();s.forEach(d=>d.ref.delete())}catch(e){}};
window.inkCopy=async(from,to)=>{await saveNow();const v=await rd(acct,from);if(v){const n=JSON.parse(JSON.stringify(v));n.d=[...new Set(Object.values(n.a).map(x=>x.k))];await wr(acct,to,n)}};
window.inkAll=async()=>{await saveNow();const o={};for(const l of Object.keys(lessons)){const v=await rd(acct,l);if(v&&Object.values(v.i).some(x=>typeof x==="object"))o[l]={i:v.i,a:v.a}}return o};
window.inkImport=async o=>{for(const l in o||{}){if(!lessons[l]||!o[l]||!o[l].i||!o[l].a)continue;const v=(await rd(acct,l))||fresh();v.d=v.d||[];Object.assign(v.a,{...o[l].a,...v.a});for(const k in o[l].i)if(v.i[k]===undefined)v.i[k]=o[l].i[k];
    v.d=[...new Set(Object.values(v.a).map(x=>x.k))];await wr(acct,l,v)}if(col)flushOld()};
addEventListener("visibilitychange",()=>{if(document.hidden){if(live)endStroke();saveNow();push()}});addEventListener("pagehide",()=>{saveNow();push()});

/* ---------- Thao tác + hoàn tác ---------- */
const nid=()=>uid();
function add(items){for(const it of items){const old=it.id;it.id=nid();if(old)for(const op of[...undoS,...redoS])for(const x of op.add||op.del)if(x.id===old)x.id=it.id;const{id,...v}=it;ink.i[id]=v;dirty(ink.a[v.a].k)}}
function del(items){for(const it of items){const v=ink.i[it.id];if(typeof v!=="object")continue;ink.i[it.id]=ink.a[v.a]?ink.a[v.a].k:0;dirty(ink.i[it.id])}}
function doOp(op){op.add?add(op.add):del(op.del);undoS.push(op);if(undoS.length>200)undoS.shift();redoS=[]}
function step(A,B,rev){const op=A.pop();if(!op)return;grp=null;const plus=rev?op.del:op.add,minus=rev?op.add:op.del;if(plus)add(plus);if(minus)del(minus);B.push(op);lay();bar()}

/* ---------- Bút ---------- */
const toP=(x,y)=>{const p=paper.getBoundingClientRect();return[x-p.left-paper.clientLeft,y-p.top-paper.clientTop]};
function sizeCv(){const r=Math.min(3,devicePixelRatio||1);cv.width=innerWidth*r;cv.height=innerHeight*r;cv.style.width=innerWidth+"px";cv.style.height=innerHeight+"px";cx.setTransform(r,0,0,r,0,0)}
function drawLive(){if(!live)return;live.raf=0;cx.clearRect(0,0,innerWidth,innerHeight);if(live.t!=="pen")return;
  const p=paper.getBoundingClientRect(),o=outline(live.P.concat(live.pred),live.w,1,false,live.sim);if(!o.length)return;cx.save();cx.translate(p.left+paper.clientLeft,p.top+paper.clientTop);cx.fillStyle=live.c;cx.fill(new Path2D(dPath(o)));cx.restore()}
function push1(e){const[x,y]=toP(e.clientX,e.clientY),l=live.P[live.P.length-1];if(l&&Math.hypot(x-l[0],y-l[1])<.7)return;live.P.push([x,y,live.sim?.5:Math.max(.05,e.pressure||.5)])}
function markSel(){const P=live.P,a=P[0],z=P[P.length-1];const A=nearBlock(a[0],a[1]),Z=nearBlock(z[0],z[1]);if(!A||!Z)return[];
  let p=A.b.n<=Z.b.n?[A.b,a]:[Z.b,z],q=A.b.n<=Z.b.n?[Z.b,z]:[A.b,a];const R=[];
  for(let n=p[0].n;n<=q[0].n;n++){const b=blocks[n];if(b.tag==="IMG"||!b.el.getClientRects().length)continue;const L=units(b).L;if(!L.length)continue;
    let i=0,j=L.length-1;if(b===p[0]){const u=nearUnit(b,...p[1]);i=L.indexOf(u.u)}if(b===q[0]){const u=nearUnit(b,...q[1]);j=L.indexOf(u.u)}if(i>j)[i,j]=[j,i];R.push({b,s:L[i],e:L[j]})}
  return R}
const mkA=r=>{const t=units(r.b).t;return{...fp(r.b),...quote(t,r.s.s),o2:r.e.s,q2:t.slice(r.e.s,r.e.e),k:shard(),u:Date.now()}};
let gl=null;
function moveMark(){const S=live.sel=markSel();if(!gl){gl=document.createElement("div");gm.append(gl)}gl.replaceChildren();for(const r of S){const g=document.createElement("div");gl.append(g);drawMark(g,markRects(null,mkA(r)),live.t==="hl"?"h":"u",live.c)}}
function erase(x,y){const R=10,hit=(id,k)=>{if(!alive(k)||live.gone.some(g=>g.id===k))return;live.gone.push({id:k,...ink.i[k]});const e=els.get(id);if(e){const p=e.m.get(k);p?p.el.setAttribute("display","none"):e.g.replaceChildren()}};
  for(const[id,e]of els){const p=pos.get(id);if(!p)continue;
    if(p.R){if(p.R.some(r=>dist(r,x,y)<3))for(const k in ink.i)if(ink.i[k].a===id)hit(id,k);continue}
    const lx=(x-p.x)/p.s,ly=(y-p.y)/p.s,r=R/p.s;
    for(const[k,v]of e.m){if(lx<v.b[0]-r||lx>v.b[2]+r||ly<v.b[1]-r||ly>v.b[3]+r)continue;const P=v.P;
      for(let i=0;i<P.length;i++){const a=P[i],b=P[i+1]||a,dx=b[0]-a[0],dy=b[1]-a[1],t=Math.max(0,Math.min(1,((lx-a[0])*dx+(ly-a[1])*dy)/(dx*dx+dy*dy||1)));if(Math.hypot(a[0]+t*dx-lx,a[1]+t*dy-ly)<r+(ink.i[k].w||2)/2){hit(id,k);break}}}}}
function start(e){if(!on||!ink||live||(e.pointerType!=="pen"&&e.pointerType!=="mouse")||e.button>0&&e.button!==5)return;e.preventDefault();e.stopPropagation();if(hide)setHide(false);if(e.pointerType==="pen")try{getSelection().removeAllRanges()}catch(x){}
  const t=e.button===5||e.buttons&32?"er":tool;live={id:e.pointerId,t,P:[],pred:[],gone:[],w:SZ[sz],c:t==="hl"?HCOL[hc]:COL[pc],sim:e.pointerType==="mouse",raf:0};try{paper.setPointerCapture(e.pointerId)}catch(x){}
  if(t==="pen"){sizeCv();push1(e);drawLive()}else if(t==="er")erase(...toP(e.clientX,e.clientY));else push1(e)}
function move(e){if(!live||e.pointerId!==live.id)return;e.preventDefault();e.stopPropagation();lastPen=Date.now();
  const ev=e.getCoalescedEvents?e.getCoalescedEvents():[];const E=ev.length?ev:[e];
  if(live.t==="er"){E.forEach(x=>erase(...toP(x.clientX,x.clientY)));return}
  E.forEach(push1);
  if(live.t==="pen"){live.pred=e.getPredictedEvents?e.getPredictedEvents().slice(0,2).map(x=>[...toP(x.clientX,x.clientY),live.sim?.5:x.pressure||.5]):[];if(!live.raf)live.raf=requestAnimationFrame(drawLive)}
  else if(!live.raf)live.raf=requestAnimationFrame(()=>{if(live){live.raf=0;moveMark()}})}
function endStroke(){const L=live;if(!L)return;let op=null;cancelAnimationFrame(L.raf);lastPen=Date.now();
  if(L.t==="er"){live=null;if(L.gone.length)doOp(op={del:L.gone})}
  else if(L.t==="pen"){live=null;const b=bb(L.P),now=Date.now(),mx=(b[0]+b[2])/2,my=(b[1]+b[3])/2;
    /* Các nét viết liền nhau (một chữ, một cụm) dùng chung một neo để không bị tách rời */
    let id=grp&&now-grp.t<1800&&ink.a[grp.id]&&pos.get(grp.id)&&dist({x:grp.b[0],y:grp.b[1],w:grp.b[2]-grp.b[0],h:grp.b[3]-grp.b[1]},mx,my)<70?grp.id:null,p=id&&pos.get(id);
    if(!id){const n=mkAnchor(mx,my);if(!n){clearLive();return}id=nid();ink.a[id]=n.a;p=n.p;p.o=1;pos.set(id,p);grp={id,b}}
    grp.t=now;grp.b=[Math.min(grp.b[0],b[0]),Math.min(grp.b[1],b[1]),Math.max(grp.b[2],b[2]),Math.max(grp.b[3],b[3])];
    const q=[];let X=0,Y=0;for(const s of L.P){const x=Math.round((s[0]-p.x)/p.s*10),y=Math.round((s[1]-p.y)/p.s*10);q.push(x-X,y-Y,Math.round(s[2]*100));X=x;Y=y}
    doOp(op={add:[{t:"p",a:id,c:L.c,w:+(L.w/p.s).toFixed(2),p:q,...(L.sim?{v:1}:{})}]})}
  else{moveMark();const S=L.sel||[];live=null;const t=L.t==="hl"?"h":"u",it=S.map(r=>{const id=nid();ink.a[id]=mkA(r);return{t,a:id,c:L.c}});if(it.length)doOp(op={add:it})}
  if(op)layout(new Set((op.add||op.del).map(x=>x.a)));clearLive()}
function clearLive(){if(gl){gl.remove();gl=null}cx.clearRect(0,0,innerWidth,innerHeight)}
paper.addEventListener("pointerdown",start,true);paper.addEventListener("pointermove",move,true);
paper.addEventListener("pointerup",e=>{if(live&&e.pointerId===live.id){e.preventDefault();e.stopPropagation();endStroke()}},true);paper.addEventListener("pointercancel",e=>{if(live&&e.pointerId===live.id)endStroke()},true);
/* Bút không cuộn trang; ngón tay vẫn cuộn, trừ lúc đang viết (tì tay) */
const ty=e=>{if(!on)return;const st=[...e.changedTouches].some(t=>t.touchType==="stylus");if(st||live||(e.type==="touchstart"&&Date.now()-lastPen<400)){if(e.cancelable)e.preventDefault()}};
paper.addEventListener("touchstart",ty,{passive:false,capture:true});paper.addEventListener("touchmove",ty,{passive:false,capture:true});
paper.addEventListener("click",e=>{if(on&&(e.pointerType==="pen"||e.pointerType==="mouse")){e.preventDefault();e.stopPropagation()}},true);

/* ---------- Thanh công cụ ---------- */
const T=document.createElement("div");T.id="inkBar";T.hidden=true;T.setAttribute("role","toolbar");T.setAttribute("aria-label","Viết tay");document.body.append(T);
const IC={pen:"✏️",hl:"🖍️",ul:'<u style="text-underline-offset:3px;text-decoration-thickness:3px">A</u>',er:'<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M8.5 19.5 3.6 14.6a1.5 1.5 0 0 1 0-2.1l8.4-8.4a1.5 1.5 0 0 1 2.1 0l5.8 5.8a1.5 1.5 0 0 1 0 2.1l-7.5 7.5zM7.5 8.6l7.9 7.9M8 19.5h12"/></svg>'},NM={pen:"Bút viết",hl:"Dạ quang (bám theo chữ)",ul:"Gạch chân (bám theo chữ)",er:"Tẩy từng nét"};
function bar(){if(!on)return;const H=tool==="hl",C=H?HCOL:COL,ci=H?hc:pc,b=(k,h,l,c="",dis)=>`<button type="button" data-k="${k}" class="${c}" aria-label="${l}" title="${l}"${dis?" disabled":""}>${h}</button>`;
  T.innerHTML=Object.keys(IC).map(k=>b("t:"+k,IC[k],NM[k],tool===k?"on":"")).join("")+"<i></i>"+(tool==="er"?"":C.map((c,i)=>b("c:"+i,`<span class="sw" style="background:${c}"></span>`,"Màu "+(i+1),i===ci?"on":"")).join(""))+(tool==="pen"?"<i></i>"+SZ.map((s,i)=>b("s:"+i,`<span class="dt" style="width:${5+i*4}px;height:${5+i*4}px"></span>`,["Nét mảnh","Nét vừa","Nét đậm"][i],i===sz?"on":"")).join(""):"")+(tool==="er"?"":"<i></i>")+b("undo","↶","Hoàn tác","",!undoS.length)+b("redo","↷","Làm lại","",!redoS.length)+b("hide",hide?"🙈":"👁","Ẩn hoặc hiện nét viết",hide?"on":"")+b("done","✓ Xong","Xong","ok")}
T.addEventListener("click",e=>{const x=e.target.closest("button");if(!x)return;const[k,v]=x.dataset.k.split(":");
  if(k==="t"){tool=v;grp=null}else if(k==="c"){if(tool==="hl")hc=+v;else pc=+v;pref()}else if(k==="s"){sz=+v;pref()}else if(k==="undo")step(undoS,redoS,true);else if(k==="redo")step(redoS,undoS,false);else if(k==="hide")setHide(!hide);else if(k==="done"){setOn(false);return}bar()});
function setHide(v){hide=v;svg.style.display=gm.style.display=v?"none":"";bar()}
function setOn(v){if(!v&&live)endStroke();on=v;grp=null;document.body.classList.toggle("ink",v);T.hidden=!v;$("inkBtn").classList.toggle("pri",v);if(v){if(hide)setHide(false);bar();try{if(!localStorage.getItem("kv-inktip")){localStorage.setItem("kv-inktip","1");toast("Bút để viết, ngón tay để cuộn trang")}}catch(e){}}else{saveNow();push()}}
$("inkBtn").onclick=()=>setOn(!on);
if(cur)inkRender();if(col)inkSync();
})();
