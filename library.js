/* Library: kho ghi chú sách. Giao diện và phần lõi lấy từ tab Notes (notes.js), dữ liệu tách riêng hoàn toàn.
   Sách do người dùng tự nhập từ file .json, lưu ở IndexedDB "kivora-library" và Firestore kind "lib-book";
   ghi chú tự viết lưu ở Firestore kind "lib-note", kể cả phần sửa lại ý chính (mã "e:"), nên nhập lại sách không làm mất. Không đọc và không ghi dữ liệu của Vault hay Notes. */
"use strict";
const $=i=>document.getElementById(i),esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const LSg=(k,d)=>{try{const v=localStorage.getItem(k);return v==null?d:JSON.parse(v)}catch(e){return d}},LSs=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
const low=s=>String(s).normalize("NFC").toLowerCase().replace(/\s+/g," ").trim();
const fold=s=>[...String(s).normalize("NFC")].map(c=>{const f=c.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace("đ","d");return f.length===c.length?f:c}).join("");
const el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e};
const ic=n=>{const i=el("i","ti ti-"+n);i.setAttribute("aria-hidden","true");return i};
let tT;function toast(t){const e=$("toast");e.textContent=t;e.hidden=false;clearTimeout(tT);tT=setTimeout(()=>e.hidden=true,2600)}
const status=t=>$("status").textContent=t;
const MINE="Ghi chú của tôi",narrow=()=>innerWidth<=900,phone=()=>innerWidth<=700;

/* ---------- Kho trên máy ---------- */
const DBS={};function idb(n){return DBS[n]||(DBS[n]=new Promise((ok,no)=>{const r=indexedDB.open(n,1);r.onupgradeneeded=()=>r.result.createObjectStore("kv");r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)}))}
async function kget(n,k){try{const d=await idb(n);return await new Promise((ok,no)=>{const q=d.transaction("kv").objectStore("kv").get(k);q.onsuccess=()=>ok(q.result);q.onerror=()=>no(q.error)})}catch(e){return null}}
async function kset(n,k,v){const d=await idb(n);return new Promise((ok,no)=>{const t=d.transaction("kv","readwrite");t.objectStore("kv").put(v,k);t.oncomplete=()=>ok();t.onerror=t.onabort=()=>no(t.error)})}
const DN="kivora-library";

/* ---------- Trạng thái ---------- */
let acct="guest",books={},own={},N=new Map(),byTitle=new Map(),back=new Map(),built=false;
let tabs=[{h:["start"],p:0}],ti=0,editing=null;
const tab=()=>tabs[ti],cur=()=>tab().h[tab().p];

/* ---------- Đọc và kiểm tra file sách ---------- */
const plain=e=>e.textContent.replace(/\s+/g," ").trim(),headT=plain;
const MATH=/\\\([\s\S]*?\\\)|\$\$[\s\S]*?\$\$/g;
const COVER=/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+\/=]+$/;
/* Chỉ giữ đúng các trường cần dùng, mọi thứ còn lại trong file bị bỏ qua. Sai dạng thì báo lỗi rõ chỗ. */
function readBook(j){const bad=m=>{throw new Error(m)},str=(v,m,max)=>{if(typeof v!=="string"||!v.trim())bad(m);return v.normalize("NFC").replace(/\s+/g," ").trim().slice(0,max||4000)};
  if(!j||j.type!=="kivora-library-book"||!j.book)bad("Đây không phải file sách của Library.");const b=j.book;
  if(typeof b.id!=="string"||!/^[a-z0-9-]{1,60}$/.test(b.id))bad("File thiếu mã sách.");if(!Array.isArray(b.chapters)||!b.chapters.length)bad("File không có chương nào.");
  const ids=new Set(),o={id:b.id,title:str(b.title,"File thiếu tên sách.",200),author:typeof b.author==="string"?b.author.trim().slice(0,200):"",cover:typeof b.cover==="string"&&COVER.test(b.cover)?b.cover:"",fig:fg(b.fig),parts:(Array.isArray(b.parts)?b.parts:[]).filter(p=>p&&typeof p.title==="string"&&Array.isArray(p.chapters)).map(p=>({title:p.title.slice(0,200),chapters:p.chapters.map(Number)})),chapters:[]};
  for(const c of b.chapters){const n=Number(c&&c.n);if(!Number.isInteger(n)||n<0)bad("Có chương thiếu số thứ tự.");if(o.chapters.some(x=>x.n===n))bad("Chương "+n+" bị lặp trong file.");if(!Array.isArray(c.notes))bad("Chương "+n+" không có ghi chú.");
    o.chapters.push({n,fig:fg(c.fig),title:str(c.title,"Chương "+n+" thiếu tên.",300),notes:c.notes.map(x=>{const id=str(x&&x.id,"Chương "+n+" có ghi chú thiếu mã.",40);if(!/^[A-Za-z0-9_-]+$/.test(id)||ids.has(id))bad("Mã ghi chú "+id+" không hợp lệ hoặc bị lặp.");ids.add(id);
      return{id,title:str(x.title,"Ghi chú "+id+" thiếu tên.",300).replace(/[\[\]|]/g," "),short:typeof x.short==="string"?x.short.replace(/[\[\]|\s]+/g," ").trim().slice(0,60):"",fig:fg(x.fig),text:str(x.text,"Ghi chú "+id+" thiếu nội dung."),example:typeof x.example==="string"?x.example.trim().slice(0,4000):"",links:(Array.isArray(x.links)?x.links:[]).filter(l=>l&&typeof l.to==="string"&&typeof l.why==="string").map(l=>({to:l.to,why:l.why.trim().slice(0,1000)}))}})})}
  o.chapters.sort((a,b)=>a.n-b.n);return o}
/* Hình SVG trong file sách: chỉ giữ các thẻ và thuộc tính vẽ, bỏ mọi thứ khác trước khi đưa vào trang */
const fg=v=>typeof v==="string"&&v.length<4e4&&/^<svg /.test(v)?v:"";
const FT=/^(svg|g|path|rect|circle|text)$/,FA=/^(viewBox|class|d|x|y|cx|cy|r|rx|width|height|transform|stroke-width)$/i;
function figDom(v){v=fg(v);if(!v)return null;const g=new DOMParser().parseFromString(v,"text/html").querySelector("svg");if(!g)return null;
  for(const e of [g,...g.querySelectorAll("*")]){if(!FT.test(e.localName)){e.remove();continue}for(const a of [...e.attributes])if(!(a.name==="aria-label"||(FA.test(a.name)&&/^[\w\s.,()+-]*$/.test(a.value))))e.removeAttribute(a.name)}
  g.setAttribute("role","img");const f=el("figure","fig");f.append(document.importNode(g,true));return f}
const nIdeas=b=>b.chapters.reduce((s,c)=>s+c.notes.length,0);
const live=()=>Object.values(books).filter(b=>b&&!b.del&&Array.isArray(b.chapters)).sort((a,b)=>a.title.localeCompare(b.title,"vi"));
function ilink(id,txt){const a=el("a","il",txt);a.dataset.id=id;a.href="#/"+encodeURIComponent(id);if(!N.has(id))a.classList.add("no");return a}

/* ---------- Dựng chỉ mục ---------- */
/* Mã ghi chú: b:<sách>, c:<sách>:<chương>, i:<sách>:<ý> */
function build(){const N2=new Map(),nm=new Set(),uniq=(t,b)=>{let x=t;if(nm.has(low(x)))x+=" ("+b+")";while(nm.has(low(x)))x+=" ·";nm.add(low(x));return x};
  const L=live();let ni=0;for(const b of L){const bid="b:"+b.id;N2.set(bid,{id:bid,kind:"bk",title:uniq(b.title,b.author||"sách"),subj:b.title,bk:b,out:new Map(),src:new Set(),text:b.author,ks:[]})}
  for(const b of L){const bid="b:"+b.id,B=N2.get(bid);
    for(const c of b.chapters){const cid="c:"+b.id+":"+c.n,cn="Chương "+c.n;const C={id:cid,kind:"ch",title:uniq(cn+" – "+c.title,b.title),cn,no:c.n,subj:B.title,bid,out:new Map(),src:new Set([bid]),text:"",ks:[]};N2.set(cid,C);B.ks.push(cid);
      for(const x0 of c.notes){const id="i:"+b.id+":"+x0.id,ed=eOf(id),x=ed?{...x0,...ed.edit.f}:x0;N2.set(id,{id,kind:"k",title:uniq(x.title,b.title),subj:B.title,bid,cid,cn,x,sh:x.short||"",out:new Map(),src:new Set([cid]),text:x.text+" "+x.example+(x.short?" "+x.short:"")});C.ks.push(id);ni++}}
    /* mối liên quan là hai chiều nên ghi lý do ở cả hai đầu; "to" dạng "<sách>:<ý>" là nối sang sách khác, sách đó chưa có trên kệ thì bỏ qua */
    for(const c of b.chapters)for(const x of c.notes)for(const l of x.links){const a=N2.get("i:"+b.id+":"+x.id),z=N2.get("i:"+(l.to.includes(":")?l.to:b.id+":"+l.to));if(!z||z===a)continue;a.out.set(z.id,l.why);z.out.set(a.id,l.why)}}
  /* phần người dùng sửa ở các mối nối: bản sửa sau cùng được dùng, chuỗi rỗng nghĩa là bỏ nối */
  for(const o of Object.values(own).filter(o=>o.edit&&!o.del).sort((a,b)=>a.updated-b.updated)){const a=N2.get(o.id.slice(2));if(!a)continue;for(const [i,w] of Object.entries(o.edit.l||{})){const z=N2.get(i);if(!z)continue;if(w){a.out.set(i,w);z.out.set(a.id,w)}else{a.out.delete(i);z.out.delete(a.id)}}}
  for(const n of N2.values())if(n.kind==="k"&&n.out.size)n.text+=" "+[...n.out.values()].join(" ");
  N=N2;built=true;syncOwn();status(L.length?`${L.length} sách · ${ni} ý chính`:"Chưa có sách nào")}
/* Ghép ghi chú của người dùng vào mạng, tính lại liên kết ngược */
const xOf=id=>own["x:"+id],eOf=id=>{const o=own["e:"+id];return o&&!o.del&&o.edit?o:null};
function syncOwn(){for(const [id,n] of [...N])if(n.kind==="me")N.delete(id);
  for(const o of Object.values(own))if(!o.del&&!/^[xe]:/.test(o.id))N.set(o.id,{id:o.id,kind:"me",title:o.title,subj:MINE,out:new Map(),src:new Set(),text:o.body,created:o.created});
  byTitle=new Map();for(const n of N.values())if(!byTitle.has(low(n.title)))byTitle.set(low(n.title),n.id);for(const n of N.values())if(n.sh&&!byTitle.has(low(n.sh)))byTitle.set(low(n.sh),n.id);
  for(const n of N.values()){n.un=[];n.mine=new Map();const o=n.kind==="me"?own[n.id]:xOf(n.id);if(!o||o.del)continue;
    for(const m of o.body.matchAll(/\[\[([^\[\]|]+)(?:\|[^\[\]]*)?\]\]/g)){const id=resolve(m[1]);if(!id){n.un.push(m[1].trim());continue}if(id===n.id||n.mine.has(id))continue;
      const s=o.body.lastIndexOf("\n",m.index)+1,e=(o.body.indexOf("\n",m.index)+1||o.body.length+1)-1;n.mine.set(id,[o.body.slice(Math.max(s,m.index-70),m.index),m[0],o.body.slice(m.index+m[0].length,Math.min(e,m.index+m[0].length+90))])}}
  back=new Map();for(const n of N.values())for(const M of [n.mine,n.out])for(const [id,w] of M){const s=M===n.mine?w:null;if(!back.has(id))back.set(id,new Map());const b=back.get(id);if(!b.has(n.id)||(!b.get(n.id)&&s))b.set(n.id,s)}
  renderFiles();renderRight()}
const resolve=t=>byTitle.get(low(t))||null;
const outs=n=>new Set([...(n.mine||new Map()).keys(),...n.out.keys()].filter(i=>N.has(i)));
const lab=n=>n.sh||n.title;
/* các phần của sách, mỗi phần gồm vài chương; sách không chia phần thì trả về null */
const partsOf=B=>{const P=(B.bk.parts||[]).map((p,i)=>({id:B.id+"/p"+i,t:p.title,ks:B.ks.filter(k=>p.chapters.includes(N.get(k).no))})).filter(p=>p.ks.length);if(!P.length)return null;const got=new Set(P.flatMap(p=>p.ks)),rest=B.ks.filter(k=>!got.has(k));if(rest.length)P.push({id:B.id+"/px",t:"Chương khác",ks:rest});return P};
const chap=n=>n.kind==="k"?lab(n):n.cn||n.title;
/* chỗ của ý m khi đứng ở ý n: khác sách thì ghi thêm tên sách */
const whereK=(m,n)=>m.cn+(m.bid!==n.bid?" · "+m.subj:"");
const place=n=>n.kind==="me"?MINE:n.kind==="k"?n.cn+(live().length>1?" · "+n.subj:""):n.kind==="ch"?n.subj:"Sách";

/* ---------- Cột trái ---------- */
const openF=new Set(LSg("kv-lib-open",[MINE]));
function row(label,icon,cnt){const b=el("button","tr");if(icon)b.append(ic(icon));b.append(el("span","",label));if(cnt!=null)b.append(el("small","",cnt));return b}
function renderFiles(){const F=$("files"),st=F.scrollTop;F.textContent="";
  const fd=(par,key,label,cnt,fill)=>{const b=row(label,"chevron-right",cnt),k=el("div","kids");const set=o=>{b.setAttribute("aria-expanded",o);k.hidden=!o;if(o&&!k.childNodes.length)fill(k)};
    b.onclick=()=>{const o=!openF.has(key);o?openF.add(key):openF.delete(key);LSs("kv-lib-open",[...openF]);set(o)};par.append(b,k);set(openF.has(key));return b};
  const file=(par,n,l)=>{const b=row(l||n.title);b.dataset.id=n.id;b.title=n.title;par.append(b)};
  const vi=new Intl.Collator("vi",{numeric:true}),A=[...N.values()].sort((a,b)=>vi.compare(a.title,b.title));
  const s=row("Kệ sách","books");s.dataset.id="start";F.append(s);
  const me=A.filter(n=>n.kind==="me");fd(F,MINE,MINE,me.length,k=>{me.forEach(n=>file(k,n));if(!me.length)k.append(el("div","pt","Chưa có ghi chú nào"))});
  for(const b of A.filter(n=>n.kind==="bk"))fd(F,b.id,b.title,b.ks.length,k=>{file(k,b,"Trang sách");
    const chs=(k,ks)=>{for(const c of ks.map(i=>N.get(i)))fd(k,c.id,c.title,c.ks.length,z=>{file(z,c,"Cả chương");c.ks.forEach(i=>{file(z,N.get(i),lab(N.get(i)));z.lastChild.classList.add("wr")})})};
    const P=partsOf(b);if(P)for(const p of P)fd(k,p.id,p.t,p.ks.length,z=>chs(z,p.ks)).classList.add("wr");else chs(k,b.ks)});
  F.scrollTop=st;markFile()}
function markFile(){document.querySelectorAll("#files .tr[data-id]").forEach(b=>b.classList.toggle("on",b.dataset.id===cur()))}
$("files").onclick=e=>{const b=e.target.closest("[data-id]");if(b)go(b.dataset.id,{nt:e.ctrlKey||e.metaKey})};
function pane(s){$("files").hidden=s;$("search").hidden=!s;$("tSearch").classList.toggle("on",s);$("tFiles").classList.toggle("on",!s);if(s){showL(true);$("sq").focus()}}
$("tFiles").onclick=()=>pane(false);$("tSearch").onclick=()=>pane(true);
$("tFold").onclick=()=>{openF.clear();LSs("kv-lib-open",[]);renderFiles()};
let sT;$("sq").oninput=()=>{clearTimeout(sT);sT=setTimeout(doSearch,180)};
const bodyOf=n=>n.text+(n.kind!=="me"&&xOf(n.id)&&!xOf(n.id).del?" "+xOf(n.id).body:"");
function doSearch(){const q=$("sq").value.trim(),R=$("sr");R.textContent="";if(q.length<2)return;const acc=/[^\x00-\x7f]/.test(q),nz=s=>acc?s.normalize("NFC").toLowerCase():fold(s),f=nz(q),L=[];
  for(const n of N.values()){const t=bodyOf(n).normalize("NFC");const h=nz(t),inT=nz(n.title).includes(f),at=[];for(let i=h.indexOf(f);i>=0&&at.length<30;i=h.indexOf(f,i+f.length))at.push(i);if(inT||at.length)L.push([n,t,at,inT])}
  L.sort((a,b)=>b[3]-a[3]||b[2].length-a[2].length);
  R.append(el("div","pt",L.length?`${L.length} ghi chú`:"Không tìm thấy. Thử từ ngắn hơn."));
  for(const [n,t,at] of L.slice(0,60)){const d=el("div","res"),b=el("button","rt",lab(n));b.dataset.id=n.id;d.append(b);if(n.sh)d.append(el("small","sub",n.cn+" · "+n.title));for(const i of at.slice(0,2)){const s=snip([(i>50?"…":"")+t.slice(Math.max(0,i-50),i),t.slice(i,i+q.length),t.slice(i+q.length,i+q.length+80)]);s.dataset.id=n.id;s.dataset.q=t.slice(i,i+q.length);d.append(s)}R.append(d)}}
$("sr").onclick=e=>{const b=e.target.closest("[data-id]");if(b)go(b.dataset.id,{find:b.dataset.q})};
function snip(s){const b=el("button","sn");b.append(s[0],el("mark","",s[1].replace(/^\[\[(?:[^|\]]*\|)?|\]\]$/g,"")),s[2]);return b}

/* ---------- Cột phải ---------- */
let LG=null;
function renderRight(){const B=$("rb");if(LG){LG.stop();LG=null}B.textContent="";const id=cur(),n=N.get(id);$("sB").textContent=$("sW").textContent="";
  if(!n){B.append(el("div","pt","Mở một ghi chú để xem ghi chú nào nhắc đến nó."));return}
  const bk=[...(back.get(id)||new Map())].filter(([i])=>N.has(i)),o=outs(n);
  $("sB").textContent=bk.length+" liên kết ngược";$("sW").textContent=(bodyOf(n).match(/\S+/g)||[]).length.toLocaleString("vi")+" từ";
  if($("R").hidden)return;
  const near=[...new Set([...(n.mine?n.mine.keys():[]),...bk.map(x=>x[0]),...o,...n.src,...(n.ks||[])])].slice(0,36);
  if(near.length){B.append(el("div","pt","Bản đồ quanh ghi chú này"));const w=el("div");w.id="lg";const c=el("canvas");w.append(c);B.append(w);const S=new Set([id,...near]);LG=new Graph(c,[...S],edgesIn(S,true),{focus:id,small:true})}
  const h=el("div","pt");h.append("Liên kết ngược",el("span","",bk.length));B.append(h);
  if(!bk.length)B.append(el("div","pt","Chưa có ghi chú nào nhắc đến đây."));
  bk.sort((a,b)=>(N.get(a[0]).kind==="me"?0:1)-(N.get(b[0]).kind==="me"?0:1));
  const show=(L)=>{for(const [i,s] of L){const d=el("div","res"),m=N.get(i),t=el("button","rt",lab(m));t.dataset.id=i;d.append(t);if(m.kind!=="me"){const z=el("small","",place(m));z.style.cssText="padding-left:6px;color:var(--soft)";d.append(z)}if(s){const q=snip(s);q.dataset.id=i;q.dataset.to=id;d.append(q)}B.append(d)}};
  show(bk.slice(0,25));if(bk.length>25){const m=el("button","bt","Xem thêm "+(bk.length-25));m.onclick=()=>{m.remove();const rest=[...B.children].filter(x=>x.dataset.ol);show(bk.slice(25));B.append(...rest)};B.append(m)}
  const hs=[...document.querySelectorAll("#view .pg :is(h2,h3)")];if(hs.length>1){const p=el("div","pt","Dàn ý");p.dataset.ol=1;B.append(p);for(const x of hs){const r=row(x.dataset.sh||plain(x));r.dataset.ol=1;if(x.tagName==="H3")r.style.paddingLeft="24px";r.onclick=()=>{x.scrollIntoView({block:"start"});if(narrow())showR(false)};B.append(r)}}}
$("rb").onclick=e=>{const b=e.target.closest("[data-id]");if(b){if(narrow())showR(false);go(b.dataset.id,{flash:b.dataset.to,nt:e.ctrlKey||e.metaKey})}};
function scr(){const s=$("scrim");s.className=(narrow()&&!$("R").hidden?"on r":"")+(phone()&&!$("L").hidden?" on l":"")}
function showL(v){$("L").hidden=!v;if(v&&phone())$("R").hidden=true;scr()}
function showR(v){$("R").hidden=!v;if(v&&phone())$("L").hidden=true;scr();renderRight()}
$("scrim").onclick=()=>{if(phone())showL(false);if(!$("R").hidden)showR(false)};

/* ---------- Markdown cho ghi chú của người dùng ---------- */
function mdInline(s){const keep=[],K=h=>"\u0001"+(keep.push(h)-1)+"\u0002";
  s=s.replace(MATH,m=>K(esc(m))).replace(/`([^`]+)`/g,(m,c)=>K("<code>"+esc(c)+"</code>"));
  s=s.replace(/\[\[([^\[\]|]+)(?:\|([^\[\]]*))?\]\]/g,(m,t,a)=>{const id=resolve(t);return K(`<a class="il${id?"":" no"}" ${id?`data-id="${esc(id)}"`:`data-new="${esc(t.trim())}"`} href="#">${esc(a||t)}</a>`)});
  s=s.replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g,(m,t,u)=>K(`<a href="${esc(u)}" target="_blank" rel="noopener">${esc(t)}</a>`));
  s=esc(s).replace(/\*\*(.+?)\*\*/g,"<b>$1</b>").replace(/(^|[^*])\*([^*\s][^*]*?)\*/g,"$1<i>$2</i>").replace(/==(.+?)==/g,"<mark>$1</mark>").replace(/~~(.+?)~~/g,"<s>$1</s>").replace(/(^|\s)#([\p{L}\d_\-\/]+)/gu,'$1<span class="tag">#$2</span>');
  for(let i=0;i<3;i++)s=s.replace(/\u0001(\d+)\u0002/g,(m,i)=>keep[i]);return s}
function md(src){const L=String(src).normalize("NFC").replace(/\r/g,"").split("\n"),o=[];let i=0;
  const li=/^(\s*)([-*+]|\d+[.)])\s+(.*)$/;
  while(i<L.length){let l=L[i],m;
    if(!l.trim()){i++;continue}
    if(/^```/.test(l)){const b=[];i++;while(i<L.length&&!/^```/.test(L[i]))b.push(L[i++]);i++;o.push("<pre><code>"+esc(b.join("\n"))+"</code></pre>");continue}
    if(/^\$\$/.test(l.trim())){const b=[l];while(!/\$\$\s*$/.test(b.join("\n").trim().slice(2))&&i+1<L.length)b.push(L[++i]);i++;o.push("<p>"+esc(b.join("\n"))+"</p>");continue}
    if(m=l.match(/^(#{1,4})\s+(.*)$/)){const h=Math.min(4,m[1].length+1);o.push(`<h${h}>${mdInline(m[2])}</h${h}>`);i++;continue}
    if(/^\s*(---+|\*\*\*+)\s*$/.test(l)){o.push("<hr>");i++;continue}
    if(/^>/.test(l)){const b=[];while(i<L.length&&/^>/.test(L[i]))b.push(L[i++].replace(/^>\s?/,""));const c=b[0].match(/^\[!(\w+)\][+-]?\s*(.*)$/);
      o.push(c?`<div class="call ${/tip|important/i.test(c[1])?"imp":/example/i.test(c[1])?"ex":""}"><div class="ct">${mdInline(c[2]||c[1])}</div>${md(b.slice(1).join("\n"))}</div>`:"<blockquote>"+md(b.join("\n"))+"</blockquote>");continue}
    if(/^\|.*\|\s*$/.test(l)&&/^\|[\s:|-]+\|\s*$/.test(L[i+1]||"")){const c=r=>r.trim().slice(1,-1).split("|"),h=c(l);i+=2;const b=[];while(i<L.length&&/^\|.*\|\s*$/.test(L[i]))b.push(c(L[i++]));
      o.push(`<div class="tw"><table><thead><tr>${h.map(x=>"<th>"+mdInline(x.trim())+"</th>").join("")}</tr></thead><tbody>${b.map(r=>"<tr>"+r.map(x=>"<td>"+mdInline(x.trim())+"</td>").join("")+"</tr>").join("")}</tbody></table></div>`);continue}
    if(li.test(l)){const st=[];let h="";while(i<L.length&&(m=L[i].match(li))){const d=m[1].replace(/\t/g,"  ").length,t=/\d/.test(m[2])?"ol":"ul";
        while(st.length&&st[st.length-1].d>d)h+=`</li></${st.pop().t}>`;
        if(!st.length||st[st.length-1].d<d){st.push({d,t});h+=`<${t}>`}else h+="</li>";
        const ck=m[3].match(/^\[( |x)\]\s+(.*)$/i);h+="<li>"+(ck?(ck[1]===" "?"☐ ":"☑ ")+mdInline(ck[2]):mdInline(m[3]));i++}
      while(st.length)h+=`</li></${st.pop().t}>`;o.push(h);continue}
    const b=[];while(i<L.length&&L[i].trim()&&!/^(#{1,4}\s|>|```|\$\$)/.test(L[i])&&!li.test(L[i]))b.push(mdInline(L[i++]));if(b.length)o.push("<p>"+b.join("<br>")+"</p>");else i++}
  return o.join("\n")}

/* ---------- Trang ghi chú ---------- */
let G=null;
function mj(e){let n=0;(function go(){if(!e.isConnected)return;if(window.MathJax&&MathJax.typesetPromise)MathJax.typesetPromise([e]).catch(()=>{});else if(n++<60)setTimeout(go,250)})()}
function props(n){const p=el("div","prop");p.append(el("b","","Thuộc tính"));const add=(i,k,v)=>{const d=el("div"),s=el("span");s.append(...v);d.append(ic(i),el("span","",k),s);p.append(d)};
  if(n.kind==="bk"){if(n.bk.author)add("user","tác giả",[n.bk.author]);add("list","nội dung",[n.ks.length+" chương, "+nIdeas(n.bk)+" ý chính"])}
  else{add("book","sách",[ilink(n.bid,N.get(n.bid).title)]);if(n.kind==="k")add("bookmark","chương",[ilink(n.cid,N.get(n.cid).title)])}
  return p}
const exBox=t=>{const d=el("div","call ex"),h=el("div","ct");h.append(ic("quote"),"Ví dụ trong sách");d.append(h,el("p","",t));return d};
const hasOwn=id=>{const x=xOf(id);return x&&!x.del&&x.body.trim()};
function bodyDom(n){const w=el("div");
  if(n.kind==="me"){w.innerHTML=md(own[n.id].body);return w}
  if(n.kind==="k"){w.append(el("p","",n.x.text));const fd=figDom(n.x.fig);if(fd)w.append(fd);if(n.x.example)w.append(exBox(n.x.example));
    const L=[...n.out].filter(([i])=>N.has(i));if(L.length){w.append(el("h2","","Ý liên quan"));for(const [i,why] of L){const m=N.get(i),d=el("div","rel"),t=el("div");const a=ilink(i,lab(m));a.title=m.title;t.append(a," ",el("small","",whereK(m,n)));d.append(t,el("p","",why));w.append(d)}}
    return w}
  if(n.kind==="ch"){const cf=figDom((N.get(n.bid).bk.chapters.find(c=>c.n===n.no)||{}).fig);if(cf)w.append(cf);for(const i of n.ks){const m=N.get(i),h=el("h2","ih",m.title);h.dataset.sh=lab(m);const k=el("p","kick");k.append(ilink(i,m.sh||"Mở ý này"));w.append(h,k,el("p","",m.x.text));const mf=figDom(m.x.fig);if(mf)w.append(mf);if(m.x.example)w.append(exBox(m.x.example));if(hasOwn(i)){const o=el("p","lead");o.append(ic("pencil")," Bạn đã viết thêm ở ý này");w.append(o)}}return w}
  const bf=figDom(n.bk.fig);if(bf)w.append(bf);w.append(el("h2","","Các chương"));
  const list=ks=>{const o=el("ol","toc");for(const i of ks){const c=N.get(i),l=el("li");l.value=c.no;l.append(ilink(i,c.title.replace(/^Chương \d+ – /,"")));o.append(l)}w.append(o)},P=partsOf(n);
  if(P)for(const p of P){w.append(el("h3","pth",p.t));list(p.ks)}else list(n.ks);return w}
function cover(b){if(b.cover){const i=el("img");i.src=b.cover;i.alt="Bìa sách "+b.title;return i}return el("span","noc",b.title)}
/* Màn hình đầu: kệ sách */
function startDom(p){const h=el("div","shh"),b=el("button","bt pri");b.append(ic("file-import")," Nhập sách");b.dataset.a="import";h.append(el("h1","","Kệ sách"),b);p.append(h);const L=live();
  if(!L.length){const w=el("div","call");w.append(el("div","ct",loading?"Đang tải sách…":"Kệ sách đang trống"));
    if(!loading){w.append(el("p","",!user&&FBA?"Đăng nhập cùng tài khoản với Vault để thấy sách của bạn.":"Bấm Nhập sách rồi chọn file .json của cuốn sách. Sách được lưu trong tài khoản của bạn."));if(!user&&FBA){const g=el("button","bt","Đăng nhập");g.onclick=()=>gate();w.append(g)}}
    p.append(w);return}
  const g=el("div","shelf");for(const k of L){const c=el("button","bk"),f=el("span","cv");f.append(cover(k));c.append(f,el("b","",k.title),el("small","",k.author));c.dataset.go="b:"+k.id;c.onclick=e=>go(c.dataset.go,{nt:e.ctrlKey||e.metaKey});g.append(c)}p.append(g)}

/* ---------- Sửa ý chính đã soạn ---------- */
function relink(old,nw){for(const x of Object.values(own)){if(x.del||!x.body)continue;const b=x.body.replace(/\[\[([^\[\]|]+)((?:\|[^\[\]]*)?)\]\]/g,(m,t,a)=>low(t)===low(old)?"[["+nw+a+"]]":m);if(b!==x.body){own[x.id]={...x,body:b,updated:Date.now()};putOwn(x.id)}}}
function fixForm(p,n){const eid="e:"+n.id,F={},L=new Map([...n.out].filter(([i])=>N.has(i))),was=new Map(L);
  p.append(el("h2","fxh","Sửa ý này"));
  const area=(par,label,v)=>{const l=el("label","fl",label),t=el("textarea","inp");t.value=v;t.rows=1;l.append(t);par.append(l);const fit=()=>{t.style.height="auto";t.style.height=t.scrollHeight+3+"px"};t.addEventListener("input",()=>{fit();eF=save});setTimeout(fit);return t};
  F.title=area(p,"Tên ý",n.title);F.sh=area(p,"Tên ngắn, dùng cho liên kết và bản đồ",n.sh);F.text=area(p,"Nội dung",n.x.text);F.example=area(p,"Ví dụ trong sách",n.x.example||"");
  if(L.size){p.append(el("div","pt","Lý do nối với ý liên quan"));for(const [i,w] of L){const m=N.get(i),d=el("div","rel"),t=area(d,m.title+" ("+whereK(m,n)+")",w),b=el("button","bt","Bỏ nối");t.addEventListener("input",()=>L.set(i,t.value.trim()||was.get(i)));b.onclick=()=>{const off=L.get(i)==="";L.set(i,off?t.value.trim()||was.get(i):"");t.disabled=!off;d.style.opacity=off?"":".5";b.textContent=off?"Bỏ nối":"Nối lại";eF=save};d.append(b);p.append(d)}}
  function save(){const f={text:F.text.value.trim()||n.x.text,example:F.example.value.trim()};let t=F.title.value.replace(/[\[\]|\n]/g," ").replace(/\s+/g," ").trim()||n.title;if(low(t)!==low(n.title))t=freeName(t);f.title=t===n.title?n.x.title:t;let h=F.sh.value.replace(/[\[\]|\s]+/g," ").trim()||n.sh;if(low(h)!==low(n.sh))h=freeName(h);if(h)f.short=h;
    const o=own[eid],l={...(o&&!o.del&&o.edit?o.edit.l:{})};for(const [i,w] of L)if(w!==was.get(i))l[i]=w;
    own[eid]={id:eid,title:"",body:"",edit:{f,l},created:o&&o.created||Date.now(),updated:Date.now()};putOwn(eid);if(t!==n.title)relink(n.title,t);if(n.sh&&h!==n.sh)relink(n.sh,h);build()}
  const r=el("div","rw"),c=el("button","bt","Huỷ"),k=el("button","bt pri","Lưu");
  if(eOf(n.id)){const g=el("button","bt","Về bản gốc");g.style.marginRight="auto";g.onclick=()=>{eF=null;const old=n.title,osh=n.sh;own[eid]={id:eid,title:"",body:"",del:true,updated:Date.now()};putOwn(eid);build();const m=N.get(n.id);if(m){if(m.title!==old)relink(old,m.title);if(osh&&m.sh&&m.sh!==osh)relink(osh,m.sh);syncOwn()}editing=null;render();toast("Đã trả về bản gốc")};r.append(g)}
  c.onclick=()=>{eF=null;editing=null;render()};k.onclick=()=>{const ch=!!eF;flushEd();editing=null;render();if(ch)toast("Đã lưu")};r.append(c,k);p.append(r)}

/* ---------- Nhập sách ---------- */
function importBook(){if(FBA&&!user){toast("Đăng nhập trước để sách được lưu vào tài khoản");gate();return}
  const f=el("input");f.type="file";f.accept=".json,application/json";f.style.display="none";document.body.append(f);f.oncancel=()=>f.remove();
  f.onchange=async()=>{const x=f.files[0];f.remove();if(!x)return;let b;try{if(x.size>5e6)throw new Error("File quá lớn.");let j;try{j=JSON.parse(await x.text())}catch(e){throw new Error("File này không đọc được, có thể đã bị lỗi khi tải về.")}
      b=readBook(j);if(new TextEncoder().encode(JSON.stringify(b)).length>9e5)throw new Error("Sách quá lớn để lưu vào tài khoản. Thử file có ảnh bìa nhỏ hơn.")}
    catch(e){const d=el("div","box pad");d.style.maxWidth="420px";d.append(el("h3","","Chưa nhập được sách"),el("p","",e.message));const r=el("div","rw"),c=el("button","bt","Đóng");r.append(c);d.append(r);const z=over(d);c.onclick=()=>z();c.focus();return}
    const old=books[b.id]&&!books[b.id].del,d=el("div","box pad");d.style.maxWidth="420px";d.append(el("h3","","Nhập “"+b.title+"”?"),el("p","",(b.author?b.author+" · ":"")+b.chapters.length+" chương · "+nIdeas(b)+" ý chính"),el("p","",(old?"Sách này đã có trên kệ, bản mới sẽ thay bản cũ. Ghi chú bạn tự viết và các ý bạn đã sửa vẫn được giữ. ":"")+(user?"Lưu vào tài khoản "+(user.email||"của bạn")+".":"Chỉ lưu trên máy này.")));
    const r=el("div","rw"),c=el("button","bt","Để sau"),k=el("button","bt pri",old?"Thay bản cũ":"Nhập sách");r.append(c,k);d.append(r);const z=over(d);c.onclick=()=>z();k.focus();
    k.onclick=()=>{z();books[b.id]={...b,updated:Date.now()};putBook(b.id);openF.add("b:"+b.id);LSs("kv-lib-open",[...openF]);build();go("b:"+b.id);toast("Đã nhập "+nIdeas(b)+" ý chính")}};f.click()}
function render(opt={}){flushEd();if(G){G.stop();G=null}popHide();const V=$("view"),id=cur();V.textContent="";V.scrollTop=0;
  const n=N.get(id);$("bE").hidden=!n;$("bM").hidden=!n||(n.kind!=="me"&&n.kind!=="bk");$("bB").disabled=tab().p<1;$("bF").disabled=tab().p>=tab().h.length-1;$("bE").classList.toggle("on",!!editing);
  $("crumb").textContent=n?(n.kind==="k"?n.subj+" / "+n.cn+" / ":n.kind==="bk"?"":n.subj+" / ")+lab(n):id==="graph"?"Bản đồ ghi chú":"";
  document.title=(n?n.title:id==="graph"?"Bản đồ ghi chú":"Library")+" · Kivora Labs";
  if(id==="graph"){graphView(V)}
  else if(id==="empty"){const e=el("div","empty");for(const [t,a] of [["Tạo ghi chú mới","new"],["Mở nhanh một ghi chú","switch"],["Xem bản đồ ghi chú","graph"]]){const b=el("button","",t);b.dataset.a=a;e.append(b)}V.append(e)}
  else{const p=el("article","pg");V.append(p);
    if(!n){if(id==="start")startDom(p);else p.append(el("p","",built&&!loading?"Không còn ghi chú này.":"Đang mở…"))}
    else if(n.kind==="me"){if(editing){const t=el("input","ttl");t.value=n.title;t.setAttribute("aria-label","Tên ghi chú");t.onchange=()=>rename(n.id,t);t.onkeydown=e=>{if(e.key==="Enter"){e.preventDefault();p.querySelector("textarea").focus()}};p.append(t);editor(p,n.id);if(opt.name){t.focus();t.select()}}
      else{p.append(el("h1","",n.title));const b=bodyDom(n);if(!own[n.id].body.trim())b.append(el("p","lead","Ghi chú trống. Bấm nút bút chì để viết."));p.append(b)}}
    else{if(n.kind==="bk"){const c=el("div","bcv");c.append(cover(n.bk));p.append(c)}if(editing==="fix"&&n.kind==="k"){fixForm(p,n);renderTabs();markFile();renderRight();return}
      p.append(el("h1","",n.title),props(n));if(n.kind==="k"){const f=el("button","bt fixb");f.append(ic("edit")," Sửa ý này");f.onclick=()=>{flushEd();editing="fix";render()};p.querySelector(".prop").append(f)}p.append(bodyDom(n));const x=xOf(n.id),w=el("section","own"),h=el("div","oh");h.append("Ghi chú của bạn");w.append(h);
      if(editing)editor(w,"x:"+n.id);else{const has=x&&!x.del&&x.body.trim();if(has){const d=el("div");d.innerHTML=md(x.body);w.append(d)}const b=el("button","bt",has?"Sửa":"Viết thêm bằng lời của bạn");b.dataset.a="edit";has?h.append(b):w.append(b)}
      p.append(w);if(editing)setTimeout(()=>w.scrollIntoView({block:"center"}))}
    mj(p);
    if(opt.sec)setTimeout(()=>{const h=[...p.querySelectorAll("h2")].find(x=>headT(x)===opt.sec);if(h)h.scrollIntoView({block:"start"})},80);
    if(opt.flash||opt.find)setTimeout(()=>{let t=opt.flash&&[...p.querySelectorAll("a.il")].find(a=>a.dataset.id===opt.flash&&!a.closest(".prop"));if(!t&&opt.find){const w=document.createTreeWalker(p,4);let z;while(z=w.nextNode())if(z.data.toLowerCase().includes(opt.find.toLowerCase())){t=z.parentElement;break}}
      if(t){for(let d=t.closest("details");d;d=d.parentElement.closest("details"))d.open=true;t.scrollIntoView({block:"center"});if(t.classList.contains("il"))t.classList.add("flash")}},60)}
  renderTabs();markFile();renderRight()}
function save(){LSs("kv-lib-tabs@"+acct,{tabs:tabs.map(t=>({h:t.h.slice(-30),p:Math.min(t.p,t.h.length-1,29)})),ti})}
function go(id,o={}){editing=null;if(o.nt){tabs.splice(ti+1,0,{h:[id],p:0});ti++}else if(cur()!==id){const t=tab();t.h=t.h.slice(0,t.p+1);if(t.h[t.p]==="empty")t.h.pop();t.h.push(id);if(t.h.length>30)t.h.shift();t.p=t.h.length-1}
  if(o.edit)editing=id;if(phone()){showL(false);$("R").hidden=true;scr()}render(o);save();try{history.replaceState(null,"",id==="start"?"#":"#/"+encodeURIComponent(id))}catch(e){}}
const tname=id=>N.has(id)?lab(N.get(id)):{graph:"Bản đồ ghi chú",start:"Kệ sách",empty:"Thẻ mới"}[id]||"…";
function renderTabs(){const B=$("tabl");B.textContent="";tabs.forEach((t,i)=>{const d=el("div","tab"+(i===ti?" on":""));d.setAttribute("role","tab");d.tabIndex=0;d.setAttribute("aria-selected",i===ti);d.append(el("span","",tname(t.h[t.p])));const x=el("button");x.setAttribute("aria-label","Đóng thẻ");x.append(ic("x"));
  const pick=()=>{if(i===ti)return;flushEd();editing=null;ti=i;render();save()};d.onclick=pick;d.onkeydown=e=>{if(e.key==="Enter"&&e.target===d)pick()};d.onauxclick=e=>{if(e.button===1)closeTab(i)};x.onclick=e=>{e.stopPropagation();closeTab(i)};d.append(x);B.append(d);if(i===ti&&B.scrollWidth>B.clientWidth)B.scrollLeft=d.offsetLeft-B.offsetLeft-40})}
function closeTab(i){flushEd();editing=null;tabs.splice(i,1);if(!tabs.length)tabs=[{h:["empty"],p:0}];if(ti>i||ti>=tabs.length)ti=Math.max(0,ti-1);render();save()}
document.addEventListener("click",e=>{const a=e.target.closest("a.il");if(!a)return;e.preventDefault();popHide();if(a.dataset.id)go(a.dataset.id,{nt:e.ctrlKey||e.metaKey});else if(a.dataset.new)create(a.dataset.new)});

/* Xem trước khi rê chuột */
let pT;function popHide(){clearTimeout(pT);const p=$("pop");if(p)p.remove()}
if(matchMedia("(hover:hover)").matches){document.addEventListener("mouseover",e=>{const a=e.target.closest&&e.target.closest("#view a.il[data-id]");if(!a){if(!(e.target.closest&&e.target.closest("#pop"))){clearTimeout(pT);pT=setTimeout(popHide,200)}return}
  clearTimeout(pT);pT=setTimeout(()=>{popHide();const n=N.get(a.dataset.id);if(!n||!a.isConnected)return;const p=el("div","pg");p.id="pop";p.style.padding="10px 16px";p.append(el("h1","",n.title));const b=bodyDom(n);[...b.childNodes].slice(0,6).forEach(x=>p.append(x));document.body.append(p);mj(p);const r=a.getBoundingClientRect(),dn=r.bottom+280<innerHeight;p.style.left=Math.max(8,Math.min(r.left,innerWidth-390))+"px";if(dn)p.style.top=r.bottom+6+"px";else p.style.bottom=innerHeight-r.top+6+"px"},400)})}

/* ---------- Viết ghi chú ---------- */
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
let eT=null,eF=null;function flushEd(){clearTimeout(eT);if(eF){const f=eF;eF=null;f()}}
function editor(par,oid){const tb=el("div","etb"),ta=el("textarea","ed");ta.value=own[oid]&&!own[oid].del?own[oid].body:"";ta.placeholder="Viết bằng lời của bạn. Gõ [[ để nối với ghi chú khác.";ta.setAttribute("aria-label","Nội dung ghi chú");
  const fit=()=>{ta.style.height="auto";ta.style.height=ta.scrollHeight+4+"px"};
  const chg=()=>{fit();eF=()=>{const o=own[oid]||{id:oid,title:"",created:Date.now()};if((o.del?"":o.body||"")===ta.value)return;own[oid]={...o,body:ta.value,updated:Date.now(),del:oid.startsWith("x:")&&!ta.value.trim()?true:undefined};putOwn(oid);syncOwn()};clearTimeout(eT);eT=setTimeout(flushEd,600)};
  const wrap=(a,b)=>{ta.focus();const s=ta.selectionStart,e=ta.selectionEnd,t=ta.value.slice(s,e);ta.setRangeText(a+t+b,s,e,"end");if(!t)ta.selectionStart=ta.selectionEnd=s+a.length;ta.dispatchEvent(new Event("input"))};
  const pre=x=>{ta.focus();const s=ta.value.lastIndexOf("\n",ta.selectionStart-1)+1;ta.setRangeText(x,s,s,"end");const c=ta.selectionStart;ta.selectionStart=ta.selectionEnd=Math.max(c,s+x.length);ta.dispatchEvent(new Event("input"))};
  for(const [t,l,f] of [["[[ ]]","Nối ghi chú",()=>wrap("[[","]]")],["B","In đậm",()=>wrap("**","**")],["I","In nghiêng",()=>wrap("*","*")],["==","Tô sáng",()=>wrap("==","==")],["H","Tiêu đề",()=>pre("## ")],["•","Danh sách",()=>pre("- ")]]){const b=el("button","",t);b.type="button";b.title=l;b.setAttribute("aria-label",l);b.onpointerdown=e=>e.preventDefault();b.onclick=f;tb.append(b)}
  const ok=el("button","","Xong");ok.style.cssText="margin-left:auto;padding:0 12px;color:var(--ac)";ok.dataset.a="edit";tb.append(ok);
  ta.oninput=()=>{chg();ac(ta)};ta.onkeydown=e=>acKey(e,ta);ta.onblur=()=>setTimeout(acHide,150);ta.onclick=()=>ac(ta);par.append(tb,ta);setTimeout(()=>{fit();ta.focus({preventScroll:true})})}
let AC=null;function acHide(){if(AC){AC.d.remove();AC=null}}
function caret(ta){const m=el("div"),c=getComputedStyle(ta);for(const k of ["fontFamily","fontSize","fontWeight","lineHeight","letterSpacing","padding"])m.style[k]=c[k];const r=ta.getBoundingClientRect();m.style.cssText+=`;position:fixed;visibility:hidden;white-space:pre-wrap;overflow-wrap:break-word;width:${r.width}px;left:${r.left}px;top:${r.top}px`;m.textContent=ta.value.slice(0,ta.selectionStart);const s=el("span","","\u200b");m.append(s);document.body.append(m);const q=s.getBoundingClientRect();m.remove();return q}
function find(q,lim){const f=fold(q.trim()),L=[];for(const n of N.values()){const t=fold(lab(n)),e=fold((n.cn||"")+" "+(n.sh?n.title:""));let s=!f?(n.kind==="me"?2:0)+((back.get(n.id)||new Map()).size)/1000:t===f?9:t.startsWith(f)?7:t.includes(" "+f)?5:t.includes(f)?4:e.includes(f)?3:f.split(" ").every(w=>(t+" "+e).includes(w))?2:-1;if(s>=0)L.push([s+(n.kind==="me"?.5:0)-t.length/500,n])}return L.sort((a,b)=>b[0]-a[0]).slice(0,lim).map(x=>x[1])}
function ac(ta){const p=ta.selectionStart,m=ta.value.slice(0,p).match(/\[\[([^\[\]\n|]*)$/);acHide();if(!m)return;const L=find(m[1],8);const d=el("div");d.id="ac";const it=L.map(n=>({t:lab(n),s:place(n)}));if(m[1].trim()&&!resolve(m[1]))it.push({t:m[1].trim(),s:"tạo mới khi bấm"});if(!it.length)return;
  AC={d,it,i:0,s:p-m[1].length,p,ta};it.forEach((x,i)=>{const b=el("button","pi"+(i?"":" on"));b.append(el("span","",x.t),el("small","",x.s));b.onpointerdown=e=>e.preventDefault();b.onclick=()=>acPick(i);d.append(b)});document.body.append(d);const r=caret(ta),dn=r.bottom+236<innerHeight;d.style.left=Math.max(6,Math.min(r.left,innerWidth-308))+"px";if(dn)d.style.top=r.bottom+4+"px";else d.style.bottom=innerHeight-r.top+4+"px"}
function acPick(i){const {ta,s,p,it}=AC;const e=ta.value.slice(p,p+2)==="]]"?p+2:p;ta.setRangeText(it[i].t+"]]",s,e,"end");acHide();ta.dispatchEvent(new Event("input"));ta.focus()}
function acKey(e,ta){if(!AC)return;if(e.key==="ArrowDown"||e.key==="ArrowUp"){e.preventDefault();AC.i=(AC.i+(e.key==="ArrowDown"?1:-1)+AC.it.length)%AC.it.length;[...AC.d.children].forEach((b,i)=>{b.classList.toggle("on",i===AC.i);if(i===AC.i)b.scrollIntoView({block:"nearest"})})}else if(e.key==="Enter"||e.key==="Tab"){e.preventDefault();acPick(AC.i)}else if(e.key==="Escape"){e.stopPropagation();acHide()}}
const freeName=t=>{t=t.replace(/[\[\]|\n]/g," ").replace(/\s+/g," ").trim()||"Chưa đặt tên";let x=t,i=1;while(byTitle.has(low(x)))x=t+" "+ ++i;return x};
function create(t,body){const id="m:"+uid(),nm=freeName(t||"Chưa đặt tên");flushEd();own[id]={id,title:nm,body:body||"",created:Date.now(),updated:Date.now()};putOwn(id);openF.add(MINE);syncOwn();go(id,{edit:true,name:!t})}
function rename(id,inp){const o=own[id],old=o.title,nw=low(inp.value)===low(old)?inp.value.trim()||old:freeName(inp.value);flushEd();own[id]={...own[id],title:nw,updated:Date.now()};putOwn(id);
  for(const x of Object.values(own)){if(x.del)continue;const b=x.body.replace(/\[\[([^\[\]|]+)((?:\|[^\[\]]*)?)\]\]/g,(m,t,a)=>low(t)===low(old)?"[["+nw+a+"]]":m);if(b!==x.body){own[x.id]={...x,body:b,updated:Date.now()};putOwn(x.id)}}
  inp.value=nw;const ta=document.querySelector(".pg textarea.ed");if(ta)ta.value=own[id].body;syncOwn();renderTabs();$("crumb").textContent=MINE+" / "+nw}
function daily(){const d=new Date(),t=[d.getFullYear(),d.getMonth()+1,d.getDate()].map(x=>String(x).padStart(2,"0")).join("-"),id=resolve(t);id?go(id):create(t)}

/* ---------- Lưu và đồng bộ ghi chú riêng ---------- */
const ODOC=id=>"lnote_"+encodeURIComponent(id).replace(/[^A-Za-z0-9_-]/g,"_").slice(0,900);let pend=new Set();
function putBook(id){pend.add("book:"+id);const a=acct;kset(DN,"books@"+a,books).catch(()=>toast("⚠ Chưa lưu được trên máy này"));LSs("kv-lib-pend@"+a,[...pend]);push()}
function putOwn(id){pend.add(id);const a=acct;kset(DN,"own@"+a,own).catch(()=>toast("⚠ Chưa lưu được trên máy này"));LSs("kv-lib-pend@"+a,[...pend]);push()}
let pushing=false;async function push(){if(!col||pushing)return;pushing=true;const c=col,a=acct;let err=null;for(const id of [...pend]){const bk=id.startsWith("book:")?id.slice(5):"",o=bk?books[bk]:own[id];if(!o){pend.delete(id);continue}try{await (bk?c.doc("lbook_"+bk).set({kind:"lib-book",bid:bk,data:JSON.stringify(o),updated:o.updated}):c.doc(ODOC(id)).set({kind:"lib-note",nid:id,data:JSON.stringify(o),updated:o.updated}));if(acct!==a){pushing=false;return}if((bk?books[bk]:own[id])===o)pend.delete(id)}catch(e){err=e;break}}
  LSs("kv-lib-pend@"+a,[...pend]);pushing=false;if(err)toast("Chưa đồng bộ được với tài khoản, vẫn lưu trên máy này");else if(pend.size)push()}

/* ---------- Bản đồ ---------- */
const COL=["#8b6cf0","#2f9e74","#e07a3f","#3f8ae0","#b08a1e","#3aa6b0","#7d8794"];
let subjCol=()=>{const s=[...new Set([...N.values()].filter(n=>n.kind!=="me").map(n=>n.subj))].sort();return Object.fromEntries(s.map((x,i)=>[x,COL[i%COL.length]]))};
/* chỉ có một cuốn sách thì tô màu theo phần, nhiều sách thì theo sách */
function partCol(){const L=live(),B=L.length===1&&N.get("b:"+L[0].id),P=B&&partsOf(B);if(!P)return null;const m={};P.forEach((p,i)=>p.ks.forEach(k=>m[k]=COL[i%COL.length]));return{P,of:n=>m[n.kind==="k"?n.cid:n.id]||"#7f56e8"}}
function edgesIn(S,all){const E=[],d=new Set();for(const id of S){const n=N.get(id);if(!n)continue;const add=t=>{if(t===id||!S.has(t))return;const k=id<t?id+"\n"+t:t+"\n"+id;if(!d.has(k)){d.add(k);E.push([id,t])}};
    for(const t of n.mine.keys())add(t);if(n.kind==="k"){n.src.forEach(add);for(const t of n.out.keys())add(t)}else if(n.kind==="ch")n.src.forEach(add)}return E}
class Graph{constructor(cv,ids,edges,o){this.cv=cv;this.o=o;this.x=cv.getContext("2d");const C=subjCol(),pc=partCol(),deg={};edges.forEach(([a,b])=>{deg[a]=(deg[a]||0)+1;deg[b]=(deg[b]||0)+1});
    this.nodes=ids.filter(i=>N.has(i)).map(i=>{const n=N.get(i);return{id:i,t:n.title+" "+lab(n),s:chap(n),kind:n.kind,hub:(n.kind!=="k"||deg[i]>5)&&!o.small,c:n.kind==="me"?"#e0588c":pc?pc.of(n):C[n.subj],r:Math.min(o.small?8:14,2.4+Math.sqrt(deg[i]||0)*(o.small?.9:1.1)+(n.kind==="k"||n.kind==="me"?0:2))}});
    this.links=edges.map(([a,b])=>({source:a,target:b}));this.k=o.small?.8:Math.min(.6,.25+90/ids.length);this.tx=this.ty=0;this.h=null;this.adj=new Map(this.nodes.map(n=>[n.id,new Set([n.id])]));edges.forEach(([a,b])=>{this.adj.get(a).add(b);this.adj.get(b).add(a)});
    const F=window;const d3=F.d3;this.sim=d3.forceSimulation(this.nodes).force("l",d3.forceLink(this.links).id(d=>d.id).distance(o.small?55:o.dist||60).strength(o.small?.5:.25)).force("c",d3.forceManyBody().strength(-(o.small?130:o.rep||110)).distanceMax(900)).force("x",d3.forceX().strength(o.small?.09:.05)).force("y",d3.forceY().strength(o.small?.12:.05)).force("o",d3.forceCollide(n=>n.r+3)).on("tick",()=>this.draw());
    if(o.focus){const f=this.nodes.find(n=>n.id===o.focus);if(f){f.me=true;f.r+=2}}
    if(o.small||matchMedia("(prefers-reduced-motion: reduce)").matches){this.sim.stop();this.sim.tick(o.small?140:220)}else this.sim.tick(150)
    this.ro=new ResizeObserver(()=>this.size());this.ro.observe(cv.parentNode);this.size();this.bind()}
  stop(){this.sim.stop();this.ro.disconnect()}
  size(){const b=this.cv.parentNode.getBoundingClientRect(),d=Math.min(2,devicePixelRatio||1);if(!b.width)return;this.w=b.width;this.hh=b.height;this.cv.width=b.width*d;this.cv.height=b.height*d;this.d=d;if(!this.fit){this.fit=1;const X=this.nodes.map(n=>n.x),Y=this.nodes.map(n=>n.y);const a=Math.min(...X),z=Math.max(...X),c=Math.min(...Y),e=Math.max(...Y);this.k=Math.min(1.3,(this.w-70)/(z-a+1),(this.hh-40)/(e-c+1));this.tx=-(a+z)/2*this.k;this.ty=-(c+e)/2*this.k}this.draw()}
  draw(){const x=this.x,cs=getComputedStyle(document.documentElement),ink=cs.getPropertyValue("--ink"),edge=cs.getPropertyValue("--edge"),bg=cs.getPropertyValue("--bg"),gray=cs.getPropertyValue("--node");if(!this.w)return;x.setTransform(this.d,0,0,this.d,0,0);x.clearRect(0,0,this.w,this.hh);x.translate(this.w/2+this.tx,this.hh/2+this.ty);x.scale(this.k,this.k);
    const H=this.h&&this.adj.get(this.h.id),q=this.q;x.lineWidth=1/this.k*.9;x.strokeStyle=edge;x.beginPath();for(const l of this.links){if(H&&(l.source===this.h||l.target===this.h))continue;x.moveTo(l.source.x,l.source.y);x.lineTo(l.target.x,l.target.y)}x.globalAlpha=H?.35:1;x.stroke();x.globalAlpha=1;
    if(H){x.strokeStyle="#8b6cf0";x.lineWidth=1.6/this.k;x.beginPath();for(const l of this.links)if(l.source===this.h||l.target===this.h){x.moveTo(l.source.x,l.source.y);x.lineTo(l.target.x,l.target.y)}x.stroke()}
    for(const n of this.nodes){const off=(H&&!H.has(n.id))||(q&&!fold(n.t).includes(q));x.globalAlpha=off?.14:1;x.fillStyle=n.me?"#7f56e8":n.hub||n.kind==="me"||(H&&H.has(n.id))?n.c:gray;x.beginPath();x.arc(n.x,n.y,n.r,0,7);x.fill();}
    x.textAlign="center";x.textBaseline="top";const fs=(this.o.small?11:12)/this.k;x.lineJoin="round";
    const used=[],ord=this.ord||(this.ord=[...this.nodes].sort((a,b)=>(b.me?99:b.r)-(a.me?99:a.r)));for(const n of this.h?[this.h,...ord.filter(z=>z!==this.h)]:ord){const hl=n===this.h||(H&&H.has(n.id))||(q&&fold(n.t).includes(q));if(q&&!fold(n.t).includes(q)&&n!==this.h)continue;if(!hl)continue;const sx=n.x*this.k+this.tx+this.w/2,sy=n.y*this.k+this.ty+this.hh/2;if(sx<-80||sy<-30||sx>this.w+80||sy>this.hh+30)continue;
      x.globalAlpha=1;x.font=`${n===this.h?600:400} ${fs}px "Segoe UI","Noto Sans",sans-serif`;const s=n.s.length>30?n.s.slice(0,28)+"…":n.s;const tw=x.measureText(s).width*this.k/2+3,ty=sy+n.r*this.k,hb=[sx-tw,ty,sx+tw,ty+16];if(used.some(u=>u[0]<hb[2]&&u[2]>hb[0]&&u[1]<hb[3]&&u[3]>hb[1]))continue;used.push(hb);x.strokeStyle=bg;x.lineWidth=3/this.k;x.strokeText(s,n.x,n.y+n.r+2/this.k);x.fillStyle=ink;x.fillText(s,n.x,n.y+n.r+2/this.k)}x.globalAlpha=1}
  at(e){const b=this.cv.getBoundingClientRect(),X=(e.clientX-b.left-this.w/2-this.tx)/this.k,Y=(e.clientY-b.top-this.hh/2-this.ty)/this.k,pad=(e.pointerType==="touch"?12:5)/this.k;let r=null,m=1e9;for(const n of this.nodes){const d=Math.hypot(n.x-X,n.y-Y)-n.r;if(d<pad&&d<m){m=d;r=n}}return[r,X,Y]}
  zoom(f,cx,cy){const b=this.cv.getBoundingClientRect(),X=cx-b.left-this.w/2,Y=cy-b.top-this.hh/2,k=Math.max(.05,Math.min(5,this.k*f));this.tx=X-(X-this.tx)*k/this.k;this.ty=Y-(Y-this.ty)*k/this.k;this.k=k;this.draw()}
  bind(){const c=this.cv,P=new Map();let dn=null,mv=0,pd=0;
    c.onwheel=e=>{e.preventDefault();this.zoom(Math.exp(-e.deltaY*(e.ctrlKey?.01:.0015)),e.clientX,e.clientY)};
    c.onpointerdown=e=>{c.setPointerCapture(e.pointerId);P.set(e.pointerId,[e.clientX,e.clientY]);if(P.size===1){mv=0;dn=this.at(e)[0];this.h=dn;this.draw()}else{if(dn){dn.fx=dn.fy=null}dn=null;mv=99;pd=0}};
    c.onpointermove=e=>{if(!P.has(e.pointerId)){const n=this.at(e)[0];c.style.cursor=n?"pointer":"grab";if(n!==this.h){this.h=n;this.draw()}return}
      const o=P.get(e.pointerId),dx=e.clientX-o[0],dy=e.clientY-o[1];P.set(e.pointerId,[e.clientX,e.clientY]);
      if(P.size===2){const [a,b]=[...P.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]);if(pd)this.zoom(d/pd,(a[0]+b[0])/2,(a[1]+b[1])/2);pd=d;this.tx+=dx/2;this.ty+=dy/2;this.draw();return}
      mv+=Math.abs(dx)+Math.abs(dy);if(mv<6)return;if(dn){const [,X,Y]=this.at(e);dn.fx=X;dn.fy=Y;if(this.sim.alpha()<.1||!this.on){this.on=1;this.sim.alphaTarget(.25).restart()}}else{this.tx+=dx;this.ty+=dy;this.draw()}};
    c.onpointerup=c.onpointercancel=e=>{P.delete(e.pointerId);pd=0;if(P.size)return;this.on=0;this.sim.alphaTarget(0);if(dn){dn.fx=dn.fy=null;if(mv<6&&e.type==="pointerup"){const id=dn.id,tc=e.pointerType==="touch";if(tc&&this.tap&&dn!==this.sel&&dn.more&&this.S.open.has(id)){const n=dn;dn=null;this.h=this.lt=null;this.pick(n);return}if(tc&&this.lt!==id&&(this.tap?dn.kid&&dn.par!==this.sel:true)){this.lt=id;this.h=dn;dn=null;this.draw();if(this.o.pick)this.o.pick(id);return}if(this.tap){const n=dn;dn=null;this.tap(n);if(tc&&n.lv===0){this.h=n;this.draw()}return}dn=null;if(this.o.small&&narrow())showR(false);go(id,{nt:e.ctrlKey||e.metaKey});return}}dn=null;if(e.pointerType==="touch"){this.h=this.lt=null;this.draw();if(this.o.pick)this.o.pick(null)}};
    c.onpointerleave=e=>{if(e.pointerType!=="touch"&&!P.size&&this.h){this.h=null;this.draw()}}}}
/* Cả hai dạng chỉ hiện chấm tròn; rà chuột (hoặc chạm) vào chấm nào thì hiện tên và các mối nối của chấm đó. */
/* ---------- Dạng cây: sách → phần → chương → ý chính, bấm để mở từng nhánh ---------- */
const LV=["root","ch","sec","k"],TC=["","#c23fd3","#5b5bf0","#2f9e55"],TS={};
class Tree{constructor(cv,subj,onSel){this.cv=cv;this.x=cv.getContext("2d");this.subj=subj;this.onSel=onSel;this.o={};this.S=TS[subj]||(TS[subj]={open:new Set((partsOf(N.get(subj))||[]).map(p=>p.id)),pos:{},v:null,sel:null});this.h=null;this.k=1;this.tx=this.ty=0;
    this.sim=window.d3.forceSimulation([]).on("tick",()=>this.draw()).stop();this.ro=new ResizeObserver(()=>this.size());this.ro.observe(cv.parentNode);
    const b=cv.parentNode.getBoundingClientRect();this.w=b.width;this.hh=b.height;this.make();if(this.S.v)[this.k,this.tx,this.ty]=this.S.v;else this.fit(this.nodes,true);this.size();this.bind();this.pick(this.nodes.find(n=>n.id===this.S.sel)||null)}
  stop(){this.keep();this.dead=true;this.sim.stop();this.ro.disconnect()}
  keep(){for(const n of this.nodes)this.S.pos[n.id]=[n.x,n.y];this.S.v=[this.k,this.tx,this.ty]}
  size(){const b=this.cv.parentNode.getBoundingClientRect(),d=Math.min(2,devicePixelRatio||1);if(!b.width)return;this.w=b.width;this.hh=b.height;this.cv.width=b.width*d;this.cv.height=b.height*d;this.d=d;this.draw()}
  make(){const O=this.S.open,P=this.S.pos,ns=[],ls=[];
    const add=(id,t,lv,par,x)=>{const n={id,t,lv,par,r:[13,9,6.5,5][lv],...x};ns.push(n);if(par)ls.push({source:par,target:n});return n};
    const B=N.get(this.subj),root=add("root",B.title,0,null,{});
    const ch=(par,lv,ks)=>{for(const c of ks.map(i=>N.get(i))){const m=add(c.id,c.title.replace(/^(Chương \d+) – /,"$1. "),lv,par,{ch:c.id,cn:c.cn,more:c.ks.length});if(O.has(c.id))c.ks.forEach(k=>add(k,lab(N.get(k)),3,m,{kid:k,more:0}))}};
    const PT=partsOf(B);if(PT)for(const p of PT){const z=add(p.id,p.t.replace(/^(Quy luật số \d): Khiến (việc đó )?(trở nên |mang tính )?/,"$1: "),1,root,{more:p.ks.length});if(O.has(p.id))ch(z,2,p.ks)}else ch(root,1,B.ks);
    /* chỗ đứng ban đầu: nhánh mới toả ra phía ngoài, xa gốc */
    const kids=new Map();for(const n of ns)if(n.par){if(!kids.has(n.par))kids.set(n.par,[]);kids.get(n.par).push(n)}
    for(const n of ns){if(P[n.id]){[n.x,n.y]=P[n.id];continue}if(!n.par){n.x=n.y=0;continue}const L=kids.get(n.par),i=L.indexOf(n),p=n.par,out=Math.atan2(p.y,p.x),a=p.lv===0?i/L.length*2*Math.PI-Math.PI/2:out+((i+.5)/L.length-.5)*Math.PI*1.7;const d=p.lv===0?150:110;n.x=p.x+Math.cos(a)*d;n.y=p.y+Math.sin(a)*d}
    root.fx=root.fy=0;this.nodes=ns;this.links=ls;const d3=window.d3;
    this.sim.stop().nodes(ns).force("l",d3.forceLink(ls).distance(l=>l.target.lv===1?(O.has(l.target.id)?210:130):l.target.lv===2?(O.has(l.target.id)?190:105):105).strength(.7)).force("c",d3.forceManyBody().strength(n=>n.lv?-520:-900).distanceMax(700)).force("o",d3.forceCollide(n=>n.lv?50:62).iterations(2)).force("x",d3.forceX().strength(.012)).force("y",d3.forceY().strength(.012)).alpha(.9).alphaTarget(0);this.sim.tick(220)}
  fit(L,now){const X=L.map(n=>n.x),Y=L.map(n=>n.y),a=Math.min(...X),z=Math.max(...X),c=Math.min(...Y),e=Math.max(...Y),top=78,bot=132,H=this.hh-top-bot,k=Math.max(.25,Math.min(1.25,(this.w-124)/(z-a+1),H/(e-c+1))),to=[k,-(a+z)/2*k,-(c+e)/2*k+(top-bot)/2];if(now){[this.k,this.tx,this.ty]=to;return}return to}
  /* chuyển từ vị trí cũ sang vị trí mới */
  move(focus){const from=this.S.pos,L=this.nodes.map(n=>{const p=from[n.id]||(n.par&&from[n.par.id])||[n.x,n.y];return[n,p[0],p[1],n.x,n.y]}),v=[this.k,this.tx,this.ty],to=this.fit(focus),end=()=>{for(const [n,,,x,y] of L){n.x=x;n.y=y}[this.k,this.tx,this.ty]=to;this.draw();this.keep()};
    cancelAnimationFrame(this.af);if(matchMedia("(prefers-reduced-motion: reduce)").matches){end();return}const t0=performance.now(),f=t=>{if(this.dead)return;const q=Math.min(1,Math.max(0,(t-t0)/420)),e=1-Math.pow(1-q,3);if(q===1){end();return}for(const [n,a,b,x,y] of L){n.x=a+(x-a)*e;n.y=b+(y-b)*e}[this.k,this.tx,this.ty]=v.map((o,i)=>o+(to[i]-o)*e);this.draw();this.af=requestAnimationFrame(f)};this.af=requestAnimationFrame(f)}
  tap(n){this.h=null;if(n.kid){this.keep();go(n.kid);return}const O=this.S.open;this.keep();
    if(n.lv===0){this.pick(null);this.move(this.nodes);return}
    if(!n.more){this.pick(n);return}
    if(O.has(n.id)){O.delete(n.id);if(!n.ch)for(const m of this.nodes)if(m.par===n)O.delete(m.id);for(const i of [...O])if(i.startsWith(n.id+"#"))O.delete(i)}else O.add(n.id);
    this.make();const m=this.nodes.find(x=>x.id===n.id);this.pick(m);this.move(O.has(n.id)?[m,...this.nodes.filter(x=>x.par===m)]:n.lv===2?[m.par,...this.nodes.filter(x=>x.par===m.par)]:this.nodes)}
  all(on){this.keep();const O=this.S.open;O.clear();if(on)for(const n of N.values())if(n.kind==="ch"&&n.bid===this.subj&&n.ks.length)O.add(n.id);for(const p of partsOf(N.get(this.subj))||[])O.add(p.id);this.S.pos={};const old={root:[0,0]};this.S.pos=old;this.make();this.pick(null);this.move(this.nodes)}
  pick(n){this.S.sel=n&&n.id;this.sel=n;this.onSel(n);this.draw()}
  draw(){if(!this.d||!this.nodes)return;const x=this.x,cs=getComputedStyle(document.documentElement),ink=cs.getPropertyValue("--ink"),soft=cs.getPropertyValue("--soft"),edge=cs.getPropertyValue("--node"),bg=cs.getPropertyValue("--bg"),k=this.k;x.setTransform(this.d,0,0,this.d,0,0);x.clearRect(0,0,this.w,this.hh);
    const X=n=>n.x*k+this.tx+this.w/2,Y=n=>n.y*k+this.ty+this.hh/2,R=n=>Math.max(3.5,n.r*Math.min(1.1,Math.max(.6,k)));
    const act=this.h||this.sel,near=n=>act&&(n===act||n.par===act||act.par===n);
    for(const l of this.links){const on=act&&(l.source===act||l.target===act);x.strokeStyle=on?"#8b6cf0":edge;x.lineWidth=on?1.8:1.1;x.globalAlpha=on?1:this.h?.25:.5;x.beginPath();x.moveTo(X(l.source),Y(l.source));x.lineTo(X(l.target),Y(l.target));x.stroke()}x.globalAlpha=1;
    for(const n of this.nodes){const a=X(n),b=Y(n),c=n.lv?TC[n.lv]:ink;x.fillStyle=c;x.beginPath();x.arc(a,b,R(n),0,7);x.fill();if(n.more&&!this.S.open.has(n.id)){x.strokeStyle=c;x.globalAlpha=.35;x.lineWidth=3;x.beginPath();x.arc(a,b,R(n)+3.5,0,7);x.stroke();x.globalAlpha=1}if(n===this.h||n===this.sel){x.strokeStyle=ink;x.lineWidth=2;x.beginPath();x.arc(a,b,R(n)+(n.more&&!this.S.open.has(n.id)?6.5:3),0,7);x.stroke()}}
    x.textAlign="center";x.textBaseline="top";x.lineJoin="round";const used=[],F=n=>(n===this.h?0:n===this.sel?1:n.par&&n.par===this.sel?2:3+n.lv);
    for(const n of [...this.nodes].sort((a,b)=>F(a)-F(b))){if(!near(n))continue;const a=X(n),b=Y(n)+R(n)+4;if(a<-90||b<-60||a>this.w+90||b>this.hh+10)continue;const fs=n.lv===0?14:n.lv===1?12.5:12;x.font=`${n.lv<2?600:400} ${fs}px "Segoe UI","Noto Sans",sans-serif`;
      if(!n.ln||n.lh!==fs){const W=n.t.split(" "),L=[""];for(const w of W){const t=(L[L.length-1]+" "+w).trim();if(L[L.length-1]&&x.measureText(t).width>108)L.push(w);else L[L.length-1]=t}n.ln=L.length>3?[L[0],L[1],L[2]+"…"]:L;n.lh=fs;n.tw=Math.max(...n.ln.map(t=>x.measureText(t).width))/2}
      /* thiếu chỗ thì chương chỉ hiện tên ngắn "Chương N", tên đủ nằm ở thanh dưới khi bấm */
      const hit=L=>{const w=L===n.ln?n.tw:x.measureText(L[0]).width/2,hb=[a-w,b,a+w,b+L.length*(fs+2.5)];return n!==this.h&&used.some(u=>u[0]<hb[2]&&u[2]>hb[0]&&u[1]<hb[3]&&u[3]>hb[1])?null:hb};
      let ls=n.cn&&n!==this.h&&n!==this.sel&&(k<.8||!hit(n.ln))?[n.cn]:n.ln;let hb=hit(ls);if(!hb&&n.cn){ls=[n.cn.replace(/\D+/,"")];hb=hit(ls)}if(!hb)continue;used.push(hb);
      ls.forEach((t,i)=>{x.strokeStyle=bg;x.lineWidth=3.5;x.strokeText(t,a,b+i*(fs+2.5));x.fillStyle=ink;x.fillText(t,a,b+i*(fs+2.5))})}}}
for(const m of ["at","zoom","bind"])Tree.prototype[m]=Graph.prototype[m];
function treeView(w,c){const anyCh=()=>!!TS[GF.subj]&&[...TS[GF.subj].open].some(i=>i.startsWith("c:"));const sb=el("div","tsel"),t=el("span"),ex=el("button","bt"),go1=el("button","bt pri","Mở chương");const show=n=>{t.textContent=n?n.t:matchMedia("(hover:hover)").matches?"Rà vào chấm để hiện tên. Bấm để mở nhánh, bấm chấm xanh lá để đọc.":"Chạm vào chấm để hiện tên và mở nhánh. Chạm lại chấm xanh lá để đọc.";t.classList.toggle("hint",!n);go1.hidden=!n||!n.ch;const o=anyCh();ex.textContent=o?"Thu gọn":"Mở hết ý";ex.hidden=!!n;go1.onclick=()=>go(n.ch,{sec:n.sec})};
  sb.append(t,ex,go1);w.append(sb);G=null;const g=new Tree(c,GF.subj,show);G=g;ex.onclick=()=>g.all(!anyCh());show(g.sel||null);
  c.setAttribute("aria-label","Dạng cây sách "+N.get(GF.subj).title+". Có thể mở cùng nội dung này trong danh sách ghi chú ở cột trái.")}
const GF=Object.assign({mode:"tree",subj:"",bk:true,k:true,ch:true,me:true,rep:110,dist:60,off:[]},LSg("kv-lib-graph",{}));
function graphView(V){const w=el("div");w.style.cssText="position:absolute;inset:0;overflow:hidden";const c=el("canvas");c.setAttribute("role","img");w.append(c);V.append(w);
  if(!N.size){w.append(el("div","empty",built?"Chưa có sách nào để vẽ. Hãy nhập sách ở màn hình Kệ sách.":"Đang tải sách…"));return}
  const subs=live().map(b=>"b:"+b.id),bar=el("div","gbar"),re=()=>{LSs("kv-lib-graph",GF);if(G){G.stop();G=null}V.textContent="";graphView(V)};
  if(subs.length&&!subs.includes(GF.subj))GF.subj=subs[0];
  const sg=el("div","seg");for(const [m,l] of [["tree","Dạng cây"],["net","Dạng mạng"]]){const b=el("button","",l);b.setAttribute("aria-pressed",GF.mode===m);b.onclick=()=>{if(GF.mode!==m){GF.mode=m;re()}};sg.append(b)}bar.append(sg);
  if(GF.mode==="tree"&&subs.length>1){const se=el("select","inp");se.setAttribute("aria-label","Chọn sách");for(const x of subs){const o=el("option","",N.get(x).title);o.value=x;o.selected=x===GF.subj;se.append(o)}se.onchange=()=>{GF.subj=se.value;re()};bar.append(se)}w.append(bar);
  if(GF.mode==="tree"&&subs.length){treeView(w,c);return}
  const sb=el("div","tsel"),st=el("span"),so=el("button","bt pri","Mở");sb.append(st,so);sb.hidden=true;w.append(sb);
  const d=el("details","gp");d.open=false;const C=subjCol(),make=()=>{if(G)G.stop();const ids=[...N.values()].filter(n=>GF[n.kind]&&(partCol()||!GF.off.includes(n.subj))).map(n=>n.id),E=edgesIn(new Set(ids));const v=G&&[G.k,G.tx,G.ty];G=new Graph(c,ids,E,{rep:GF.rep,dist:GF.dist,pick:id=>{sb.hidden=!id;if(id){st.textContent=N.get(id).title;so.onclick=()=>go(id)}}});if(v)[G.k,G.tx,G.ty]=v;G.q=fold(q.value.trim());c.setAttribute("aria-label",`Bản đồ ${ids.length} ghi chú, ${E.length} đường nối`);LSs("kv-lib-graph",GF)};
  d.append(el("summary","","Bộ lọc và màu"));const q=el("input","inp");q.placeholder="Tìm trên bản đồ…";q.setAttribute("aria-label","Tìm trên bản đồ");q.oninput=()=>{G.q=fold(q.value.trim());G.draw()};d.append(q);
  const ck=(l,on,f,col)=>{const a=el("label"),i=el("input");i.type="checkbox";i.checked=on;i.onchange=()=>{f(i.checked);make()};a.append(i);if(col){const s=el("i","dot");s.style.background=col;a.append(s)}a.append(l);d.append(a)};
  ck("Ý chính",GF.k,v=>GF.k=v);ck("Chương và sách (chấm to, có màu)",GF.ch,v=>GF.ch=GF.bk=v);ck(MINE,GF.me,v=>GF.me=v,"#e0588c");
  const pc=partCol();d.append(el("div","pt",pc?"Màu theo phần":"Sách"));if(pc)pc.P.forEach((p,i)=>{const a=el("label"),z=el("i","dot");z.style.background=COL[i%COL.length];a.append(z,p.t.split(":")[0]);d.append(a)});else for(const [s,x] of Object.entries(C))ck(s,!GF.off.includes(s),v=>{GF.off=GF.off.filter(y=>y!==s);if(!v)GF.off.push(s)},x);
  d.append(el("div","pt","Lực"));for(const [l,k,a,b] of [["Đẩy nhau","rep",20,350],["Độ dài nối","dist",20,200]]){const e=el("label"),i=el("input");i.type="range";i.min=a;i.max=b;i.value=GF[k];i.oninput=()=>{GF[k]=+i.value;if(k==="rep")G.sim.force("c").strength(-GF.rep);else G.sim.force("l").distance(GF.dist);G.sim.alpha(.5).restart();LSs("kv-lib-graph",GF)};e.append(l,i);d.append(e)}
  w.append(d);if(N.size)make();else w.append(el("div","empty",built?"Chưa có sách nào để vẽ. Hãy nhập sách ở màn hình Kệ sách.":"Đang tải sách…"))}

/* ---------- Hộp thoại, bảng lệnh, mở nhanh ---------- */
function over(box,close){const o=el("div","ov");o.append(box);document.body.append(o);const pf=document.activeElement,x=()=>{o.remove();if(pf&&pf.isConnected)pf.focus();if(close)close()};o.addEventListener("pointerdown",e=>{if(e.target===o)x()});o.addEventListener("keydown",e=>{if(e.key==="Escape"){e.stopPropagation();x()}});return x}
function picker(ph,get){if(document.querySelector(".ov"))return;const b=el("div","box"),i=el("input"),l=el("div","pl");i.placeholder=ph;i.setAttribute("aria-label",ph);b.append(i,l);b.setAttribute("role","dialog");const x=over(b);let L=[],at=0;
  const dr=()=>{L=get(i.value);at=0;l.textContent="";L.forEach((r,k)=>{const p=el("button","pi"+(k?"":" on"));p.append(el("span","",r.t),el("small","",r.s||""));p.onclick=e=>{x();r.f(e)};l.append(p)})};i.oninput=dr;
  i.onkeydown=e=>{if(e.key==="ArrowDown"||e.key==="ArrowUp"){e.preventDefault();if(!L.length)return;l.children[at].classList.remove("on");at=(at+(e.key==="ArrowDown"?1:-1)+L.length)%L.length;l.children[at].classList.add("on");l.children[at].scrollIntoView({block:"nearest"})}else if(e.key==="Enter"&&L[at]&&!e.isComposing){e.preventDefault();x();L[at].f(e)}};dr();i.focus()}
const sw=()=>picker("Tìm hoặc tạo ghi chú…",q=>{const R=find(q,30).map(n=>({t:lab(n),s:place(n),f:e=>go(n.id,{nt:e.ctrlKey||e.metaKey})}));if(q.trim()&&!resolve(q))R.push({t:q.trim(),s:"Tạo ghi chú mới",f:()=>create(q)});return R});
function delBook(n){const b=el("div","box pad");b.style.maxWidth="420px";b.append(el("h3","","Xoá “"+n.title+"” khỏi kệ?"),el("p","","Các ý chính của sách sẽ bị xoá trên mọi thiết bị. Ghi chú và phần bạn đã sửa vẫn được giữ và hiện lại nếu bạn nhập lại sách này."));const r=el("div","rw"),c=el("button","bt","Giữ lại"),d=el("button","bt","Xoá sách");d.style.color="#c0392b";r.append(c,d);b.append(r);const x=over(b);c.onclick=()=>x();c.focus();
  d.onclick=()=>{x();const id=n.bk.id;books[id]={id,del:true,updated:Date.now()};putBook(id);build();go("start");toast("Đã xoá sách khỏi kệ")}}
/* Chọn giao diện: đổi ngay khi bấm, nhớ cho cả Notes và Library */
const repaint=()=>{const t=kvTheme();document.querySelectorAll('[data-a=theme] .ti').forEach(i=>i.className="ti ti-"+(document.documentElement.dataset.th==="dark"?"moon":"sun"));if(G)G.draw();if(LG)LG.draw();return t};
function themeBox(){if(document.querySelector(".ov"))return;const b=el("div","box pad"),now=kvTheme();b.style.maxWidth="340px";b.setAttribute("role","dialog");b.append(el("h3","","Giao diện"));const x=over(b);
  for(const [v,i,t] of [["light","sun","Sáng"],["dark","moon","Tối"],["auto","device-mobile","Theo cài đặt của máy"]]){const p=el("button","pi"+(v===now?" on":""));p.setAttribute("aria-pressed",v===now);p.append(ic(i),el("span","",t));if(v===now)p.append(ic("check"));p.onclick=()=>{try{localStorage.setItem("kv-notes-theme",v)}catch(e){}repaint();x()};b.append(p);if(v===now)p.focus()}}
matchMedia("(prefers-color-scheme: dark)").addEventListener("change",repaint);addEventListener("storage",e=>{if(e.key==="kv-notes-theme")repaint()});repaint();
const ACT={left:()=>showL($("L").hidden),right:()=>showR($("R").hidden),switch:sw,graph:()=>go("graph",{nt:!phone()&&cur()!=="graph"&&cur()!=="empty"}),new:()=>create(""),daily,home:()=>go("start"),import:importBook,
  random:()=>{const k=[...N.values()].filter(n=>n.kind==="k");if(k.length)go(k[Math.random()*k.length|0].id)},tab:()=>{flushEd();editing=null;tabs.push({h:["empty"],p:0});ti=tabs.length-1;render();save()},
  back:()=>{const t=tab();if(t.p>0){flushEd();editing=null;t.p--;render();save()}},fwd:()=>{const t=tab();if(t.p<t.h.length-1){flushEd();editing=null;t.p++;render();save()}},
  edit:()=>{if(!N.has(cur()))return;flushEd();const y=$("view").scrollTop;editing=editing?null:cur();render();if(!editing)$("view").scrollTop=y},
  more:()=>{const n=N.get(cur());if(!n)return;if(n.kind==="bk")return delBook(n);if(n.kind!=="me")return;const b=el("div","box pad");b.style.maxWidth="420px";b.append(el("h3","","Xoá “"+n.title+"”?"),el("p","","Ghi chú này sẽ bị xoá trên mọi thiết bị. Sách trên kệ không bị ảnh hưởng."));const r=el("div","rw"),c=el("button","bt","Giữ lại"),d=el("button","bt","Xoá ghi chú");d.style.color="#c0392b";r.append(c,d);b.append(r);const x=over(b);c.onclick=()=>x();c.focus();
    d.onclick=()=>{x();eF=null;clearTimeout(eT);own[n.id]={...own[n.id],body:"",del:true,updated:Date.now()};putOwn(n.id);editing=null;syncOwn();tabs.forEach(t=>{t.h=t.h.filter(i=>i!==n.id);if(!t.h.length)t.h=["empty"];t.p=Math.min(t.p,t.h.length-1)});render();save();toast("Đã xoá ghi chú")}},
  theme:themeBox,
  search:()=>pane(true),cmd:()=>picker("Gõ tên lệnh…",q=>[["Mở nhanh một ghi chú","Ctrl+O","switch"],["Tạo ghi chú mới","Alt+N","new"],["Mở ghi chú hôm nay","","daily"],["Mở bản đồ ghi chú","Ctrl+G","graph"],["Mở ngẫu nhiên một ý","","random"],["Về kệ sách","","home"],["Nhập sách","","import"],["Tìm trong mọi ghi chú","Ctrl+Shift+F","search"],["Chuyển giữa viết và đọc","Ctrl+E","edit"],["Chọn giao diện sáng hoặc tối","","theme"],["Ẩn hoặc hiện cột trái","","left"],["Ẩn hoặc hiện cột phải","","right"],["Mở thẻ mới","","tab"]].filter(c=>fold(c[0]).includes(fold(q.trim()))).map(c=>({t:c[0],s:c[1],f:()=>ACT[c[2]]()})))};
document.addEventListener("click",e=>{const b=e.target.closest("[data-a]");if(b&&ACT[b.dataset.a])ACT[b.dataset.a]()});
document.addEventListener("keydown",e=>{const c=e.ctrlKey||e.metaKey,k=e.key.toLowerCase();let a=null;if(c&&e.shiftKey&&k==="f")a="search";else if(c&&!e.shiftKey)a={o:"switch",p:"cmd",e:"edit",g:"graph"}[k];else if(e.altKey&&e.code==="KeyN")a="new";else if(e.altKey&&k==="arrowleft")a="back";else if(e.altKey&&k==="arrowright")a="fwd";if(a){e.preventDefault();ACT[a]()}});
addEventListener("resize",scr);addEventListener("pagehide",flushEd);document.addEventListener("visibilitychange",()=>{if(document.hidden)flushEd()});
addEventListener("hashchange",()=>{let h="";try{h=decodeURIComponent(location.hash.replace(/^#\/?/,""))}catch(e){}if(h&&h!==cur()&&(N.has(h)||h==="graph"))go(h)});

/* ---------- Tài khoản (chung với Vault) ---------- */
const CFG={apiKey:"AIzaSyBOUCXDR6U5h9DBkeKzLmcuhOqZbscCsnY",authDomain:"nora-apps-e3607.firebaseapp.com",projectId:"nora-apps-e3607",storageBucket:"nora-apps-e3607.firebasestorage.app",messagingSenderId:"858032496117",appId:"1:858032496117:web:02e8a0e223caeddc7994bc"};
let FBA=null,user=null,col=null,unsub=null;try{if(window.firebase){firebase.initializeApp(CFG);FBA={auth:firebase.auth(),db:firebase.firestore()}}}catch(e){FBA=null}
const fbErr=e=>{const c=e&&e.code||"";return /invalid-email/.test(c)?"Email chưa đúng định dạng.":/(wrong-password|user-not-found|invalid-credential|invalid-login)/.test(c)?"Email hoặc mật khẩu chưa đúng.":/too-many-requests/.test(c)?"Thử sai nhiều lần quá, đợi một lát rồi thử lại.":/network/.test(c)?"Không có mạng.":"Có lỗi xảy ra"+(c?" ("+c+")":"")+"."};
let gx=null;function gate(){if(gx)return;const f=el("form","box pad");f.style.maxWidth="420px";f.innerHTML='<h3>Đăng nhập</h3><div>Dùng cùng tài khoản với Vault để mở kho sách của bạn.</div><label for="gE">Email</label><input class="inp" id="gE" type="email" autocomplete="email" required><label for="gP">Mật khẩu</label><input class="inp" id="gP" type="password" autocomplete="current-password" required><div id="gM" role="alert" style="min-height:1.5em;color:#c0392b;margin-top:6px"></div><div class="rw"><button class="bt" type="button" id="gL">Để sau</button><button class="bt pri" type="submit">Đăng nhập</button></div>';
  const x=over(f,()=>gx=null);gx=x;$("gL").onclick=()=>x();$("gE").focus();f.onsubmit=e=>{e.preventDefault();$("gM").textContent="Đang đăng nhập…";FBA.auth.signInWithEmailAndPassword($("gE").value.trim(),$("gP").value).catch(z=>{if($("gM"))$("gM").textContent=fbErr(z)})}}
$("acc").onclick=()=>{if(!FBA){toast("Chưa kết nối được, đang xem dữ liệu trên máy này");return}if(!user){gate();return}const b=el("div","box pad");b.style.maxWidth="420px";b.append(el("h3","","Tài khoản"),el("div","",user.email||""));const r=el("div","rw"),c=el("button","bt","Đóng"),d=el("button","bt","Đăng xuất");r.append(d,c);b.append(r);const x=over(b);c.onclick=()=>x();c.focus();d.onclick=()=>{x();flushEd();FBA.auth.signOut()}};
let ag=0,loading=false;
async function start(u){const g=++ag;flushEd();if(unsub){unsub();unsub=null}col=null;user=u;loading=!!u;acct=u?u.uid:"guest";built=false;for(const k in TS)delete TS[k];books={};own={};N=new Map();back=new Map();editing=null;pend=new Set(LSg("kv-lib-pend@"+acct,[]));status("Đang mở…");
  const L=await kget(DN,"books@"+acct),O=await kget(DN,"own@"+acct);if(g!==ag)return;
  books=L||{};own=O||{};const s=LSg("kv-lib-tabs@"+acct,null);tabs=s&&Array.isArray(s.tabs)&&s.tabs.length?s.tabs.filter(t=>t&&Array.isArray(t.h)&&t.h[t.p]):[];if(!tabs.length)tabs=[{h:["start"],p:0}];ti=Math.min(s&&s.ti||0,tabs.length-1);
  let h="";try{h=decodeURIComponent(location.hash.replace(/^#\/?/,""))}catch(e){}
  build();if(!h&&cur()!=="start")go("start");else if(h&&(N.has(h)||h==="graph")&&h!==cur())go(h);else render();
  if(!u){if(FBA){status(N.size?"Chưa đăng nhập":"Đăng nhập để xem sách");let l=false;try{l=sessionStorage.getItem("kv-lib-later");sessionStorage.setItem("kv-lib-later","1")}catch(e){}if(!l)gate()}return}
  col=FBA.db.collection("users").doc(u.uid).collection("lumora");
  const wait={book:1,note:1},done=(k,ch)=>{const was=loading;delete wait[k];loading=!!Object.keys(wait).length;if(ch){k==="book"?(kset(DN,"books@"+acct,books).catch(()=>{}),build()):(kset(DN,"own@"+acct,own).catch(()=>{}),build())}
    if(was&&!loading&&h&&h!==cur()&&(N.has(h)||h==="graph")){const t=h;h="";go(t);return}
    if((ch||was!==loading)&&!editing&&!(G&&!ch)){const y=$("view").scrollTop;render();$("view").scrollTop=y}};
  const each=(q,f)=>{let ch=false;q.docChanges().forEach(c=>{if(c.type==="removed")return;const d=c.doc.data();let o=null;try{o=JSON.parse(d.data)}catch(e){}if(o&&f(o,d))ch=true});return ch};
  const fail=k=>()=>{if(g!==ag)return;done(k,false);if(!live().length)status("Chưa tải được sách, kiểm tra mạng rồi tải lại trang")};
  const u1=col.where("kind","==","lib-book").onSnapshot(q=>{if(g!==ag)return;const ch=each(q,(o,d)=>{if(o.id!==d.bid||(!o.del&&!Array.isArray(o.chapters)))return false;const m=books[o.id];if(m&&(m.updated||0)>=(o.updated||0))return false;books[o.id]=o;pend.delete("book:"+o.id);return true});if(q.metadata.fromCache&&!ch&&!q.size)return;done("book",ch)},fail("book"));
  const u2=col.where("kind","==","lib-note").onSnapshot(q=>{if(g!==ag)return;const ch=each(q,(o,d)=>{if(typeof o.body!=="string"||o.id!==d.nid)return false;const m=own[o.id];if(m&&(m.updated||0)>=(o.updated||0))return false;if(eF&&editing&&(o.id===editing||o.id==="x:"+editing))return false;own[o.id]=o;pend.delete(o.id);return true});done("note",ch)},fail("note"));
  unsub=()=>{u1();u2()};push()}
$("R").hidden=narrow();$("L").hidden=phone();scr();renderTabs();
if(FBA)FBA.auth.onAuthStateChanged(u=>{if(u&&gx)gx();start(u)});else start(null);
