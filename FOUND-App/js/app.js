var T={electronic:{n:"Electronic",i:"💻",f:["Item name","Model","Area","Date"]},document:{n:"Document",i:"📄",f:["Name","Type","Area","Date"]},amount:{n:"Money",i:"💰",f:["Amount","Area","Date"]},automobile:{n:"Automobile",i:"🚗",f:["Name","Brand","Model","Number plate","Area","Date"]},simple:{n:"Other items",i:"🎒",f:["Name","Type","Area","Date"]}};
var ADMIN_EMAIL="nh6396133@gmail.com",ADMIN_STATUS_KEY="lf2_admin_status",UK="lf2_users",LK="lf2_lock",KEY="",UID="",KEEP=false,RK="lf2_remember",user=null,R=[],CK=null,IDLE=5*60*1000,idleT=null,enc=new TextEncoder(),dec=new TextDecoder();
function $(i){return document.getElementById(i)}
function esc(s){return String(s==null?"":s).replace(/[&<>"']/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]})}
function form(e){return Object.fromEntries(new FormData(e.target).entries())}
function cell(v){v=String(v==null?"":v).replace(/"/g,'""');return/^[=+\-@\t\r]/.test(v)?"'"+v:v}
function mask(s,k){s=String(s);return s.length>k?"\u2022".repeat(s.length-k)+s.slice(-k):s}

/* ---- crypto: PBKDF2 key derivation + AES-GCM encryption ---- */
function b64(u){var s="";new Uint8Array(u).forEach(function(c){s+=String.fromCharCode(c)});return btoa(s)}
function unb64(s){return Uint8Array.from(atob(s),function(c){return c.charCodeAt(0)})}
function rnd(n){return crypto.getRandomValues(new Uint8Array(n))}
async function kdf(pw,salt,bits){var k=await crypto.subtle.importKey("raw",enc.encode(pw),"PBKDF2",false,["deriveBits"]);return crypto.subtle.deriveBits({name:"PBKDF2",hash:"SHA-256",salt:salt,iterations:200000},k,bits)}
async function aesKey(pw,salt){return crypto.subtle.importKey("raw",await kdf(pw,salt,256),"AES-GCM",false,["encrypt","decrypt"])}
async function seal(key,obj){var iv=rnd(12),ct=await crypto.subtle.encrypt({name:"AES-GCM",iv:iv},key,enc.encode(JSON.stringify(obj)));return{iv:b64(iv),ct:b64(ct)}}
async function unseal(key,o){return JSON.parse(dec.decode(await crypto.subtle.decrypt({name:"AES-GCM",iv:unb64(o.iv)},key,unb64(o.ct))))}
function same(a,b){if(a.length!==b.length)return false;var d=0;for(var i=0;i<a.length;i++)d|=a.charCodeAt(i)^b.charCodeAt(i);return d===0}
async function verifier(pw,vs){return b64(await kdf(pw,unb64(vs),256))}

/* ---- storage ---- */
function users(){try{return JSON.parse(localStorage.getItem(UK)||"{}")}catch(e){return{}}}
function saveUsers(u){try{localStorage.setItem(UK,JSON.stringify(u))}catch(e){}}
function recs(){return R}
function saveRecs(a){R=a;persist()}
async function persist(){if(!CK||!KEY)return;try{localStorage.setItem(KEY,JSON.stringify(await seal(CK,R)))}catch(e){}}
function locks(){try{return JSON.parse(localStorage.getItem(LK)||"{}")}catch(e){return{}}}
function setLocks(l){try{localStorage.setItem(LK,JSON.stringify(l))}catch(e){}}
function adminStatuses(){try{return JSON.parse(localStorage.getItem(ADMIN_STATUS_KEY)||"{}")}catch(e){return{}}}
function saveAdminStatuses(x){try{localStorage.setItem(ADMIN_STATUS_KEY,JSON.stringify(x))}catch(e){}}
function isAdmin(){return !!user&&user.em===ADMIN_EMAIL}

/* ---- password rules ---- */
function weak(p){p=p||"";if(p.length<8)return"Password must be at least 8 characters.";if(!/[a-z]/.test(p)||!/[A-Z]/.test(p)||!/\d/.test(p))return"Use upper case, lower case and a number.";return""}
$("rpw").oninput=function(){var p=this.value,s=(p.length>=8)+(p.length>=12)+(/[a-z]/.test(p)&&/[A-Z]/.test(p))+/\d/.test(p)+/[^\w\s]/.test(p);
 var m=$("mi");m.style.width=s*20+"%";m.style.background=s<3?"#d2572b":s<5?"#e0a526":"#14917f"};

/* ---- auth ---- */
function authTab(n){$("lf").classList.toggle("hide",n!==1);$("rf").classList.toggle("hide",n!==2);$("a1").className=n===1?"on":"";$("a2").className=n===2?"on":""}
$("a1").onclick=function(){authTab(1)};$("a2").onclick=function(){authTab(2)};
$("rf").onsubmit=async function(e){e.preventDefault();var d=form(e),m=$("rmsg"),em=(d.em||"").trim().toLowerCase();
 if(!d.name||!d.cnic||!d.phone||!em){m.textContent="Fill in every field.";return}
 if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em)){m.textContent="Enter a valid email address.";return}
 var w=weak(d.pw);if(w){m.textContent=w;return}
 if(d.pw!==d.pw2){m.textContent="Passwords do not match.";return}
 var u=users();if(u[em]){m.textContent="This email already has an account. Log in instead.";return}
 m.textContent="Creating secure account…";
 var vs=rnd(16),es=rnd(16),key=await aesKey(d.pw,es),prof={name:d.name.trim(),cnic:d.cnic.trim(),phone:d.phone.trim()};
 u[em]={vs:b64(vs),es:b64(es),ver:await verifier(d.pw,b64(vs)),prof:await seal(key,prof)};
 saveUsers(u);CK=key;R=[];KEY="lf2_rec_"+em;UID=await oid(em);await persist();
 m.textContent="";e.target.reset();$("mi").style.width="0";start(prof,em)};
$("lf").onsubmit=async function(e){e.preventDefault();var d=form(e),m=$("lmsg"),em=(d.em||"").trim().toLowerCase(),L=locks(),l=L[em]||{n:0,t:0},now=Date.now();
 if(l.t>now){m.textContent="Too many attempts. Try again in "+Math.ceil((l.t-now)/1000)+" seconds.";return}
 var u=users()[em],ok=false;
 if(adminStatuses()[em]==="suspended"){m.textContent="This account is suspended on this browser. Contact the administrator.";return}
 if(u)ok=same(await verifier(d.pw||"",u.vs),u.ver);else await kdf(d.pw||"",rnd(16),256);
 if(!ok){l.n++;if(l.n>=5)l.t=now+Math.min(15*60000,30000*Math.pow(2,l.n-5));L[em]=l;setLocks(L);
  m.textContent=l.n>=5?"Too many attempts. Account locked for a while.":"Email or password is wrong.";return}
 try{var key=await aesKey(d.pw,unb64(u.es)),prof=await unseal(key,u.prof);KEY="lf2_rec_"+em;UID=await oid(em);
  var raw=localStorage.getItem(KEY);R=raw?await unseal(key,JSON.parse(raw)):[];CK=key;
  delete L[em];setLocks(L);m.textContent="";
  try{if(d.rem==="on")localStorage.setItem(RK,em);else localStorage.removeItem(RK)}catch(x){}
  KEEP=d.keep==="on";if(KEEP)keepSave(em,key);else keepClear();
  e.target.reset();prefill();start(prof,em)}
 catch(x){m.textContent="Could not unlock your data."}};

function start(prof,em){user={name:prof.name,cnic:prof.cnic,phone:prof.phone,em:em};
 $("adminNav").classList.toggle("hide",!isAdmin());
 $("meName").textContent=user.name;$("meMail").textContent=em;$("hi").textContent=user.name.split(" ")[0];
 var p=f.elements;p.pname.value=user.name;p.phone.value=user.phone;p.date.value=new Date().toISOString().slice(0,10);
 idle();checkNewMatches(true);if(alertTimer)clearInterval(alertTimer);alertTimer=setInterval(function(){checkNewMatches(false)},20000);if(!/^#\/\w+/.test(location.hash))location.hash="#/dashboard";else route()}

/* ---- remember me (email) and keep signed in (non-extractable key in IndexedDB) ---- */
function prefill(){try{var e=localStorage.getItem(RK);$("lfem").value=e||"";document.querySelector('#lf [name=rem]').checked=!!e}catch(x){}}
function idb(){return new Promise(function(ok,no){var q=indexedDB.open("yaari",1);q.onupgradeneeded=function(){q.result.createObjectStore("s")};q.onsuccess=function(){ok(q.result)};q.onerror=function(){no(q.error)}})}
async function keepSave(em,key){try{var d=await idb();d.transaction("s","readwrite").objectStore("s").put({em:em,key:key,exp:Date.now()+14*864e5},"session")}catch(e){}}
async function keepClear(){try{var d=await idb();d.transaction("s","readwrite").objectStore("s").delete("session")}catch(e){}}
async function keepLoad(){try{var d=await idb();return await new Promise(function(ok){var q=d.transaction("s").objectStore("s").get("session");q.onsuccess=function(){ok(q.result)};q.onerror=function(){ok(null)}})}catch(e){return null}}

/* ---- lock / logout / idle timeout ---- */
function lockApp(msg){user=null;CK=null;R=[];KEY="";UID="";KEEP=false;keepClear();clearTimeout(idleT);
 ["rows","recent","stats","bars","legend","classes","matches"].forEach(function(i){$(i).innerHTML=""});
 document.querySelectorAll("form").forEach(function(x){x.reset()});$("q").value="";prefill();
 location.hash="";route();authTab(1);$("lmsg").textContent=msg||""}
$("out").onclick=function(){lockApp("You are logged out.")};$("out2").onclick=$("out").onclick;
function idle(){clearTimeout(idleT);if(user&&!KEEP)idleT=setTimeout(function(){lockApp("Logged out after 5 minutes of inactivity.")},IDLE)}
["click","keydown","mousemove","touchstart"].forEach(function(ev){document.addEventListener(ev,idle,{passive:true})});

/* ---- account page ---- */
function account(){$("acName").textContent=user.name;$("acMail").textContent=user.em;$("acCnic").textContent=mask(user.cnic,4);$("acPhone").textContent=mask(user.phone,3)}
$("pf").onsubmit=async function(e){e.preventDefault();var d=form(e),m=$("pmsg"),u=users(),r=u[user.em];m.className="err";
 if(!same(await verifier(d.cur||"",r.vs),r.ver)){m.textContent="Current password is wrong.";return}
 var w=weak(d.npw);if(w){m.textContent=w;return}
 if(d.npw!==d.npw2){m.textContent="New passwords do not match.";return}
 var vs=rnd(16),es=rnd(16);CK=await aesKey(d.npw,es);
 r.vs=b64(vs);r.es=b64(es);r.ver=await verifier(d.npw,r.vs);r.prof=await seal(CK,{name:user.name,cnic:user.cnic,phone:user.phone});
 saveUsers(u);await persist();if(KEEP)keepSave(user.em,CK);e.target.reset();m.className="ok";m.textContent="Password changed. Your data was re-encrypted."};
$("df").onsubmit=async function(e){e.preventDefault();var d=form(e),u=users(),r=u[user.em];
 if(!same(await verifier(d.dpw||"",r.vs),r.ver)){$("dmsg").textContent="Password is wrong.";return}
 var em=user.em,k=KEY;dropPool(null);delete u[em];saveUsers(u);try{localStorage.removeItem(k)}catch(x){}
 lockApp("Account deleted.")};

/* ---- matching ---- */
var PK="lf2_pool";
function pool(){try{return JSON.parse(localStorage.getItem(PK)||"[]")}catch(e){return[]}}
function setPool(p){try{localStorage.setItem(PK,JSON.stringify(p))}catch(e){}}
async function oid(em){return b64(await crypto.subtle.digest("SHA-256",enc.encode("yaari|"+em))).slice(0,16)}
function dropPool(id){setPool(pool().filter(function(p){return p.o!==UID||(id!==null&&p.rid!==id)}))}
function publish(r){var p=pool().filter(function(x){return x.o!==UID||x.rid!==r.id});
 p.push({rid:r.id,o:UID,kind:r.kind,type:r.type,f:r.f,area:r.area,date:r.date,item:r.item,photo:r.photo||"",c:{n:r.pname,p:r.phone,a:r.address}});setPool(p)}
function nz(s){return String(s==null?"":s).toLowerCase().replace(/[^a-z0-9\u0600-\u06ff ]+/g," ").replace(/\s+/g," ").trim()}
function sim(a,b){a=nz(a);b=nz(b);if(!a||!b)return 0;if(a===b)return 1;if(a.indexOf(b)>-1||b.indexOf(a)>-1)return .85;var x=a.split(" "),y=b.split(" "),n=0;x.forEach(function(w){if(y.indexOf(w)>-1)n++});return n/Math.max(x.length,y.length)}
function eq(a,b){a=nz(a);b=nz(b);return a&&a===b?1:0}
function pl(s){return nz(s).replace(/ /g,"")}
function dsc(a,b){var d=Math.abs(new Date(a)-new Date(b))/864e5;return isNaN(d)?0:d<=3?1:d<=14?.7:d<=60?.3:0}
var W={amount:{amt:50,area:30,date:20},automobile:{plate:45,brand:15,year:10,area:15,date:15},electronic:{name:35,model:25,area:25,date:15},document:{name:40,doctype:15,area:25,date:20},simple:{name:45,stype:15,area:25,date:15}};
var KEYF={amount:["amt"],automobile:["plate","brand"],electronic:["name"],document:["name"],simple:["name"]};
var LB={amt:"Same amount",plate:"Same number plate",brand:"Same brand",year:"Same model year",name:"Similar item name",model:"Same model",doctype:"Same document type",stype:"Same kind of item",area:"Same or similar area",date:"Dates are close"};
function score(a,b){var w=W[a.type],x=a.f||{},y=b.f||{};if(!w)return null;
 var v={amt:Number(x.amount)>0&&Number(x.amount)===Number(y.amount)?1:0,plate:pl(x.plate)&&pl(x.plate)===pl(y.plate)?1:0,brand:eq(x.brand,y.brand),year:eq(x.year,y.year),name:sim(x.name,y.name),model:eq(x.model,y.model),doctype:eq(x.doctype,y.doctype),stype:sim(x.stype,y.stype),area:sim(a.area,b.area),date:dsc(a.date,b.date)};
 if(!KEYF[a.type].some(function(k){return v[k]>=.4}))return null;
 var s=0,why=[];for(var k in w){s+=w[k]*v[k];if(v[k]>=.6)why.push(LB[k])}
 s=Math.round(s);return s>=90?{s:s,why:why}:null}
function findMatches(){var out=[],mine=recs(),P=pool().filter(function(p){return p.o!==UID});
 mine.forEach(function(m){
  var cand=P.map(function(p){return{id:p.rid,kind:p.kind,type:p.type,f:p.f,area:p.area,date:p.date,item:p.item,photo:p.photo||"",who:p.c.n,phone:p.c.p,addr:p.c.a,own:false}});
  if(m.kind==="lost")mine.forEach(function(o){if(o.id!==m.id)cand.push({id:o.id,kind:o.kind,type:o.type,f:o.f,area:o.area,date:o.date,item:o.item,photo:o.photo||"",who:o.pname,phone:o.phone,addr:o.address,own:true})});
  cand.forEach(function(c){if(c.kind===m.kind||c.type!==m.type)return;var r=score(m,c);if(r)out.push({m:m,c:c,s:r.s,why:r.why})})});
 return out.sort(function(a,b){return b.s-a.s})}
function badge(){var n=user?findMatches().length:0;$("mcount").textContent=n;$("mcount").classList.toggle("hide",!n)}
function side(r,who,phone,addr,own,title){return'<div><h4>'+title+'</h4><p><span class="pill '+r.kind+'">'+(r.kind==="lost"?"Lost":"Found")+'</span> <b>'+(T[r.type]?T[r.type].i:"")+' '+esc(r.item)+'</b></p>'+(r.photo?'<img class="report-photo" src="'+r.photo+'" alt="'+(r.kind==="lost"?"Lost":"Found")+' item photo">':'')+'<p class="mut">'+esc(r.area)+' · '+esc(r.date)+'</p>'+
 (who?'<div class="who">Reported by <b>'+esc(who)+'</b>'+(own?" (you)":"")+'<br>Phone: <a href="tel:'+esc(String(phone).replace(/[^\d+]/g,""))+'">'+esc(phone)+'</a><br>Address: '+(addr?esc(addr):'<i>not shared</i>')+'</div>':'')+'</div>'}
function showMatches(){var a=findMatches();
 $("matches").innerHTML=a.length?a.map(function(x){var hi=x.s>=90;
  return'<article class="mt'+(hi?" hi":"")+'"><div><div class="ring" style="--p:'+x.s+'"><b>'+x.s+'%</b></div><small class="mut">'+(hi?"90%+ match":"High-confidence match")+'</small></div>'+
   side(x.m,x.m.pname,x.m.phone,x.m.address,true,"Your report")+side(x.c,x.c.who,x.c.phone,x.c.addr,x.c.own,x.c.own?"Your other report":"Matching report from another account")+
   '<div class="chips">'+x.why.map(function(w){return'<span>'+esc(w)+'</span>'}).join("")+'</div></article>'}).join(""):
  '<div class="card"><p class="mut">No matches yet. When a lost report and a found report look alike, they appear here with the details of both.</p></div>'}
/* ---- match alerts (same browser/device scope until cloud sync is added) ---- */
var alertKey="yaarin_match_alerts_v1",alertTimer=null;
function alertSeen(){try{return JSON.parse(localStorage.getItem(alertKey+"_"+UID)||"[]")}catch(e){return[]}}
function saveAlertSeen(a){try{localStorage.setItem(alertKey+"_"+UID,JSON.stringify(a.slice(-300)))}catch(e){}}
function matchToken(x){return [x.m.id,x.c.id||x.c.rid||x.c.who,x.s].join("|")}
function notifyMatch(x){
 var title="Finded: possible item match";
 var body=(x.s+"% match — "+x.m.item+". Open Matches to review safely.");
 var toast=$("matchToast");if(toast){toast.textContent=body;toast.classList.remove("hide");clearTimeout(notifyMatch.t);notifyMatch.t=setTimeout(function(){toast.classList.add("hide")},10000)}
 if("Notification" in window && Notification.permission==="granted"){
  try{var n=new Notification(title,{body:body,icon:"img/icon-192.png",tag:"Finded-"+matchToken(x)});n.onclick=function(){window.focus();location.hash="#/matches";n.close()}}catch(e){}
 }
}
function checkNewMatches(initial){if(!user)return;var seen=alertSeen(),now=findMatches().filter(function(x){return x.s>=90}),fresh=[];
 now.forEach(function(x){var t=matchToken(x);if(seen.indexOf(t)<0){fresh.push(x);seen.push(t)}});
 saveAlertSeen(seen);if(!initial&&fresh.length){fresh.forEach(notifyMatch);badge();if(location.hash==="#/matches")showMatches()}
}
function askMatchNotifications(){if(!("Notification" in window)){$("notifyMsg").textContent="This browser does not support notifications. Keep Finded open to see match alerts.";return}
 Notification.requestPermission().then(function(v){$("notifyMsg").textContent=v==="granted"?"Notifications enabled on this device.":"Notifications were not enabled. You can still see matches inside Finded."})}
if($("enableAlerts"))$("enableAlerts").onclick=askMatchNotifications;
/* ---- end matching ---- */

/* ---- router ---- */
function route(){
 $("authView").classList.toggle("hide",!!user);$("shell").classList.toggle("hide",!user);
 if(!user)return;
 var v=(location.hash.match(/^#\/(\w+)/)||[0,"dashboard"])[1];if(v==="admin"&&!isAdmin()){location.hash="#/dashboard";return}if(!T&&0){}
 document.querySelectorAll("[data-v]").forEach(function(s){s.classList.toggle("hide",s.dataset.v!==v)});
 document.querySelectorAll(".side a").forEach(function(a){a.classList.toggle("on",a.dataset.n===v)});
 badge();if(v==="dashboard")dash();if(v==="records")table();if(v==="classes")classes();if(v==="account")account();if(v==="matches")showMatches();if(v==="police")renderPolice();if(v==="admin")renderAdmin();
}
window.onhashchange=route;

/* ---- dashboard ---- */
function dash(){
 var a=recs(),L=a.filter(function(r){return r.kind==="lost"}).length,F=a.length-L,mo=new Date().toISOString().slice(0,7);
 var M=a.filter(function(r){return(r.date||"").slice(0,7)===mo}).length;
 $("stats").innerHTML=[["s1",a.length,"Total reports"],["s2",L,"Lost items"],["s3",F,"Found items"],["s4",M,"This month"],["s1",findMatches().length,"Matches"]].map(function(s){return'<div class="stat '+s[0]+'"><b>'+s[1]+'</b><span>'+s[2]+'</span></div>'}).join("");
 var C=2*Math.PI*50,lp=a.length?L/a.length*C:0;
 $("donut").innerHTML='<circle cx="70" cy="70" r="50" fill="none" stroke="#eceef7" stroke-width="22"/>'+
  (a.length?'<circle cx="70" cy="70" r="50" fill="none" stroke="#14917f" stroke-width="22" stroke-dasharray="'+(C-lp)+' '+C+'" stroke-dashoffset="'+(-lp)+'" transform="rotate(-90 70 70)"/><circle cx="70" cy="70" r="50" fill="none" stroke="#d2572b" stroke-width="22" stroke-dasharray="'+lp+' '+C+'" transform="rotate(-90 70 70)"/>':'')+
  '<text x="70" y="78" text-anchor="middle" font-size="26" font-family="Georgia" fill="#1c1b33">'+a.length+'</text>';
 $("legend").innerHTML='<li><span class="dot" style="background:#d2572b"></span>Lost: '+L+'</li><li><span class="dot" style="background:#14917f"></span>Found: '+F+'</li>';
 var mx=1;Object.keys(T).forEach(function(k){mx=Math.max(mx,a.filter(function(r){return r.type===k}).length)});
 $("bars").innerHTML=Object.keys(T).map(function(k){var n=a.filter(function(r){return r.type===k}).length;return'<div class="bl"><span>'+T[k].i+' '+T[k].n+'</span><div class="track"><i style="width:'+(n/mx*100)+'%"></i></div><b>'+n+'</b></div>'}).join("");
 $("recent").innerHTML=a.length?a.slice(-5).reverse().map(function(r){return'<div class="act">'+(r.photo?'<img class="item-thumb" src="'+r.photo+'" alt="Item photo">':'<div class="ic">'+T[r.type].i+'</div>')+'<div style="flex:1"><b>'+esc(r.item)+'</b><br><small class="mut">'+esc(r.area)+' · '+esc(r.date)+'</small></div><span class="pill '+r.kind+'">'+r.kind+'</span></div>'}).join(""):'<p class="mut">Nothing yet. Start with a new report.</p>';
}

/* ---- report form ---- */
var f=$("f"),tp=$("type"),photoInput=$("itemPhoto"),photoData="";
function clearPhoto(){photoData="";photoInput.value="";$("photoPreview").classList.add("hide");$("photoPreview").innerHTML=""}
function compressPhoto(file){return new Promise(function(resolve,reject){
 if(!file||!file.type||file.type.indexOf("image/")!==0){reject(new Error("Choose an image file."));return}
 if(file.size>12*1024*1024){reject(new Error("Please choose an image smaller than 12 MB."));return}
 var reader=new FileReader();reader.onerror=function(){reject(new Error("Could not read that image."))};
 reader.onload=function(){var img=new Image();img.onerror=function(){reject(new Error("Could not open that image."))};img.onload=function(){
  var max=900,scale=Math.min(1,max/Math.max(img.width,img.height)),w=Math.max(1,Math.round(img.width*scale)),h=Math.max(1,Math.round(img.height*scale)),c=document.createElement("canvas");c.width=w;c.height=h;
  var ctx=c.getContext("2d");ctx.drawImage(img,0,0,w,h);resolve(c.toDataURL("image/jpeg",.68));
 };img.src=reader.result};reader.readAsDataURL(file);
})}
photoInput.onchange=async function(){var file=this.files&&this.files[0],m=$("msg");if(!file){clearPhoto();return}m.textContent="Preparing photo…";m.className="mut";
 try{photoData=await compressPhoto(file);$("photoPreview").innerHTML='<img src="'+photoData+'" alt="Selected item photo"><span>Photo ready to attach</span><button type="button" class="ghost" id="removePhoto">Remove photo</button>';
  $("photoPreview").classList.remove("hide");$("removePhoto").onclick=function(){clearPhoto();m.textContent="Photo removed."};m.textContent="Photo ready.";m.className="ok";
 }catch(err){clearPhoto();m.textContent=err.message;m.className="err"}
};
tp.innerHTML=Object.keys(T).map(function(k){return'<option value="'+k+'">'+T[k].n+'</option>'}).join("");
function sync(){f.querySelectorAll("[data-for]").forEach(function(l){l.classList.toggle("hide",l.dataset.for.split(" ").indexOf(tp.value)<0)})}
tp.onchange=sync;sync();
f.onsubmit=function(e){e.preventDefault();var d=form(e),t=d.type,m=$("msg");m.className="err";
 if(!d.pname||!d.address||!d.phone||!d.area||!d.date){m.textContent="Fill in your name, address, phone, area and date.";return}
 var fl={name:"",model:"",doctype:"",amount:"",brand:"",year:"",plate:"",stype:""};
 if(t==="electronic"){fl.name=d.name;fl.model=d.model}
 if(t==="document"){fl.name=d.name;fl.doctype=d.doctype}
 if(t==="amount")fl.amount=d.amount;
 if(t==="automobile"){fl.name=d.vname;fl.brand=d.brand;fl.year=d.year;fl.plate=d.plate}
 if(t==="simple"){fl.name=d.name;fl.stype=d.stype}
 if(t==="amount"?!(Number(fl.amount)>0):!(fl.name||fl.plate)){m.textContent=t==="amount"?"Enter the amount.":"Enter the item name.";return}
 var item=t==="electronic"?d.name+" ("+(d.model||"no model")+")":t==="document"?d.name+" – "+d.doctype:t==="amount"?"Rs. "+d.amount:t==="automobile"?[d.vname,d.brand,d.year,d.plate].filter(Boolean).join(", "):d.name+" ("+(d.stype||"item")+")";
 var r={id:Date.now(),kind:d.kind,pname:d.pname,address:d.address,phone:d.phone,type:t,item:item,area:d.area,date:d.date,f:fl,pub:d.share==="on",photo:photoData};
 var a=recs();a.push(r);saveRecs(a);if(r.pub)publish(r);
 f.reset();clearPhoto();sync();f.elements.pname.value=user.name;f.elements.phone.value=user.phone;f.elements.date.value=new Date().toISOString().slice(0,10);
 checkNewMatches(false);var n=findMatches().filter(function(x){return x.m.id===r.id&&x.s>=90}).length;badge();
 if(n){location.hash="#/matches"}else{m.className="ok";m.textContent="Saved. No match yet. Finded checks again whenever a new report is added."}};

/* ---- records ---- */
function table(){var q=$("q").value.toLowerCase(),k=$("fk").value;
 var a=recs().filter(function(r){return(!k||r.kind===k)&&(!q||(r.pname+r.area+r.phone+r.item).toLowerCase().indexOf(q)>-1)});
 $("empty").classList.toggle("hide",a.length>0);
 $("rows").innerHTML=a.slice().reverse().map(function(r){return'<tr><td><span class="pill '+r.kind+'">'+r.kind+'</span></td><td>'+esc(r.pname)+'<br><small class="mut">'+esc(r.address)+'</small></td><td>'+esc(r.phone)+'</td><td>'+T[r.type].i+' '+(r.photo?'<br><img class=\"item-thumb\" src=\"'+r.photo+'\" alt=\"Item photo\">':'')+esc(r.item)+'</td><td>'+esc(r.area)+'</td><td>'+esc(r.date)+'</td><td><button class="ghost" data-d="'+r.id+'">Delete</button></td></tr>'}).join("")}
$("q").oninput=table;$("fk").onchange=table;
$("rows").onclick=function(e){var id=e.target.dataset.d;if(id){dropPool(Number(id));saveRecs(recs().filter(function(r){return String(r.id)!==id}));table();badge()}};
$("clr").onclick=function(){if(this.dataset.s){dropPool(null);saveRecs([]);delete this.dataset.s;this.textContent="Clear all";table()}else{this.dataset.s=1;this.textContent="Click again to confirm"}};
$("csv").onclick=function(){var h=["kind","pname","address","phone","type","item","area","date"];
 var s=[h.join(",")].concat(recs().map(function(r){return h.map(function(c){return'"'+cell(r[c])+'"'}).join(",")})).join("\n");
 (async function(){try{var dl=window.claude&&await claude.use("downloads");if(dl){await dl.save({filename:"lost-found.csv",data:s});return}}catch(x){}
  var l=document.createElement("a");l.href=URL.createObjectURL(new Blob([s],{type:"text/csv"}));l.download="lost-found.csv";l.click()})()};

/* ---- classes ---- */
function classes(){var a=recs();
 $("classes").innerHTML=Object.keys(T).map(function(k){var x=T[k],l=a.filter(function(r){return r.type===k&&r.kind==="lost"}).length,fo=a.filter(function(r){return r.type===k&&r.kind==="found"}).length;
 return'<div class="cls"><div class="big">'+x.i+'</div><h3>'+x.n+'</h3><div class="chips">'+x.f.map(function(c){return'<span>'+c+'</span>'}).join("")+'</div><div class="cnt"><span style="color:#d2572b">Lost '+l+'</span><span style="color:#14917f">Found '+fo+'</span></div></div>'}).join("")}

/* ---- administrator controls (local-browser preview only) ---- */
function renderAdmin(){
 if(!isAdmin())return;
 var u=users(),emails=Object.keys(u),st=adminStatuses(),q=($("adminQuery").value||"").toLowerCase();
 $("adminStats").innerHTML=[[emails.length,"Accounts on this device"],[emails.filter(function(e){return st[e]!=="suspended"}).length,"Active locally"],[emails.filter(function(e){return st[e]==="suspended"}).length,"Suspended locally"]].map(function(x,i){return'<div class="stat '+["s1","s3","s4"][i]+'"><b>'+x[0]+'</b><span>'+x[1]+'</span></div>'}).join("");
 var shown=emails.filter(function(e){return e.indexOf(q)>-1});
 $("adminEmpty").classList.toggle("hide",shown.length>0);
 $("adminUsers").innerHTML=shown.map(function(e){var suspended=st[e]==="suspended";return'<tr><td>'+esc(e)+(e===ADMIN_EMAIL?' <span class="pill found">Admin</span>':'')+'</td><td><span class="pill '+(suspended?'lost':'found')+'">'+(suspended?'Suspended':'Active')+'</span></td><td>'+(e===ADMIN_EMAIL?'<span class="mut">Protected admin account</span>':'<button class="ghost" data-admin-toggle="'+esc(e)+'">'+(suspended?'Reactivate':'Suspend')+'</button> <button class="ghost danger" data-admin-delete="'+esc(e)+'">Delete</button>')+'</td></tr>'}).join("");
}
if($("adminQuery"))$("adminQuery").oninput=renderAdmin;
if($("adminRefresh"))$("adminRefresh").onclick=renderAdmin;
if($("adminUsers"))$("adminUsers").onclick=function(e){
 if(!isAdmin())return;
 var toggle=e.target.getAttribute("data-admin-toggle"),del=e.target.getAttribute("data-admin-delete"),st=adminStatuses(),u=users();
 if(toggle){st[toggle]=st[toggle]==="suspended"?"active":"suspended";saveAdminStatuses(st);renderAdmin();$("adminMsg").textContent=toggle+" is now "+st[toggle]+" on this browser only.";return}
 if(del&&del!==ADMIN_EMAIL&&confirm("Delete local account "+del+" and its reports from this browser? This cannot be undone.")){
  delete u[del];saveUsers(u);delete st[del];saveAdminStatuses(st);try{localStorage.removeItem("lf2_rec_"+del)}catch(x){}
  renderAdmin();$("adminMsg").textContent="Local account removed from this browser. No remote account was changed.";
 }
};

/* ---- police assistance (local station directory and requests) ---- */
var POLICE_STATIONS_KEY="finded_police_stations_v1";
async function getPoliceRequests(){try{var raw=localStorage.getItem("lf2_police_requests_"+UID);return raw?await unseal(CK,JSON.parse(raw)):[]}catch(e){return[]}}
async function putPoliceRequests(list){try{localStorage.setItem("lf2_police_requests_"+UID,JSON.stringify(await seal(CK,list)));return true}catch(e){return false}}
function readLocalList(key){try{var x=JSON.parse(localStorage.getItem(key)||"[]");return Array.isArray(x)?x:[]}catch(e){return[]}}
function writeLocalList(key,list){try{localStorage.setItem(key,JSON.stringify(list));return true}catch(e){return false}}
async function renderPolice(){
 var stations=readLocalList(POLICE_STATIONS_KEY),requests=await getPoliceRequests();
 $("stationRows").innerHTML=stations.slice().reverse().map(function(x){return'<tr><td>'+esc(x.station)+'</td><td>'+esc(x.stationId)+'</td><td>'+esc(x.stationArea)+'</td><td><a href="tel:'+esc(x.constablePhone)+'">'+esc(x.constablePhone)+'</a></td><td><button class="ghost" type="button" data-station-delete="'+esc(x.id)+'">Delete</button></td></tr>'}).join("");
 $("stationEmpty").classList.toggle("hide",stations.length>0);
 $("policeRequestRows").innerHTML=requests.slice().reverse().map(function(x){return'<tr><td>'+esc(x.date)+'</td><td>'+esc(x.requestKind)+'</td><td>'+esc(x.details)+'</td><td>'+esc(x.contact)+'</td><td><button class="ghost" type="button" data-request-delete="'+esc(x.id)+'">Delete</button></td></tr>'}).join("");
 $("requestEmpty").classList.toggle("hide",requests.length>0);
}
if($("stationForm"))$("stationForm").onsubmit=function(e){e.preventDefault();var d=form(e),m=$("stationMsg");if(!d.station.trim()||!d.stationId.trim()||!d.constablePhone.trim()||!d.stationArea.trim()){m.textContent="Complete all station fields.";return}var a=readLocalList(POLICE_STATIONS_KEY);a.push({id:String(Date.now()),station:d.station.trim(),stationId:d.stationId.trim(),constablePhone:d.constablePhone.trim(),stationArea:d.stationArea.trim()});if(!writeLocalList(POLICE_STATIONS_KEY,a)){m.textContent="Could not save. Browser storage may be full.";return}e.target.reset();m.textContent="Station contact saved on this device.";renderPolice()};
if($("policeRequestForm"))$("policeRequestForm").onsubmit=async function(e){e.preventDefault();var d=form(e),m=$("requestMsg");if(!d.requester.trim()||!d.contact.trim()||!d.details.trim()){m.textContent="Complete your name, contact and request details.";return}var a=await getPoliceRequests();a.push({id:String(Date.now()),requester:d.requester.trim(),contact:d.contact.trim(),requestKind:d.requestKind,details:d.details.trim(),date:new Date().toISOString().slice(0,10)});if(!await putPoliceRequests(a)){m.textContent="Could not save. Browser storage may be full.";return}e.target.reset();m.textContent="Request saved securely on this device. It has NOT been sent to police.";renderPolice()};
if($("stationRows"))$("stationRows").onclick=function(e){var id=e.target.getAttribute("data-station-delete");if(!id)return;writeLocalList(POLICE_STATIONS_KEY,readLocalList(POLICE_STATIONS_KEY).filter(function(x){return x.id!==id}));renderPolice()};
if($("policeRequestRows"))$("policeRequestRows").onclick=async function(e){var id=e.target.getAttribute("data-request-delete");if(!id)return;var a=await getPoliceRequests();await putPoliceRequests(a.filter(function(x){return x.id!==id}));renderPolice()};

/* ---- boot ---- */
(async function(){
 if(!(window.crypto&&crypto.subtle))$("lmsg").textContent="This browser blocks secure encryption here. Open the app from its https link in a current Chrome, Safari, Edge or Firefox.";
 prefill();
 if(document.querySelector('link[rel=manifest]')&&"serviceWorker" in navigator&&/^https?:/.test(location.protocol))navigator.serviceWorker.register("sw.js").catch(function(){});
 var s=await keepLoad();
 if(s&&s.exp>Date.now()&&users()[s.em]){try{var u=users()[s.em],prof=await unseal(s.key,u.prof);KEY="lf2_rec_"+s.em;UID=await oid(s.em);
  var raw=localStorage.getItem(KEY);R=raw?await unseal(s.key,JSON.parse(raw)):[];CK=s.key;KEEP=true;start(prof,s.em);return}catch(e){await keepClear()}}
 route()})();


/* ---- interface preferences ---- */
var UI_PREF_KEY="found_ui_preferences";
function uiPrefs(){try{return JSON.parse(localStorage.getItem(UI_PREF_KEY)||"{}")}catch(e){return{}}}
function applyUiPrefs(){
 var p=uiPrefs(),theme=["gold","blue","green","midnight"].indexOf(p.theme)>-1?p.theme:"gold";
 document.body.setAttribute("data-theme",theme);
 var motion=p.motion!==false,reduce=!!p.reduce;
 document.body.classList.toggle("motion-on",motion&&!reduce);
 document.body.classList.toggle("reduce-motion",reduce);
 var mt=$("motionToggle"),rt=$("reduceMotionToggle");
 if(mt)mt.checked=motion;if(rt)rt.checked=reduce;
 document.querySelectorAll("[data-theme-choice]").forEach(function(b){
  var active=b.getAttribute("data-theme-choice")===theme;
  b.setAttribute("aria-pressed",active?"true":"false");
 });
}
function saveUiPref(key,value){var p=uiPrefs();p[key]=value;try{localStorage.setItem(UI_PREF_KEY,JSON.stringify(p))}catch(e){}applyUiPrefs()}
function initAppearance(){
 applyUiPrefs();
 var grid=$("themeChoices");
 if(grid)grid.addEventListener("click",function(e){
  var b=e.target.closest("[data-theme-choice]");if(!b)return;
  saveUiPref("theme",b.getAttribute("data-theme-choice"));
  if($("appearanceMsg"))$("appearanceMsg").textContent="Theme updated and saved on this device.";
 });
 if($("motionToggle"))$("motionToggle").addEventListener("change",function(){saveUiPref("motion",this.checked);if(this.checked&&$("reduceMotionToggle")){$("reduceMotionToggle").checked=false;saveUiPref("reduce",false)}});
 if($("reduceMotionToggle"))$("reduceMotionToggle").addEventListener("change",function(){saveUiPref("reduce",this.checked);if(this.checked&&$("motionToggle")){$("motionToggle").checked=false;saveUiPref("motion",false)}});
}
document.addEventListener("DOMContentLoaded",initAppearance);
