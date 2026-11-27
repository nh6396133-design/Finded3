(function(){
  var btn=document.getElementById("installApp");
  if(!btn)return;
  var deferred=null;
  var isIOS=/iphone|ipad|ipod/i.test(navigator.userAgent);
  var isStandalone=window.matchMedia("(display-mode: standalone)").matches || window.navigator.standalone===true;
  if(isStandalone){btn.hidden=true;return;}
  if(isIOS){
    btn.hidden=false;
    btn.textContent="＋ Add Finded to Home Screen";
    btn.addEventListener("click",function(){
      alert("To install Finded on iPhone/iPad:\n1. Open this website in Safari.\n2. Tap the Share button.\n3. Choose “Add to Home Screen”.\n4. Tap Add.");
    });
  }
  window.addEventListener("beforeinstallprompt",function(e){
    e.preventDefault();deferred=e;btn.hidden=false;
  });
  btn.addEventListener("click",async function(){
    if(!deferred)return;
    deferred.prompt();
    try{await deferred.userChoice;}catch(e){}
    deferred=null;btn.hidden=true;
  });
  window.addEventListener("appinstalled",function(){btn.hidden=true;deferred=null;});
})();