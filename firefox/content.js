(() => {
  'use strict';
  const DEFAULT=YTIPA_DEFAULTS, api=YTIPA_API;
  let settings={...DEFAULT}, activeRoot=null, activeHost=null, activePlayer=null, lastText='', lastConfig='', lastIpa='', overlay=null, box=null, queued=false, route=location.href;
  const IMM='#immersive-translate-caption-window';
  const SOURCE='.source-cue,.original-cue,.origin-cue,[class*="source-cue"],[class*="original-cue"],[class*="origin-cue"],[class*="source-caption"],[class*="original-caption"]';
  const TARGET='.target-cue,[class*="target-cue"],[class*="translated-cue"],[class*="target-caption"],[class*="translation-cue"]';
  function rootOf(el) { try {return el.shadowRoot||el.openOrClosedShadowRoot||api.dom?.openOrClosedShadowRoot?.(el)||el;} catch {return el.shadowRoot||el;} }
  function visible(el) {
    if(!el || !el.isConnected)return false;
    const r=el.getBoundingClientRect(), s=getComputedStyle(el);
    return r.width>0&&r.height>0&&s.display!=='none'&&s.visibility!=='hidden'&&Number(s.opacity)!==0;
  }
  const clean=s=>(s||'').replace(/\s+/g,' ').trim();
  function textOf(el){return clean(el.innerText||el.textContent);}
  function outermost(list) {return list.filter(x=>!list.some(y=>y!==x&&y.contains(x)));}
  function extract(root) {
    const get=sel=>outermost([...root.querySelectorAll(sel)].filter(visible));
    const originals=get(SOURCE).filter(x=>!x.closest(TARGET));
    const english=originals.filter(x=>YTIPA.isEnglish(textOf(x)));
    if(english.length)return {text:english.map(textOf).join(' '),elements:english};
    const targets=get(TARGET);
    // Prefer English source, but support English as the translated language as well.
    const leaves=[...root.querySelectorAll('span,div,p,[lang]')].filter(x=>visible(x)&&!x.closest(TARGET)&&!x.querySelector('span,div,p,[lang]')&&YTIPA.isEnglish(textOf(x)));
    if(leaves.length)return {text:leaves.map(textOf).join(' '),elements:leaves};
    const enTargets=targets.filter(x=>YTIPA.isEnglish(textOf(x)));
    if(enTargets.length)return {text:enTargets.map(textOf).join(' '),elements:enTargets};
    return null;
  }
  function findPlayer(){return [...document.querySelectorAll('#movie_player,.html5-video-player')].find(p=>visible(p)&&p.querySelector('video'))||null;}
  function findCaption(player) {
    const host=player.querySelector(IMM)||document.querySelector(IMM);
    if(visible(host)) {
      const root=rootOf(host), cap=extract(root);
      return {host,root,cap};
    }
    if(settings.native){
      const native=player.querySelector('.ytp-caption-window-container,#ytp-caption-window-container');
      if(visible(native)) {
        const windows=[...native.querySelectorAll('.caption-window')].filter(visible);
        const parts=(windows.length?windows:[native]).flatMap(w=>[...w.querySelectorAll('.ytp-caption-segment')].filter(visible));
        const text=parts.map(textOf).join(' ');
        const cap=YTIPA.isEnglish(text)?{text,elements:parts}:null;
        return {host:native,root:native,cap};
      }
    }
    return {host:null,root:null,cap:null};
  }
  function ensureOverlay(player){
    if(overlay?.parentNode===player)return;
    overlay?.remove();
    overlay=document.createElement('div');
    overlay.id='yt-american-ipa-overlay';
    overlay.dataset.ytipaRenderer='above115';
    overlay.setAttribute('aria-hidden','true');
    overlay.style.cssText='all:initial;position:absolute;z-index:2147483646;left:0;top:0;pointer-events:none;display:none;width:max-content;';
    const shadow=overlay.attachShadow({mode:'open'});
    box=document.createElement('div');
    box.style.cssText='box-sizing:border-box;font-family:Arial,"Noto Sans",sans-serif;font-weight:500;line-height:1.25;text-align:center;white-space:normal;overflow-wrap:anywhere;text-shadow:0 1px 3px #000;padding:2px 9px;border-radius:3px;width:max-content;max-width:100%;';
    shadow.append(box);player.append(overlay);
  }
  // Restore legacy caption shifts at startup only. Never move captions in this version.
  const marker='data-ytipa-original-translate';
  function hide(){if(overlay)overlay.style.display='none';}
  function bounds(elements){
    const r=elements.map(x=>x.getBoundingClientRect()).filter(x=>x.width&&x.height);
    if(!r.length)return null;
    return {left:Math.min(...r.map(x=>x.left)),right:Math.max(...r.map(x=>x.right)),top:Math.min(...r.map(x=>x.top)),bottom:Math.max(...r.map(x=>x.bottom))};
  }
  function position(player,host,cap){
    const p=player.getBoundingClientRect(), root=rootOf(host);
    // Include both language lines, even if Immersive Translate uses unfamiliar class names.
    const candidates=[...root.querySelectorAll(`${SOURCE},${TARGET},.ytp-caption-segment`)].filter(visible);
    const leaves=[...root.querySelectorAll('span,div,p,[lang]')].filter(x=>visible(x)&&!x.querySelector('span,div,p,[lang]')&&textOf(x));
    const native=[...player.querySelectorAll('.ytp-caption-segment')].filter(visible);
    const r=bounds([...cap.elements,...candidates,...leaves,...native]);
    if(!r){hide();return;}
    const width=player.clientWidth||p.width, height=player.clientHeight||p.height;
    if(!width||!height){hide();return;}
    const sx=p.width/width||1, sy=p.height/height||1;
    const center=((r.left+r.right)/2-p.left)/sx;
    overlay.style.maxWidth=Math.max(1,width-24)+'px';
    overlay.style.visibility='hidden';
    overlay.style.display='block';
    const w=overlay.offsetWidth,h=overlay.offsetHeight;
    const y=Math.floor((r.top-p.top)/sy-h-6);
    if(y<4||y+h>height||w>width-8){hide();return;}
    overlay.style.left=Math.round(Math.max(4,Math.min(width-w-4,center-w/2)))+'px';
    overlay.style.top=y+'px';
    // Verify viewport-space geometry as well; never show IPA over any caption.
    const placed=overlay.getBoundingClientRect();
    if(placed.bottom>r.top-2||placed.top<p.top||placed.left<p.left||placed.right>p.right){hide();return;}
    overlay.style.visibility='visible';
  }
  const observer=new MutationObserver(schedule);
  function observe(root,host,player){
    if(root===activeRoot&&host===activeHost&&player===activePlayer)return;
    observer.disconnect();activeRoot=root;activeHost=host;activePlayer=player;
    if(root)observer.observe(root,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['style','class','hidden']});
    if(host&&root!==host)observer.observe(host,{attributes:true,attributeFilter:['style','class','hidden']});
    if(player&&player!==root)observer.observe(player,{attributes:true,attributeFilter:['class','style']});
  }
  function update(){
    queued=false;
    if(location.href!==route){route=location.href;lastText='';lastConfig='';hide();}
    if(!settings.enabled){hide();return;}
    const player=findPlayer();if(!player){observe(null,null,null);hide();return;}
    const {host,root,cap}=findCaption(player);observe(root,host,player);
    if(!cap||!cap.text){hide();return;}
    ensureOverlay(player);
    const cfg=JSON.stringify(settings);
    if(lastText!==cap.text||lastConfig!==cfg){lastText=cap.text;lastConfig=cfg;lastIpa=YTIPA.transcribe(cap.text,settings);}
    // Strip surrounding IPA delimiters at the actual subtitle rendering boundary.
    const display=lastIpa.replace(/^[\s/]+|[\s/]+$/g,'');
    if(!display){hide();return;}
    if(box.textContent!==display)box.textContent=display;
    box.style.setProperty('font-size', Math.max(10,Math.min(72,Number(settings.size)||DEFAULT.size))+'px', 'important');
    box.style.setProperty('color',YTIPA_color(settings.color,DEFAULT.color),'important');
    box.style.setProperty('background-color',YTIPA_background(settings),'important');
    position(player,host,cap);
  }
  function schedule(){if(!queued){queued=true;requestAnimationFrame(update);}}
  // Clear orphaned overlays from an older build after an extension reload.
  document.querySelectorAll('#yt-american-ipa-overlay').forEach(el=>el.remove());
  document.querySelectorAll(`[${marker}]`).forEach(el=>{try{const {value,priority}=JSON.parse(el.getAttribute(marker));if(value)el.style.setProperty('translate',value,priority);else el.style.removeProperty('translate');}catch{}el.removeAttribute(marker);});
  window.addEventListener('pagehide',hide);
  api.storage.local.get(DEFAULT).then(v=>{settings={...DEFAULT,...v};schedule();}).catch(schedule);
  api.storage.onChanged.addListener((changes,area)=>{if(area==='local'){for(const [k,v] of Object.entries(changes))if(k in DEFAULT)settings[k]=v.newValue??DEFAULT[k];schedule();}});
  document.addEventListener('yt-navigate-finish',()=>{hide();schedule();});
  document.addEventListener('fullscreenchange',schedule);
  window.addEventListener('resize',schedule);
  // Detect replaced subtitle roots and layout changes even without a DOM event.
  setInterval(schedule,250);
  schedule();
})();
