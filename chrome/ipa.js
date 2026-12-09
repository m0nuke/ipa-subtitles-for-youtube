(() => {
  'use strict';
  const lexicon=globalThis.YTIPA_LEXICON;
  const own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
  const vowels='ɑæɒɔɜəɪʊʌaeiouɚɝ';
  const nextVowel=new RegExp('^[.ˈˌ]*['+vowels+']');
  function british(us){
    let s=us.replace(/oʊ/g,'əʊ').replace(/t̬/g,'t');
    // Non-rhotic pronunciation: retain r before vowels, omit it before consonants.
    s=s.replace(/ɝː/g,(m,i,a)=>nextVowel.test(a.slice(i+m.length))?'ɜːr':i+m.length===a.length?'ɜːʳ':'ɜː');
    s=s.replace(/ɚ/g,(m,i,a)=>nextVowel.test(a.slice(i+1))?'ər':i+1===a.length?'əʳ':'ə');
    s=s.replace(/([ɑɔɜ]ː|[aeɪʊə]ʊ|aɪ|[aeɪʊə])r/g,(m,v,i,a)=>{
      if(nextVowel.test(a.slice(i+m.length)))return m;
      const nucleus={'e':'eə','ɪ':'ɪə','ʊ':'ʊə','aɪ':'aɪə','aʊ':'aʊə'}[v]||v;
      return nucleus+(i+m.length===a.length?'ʳ':'');
    });
    return s;
  }
  function base(k,accent){if(!own(lexicon,k))return null; const p=lexicon[k];return accent==='uk'?(p[1]||british(p[0])):p[0];}
  const endsSibilant=/(?:s|z|ʃ|ʒ|tʃ|dʒ)$/;
  const voiceless=/(?:p|t|k|f|θ|s|ʃ|tʃ)$/;
  function suffix(p,kind,accent){
    const last=p.replace(/ʳ$/,'');
    if(kind==='s')return last+(endsSibilant.test(last)?'.ɪz':voiceless.test(last)?'s':'z');
    if(kind==='ed')return last+(/[td]$/.test(last)?'.ɪd':voiceless.test(last)?'t':'d');
    if(kind==='ing'||kind==='er'||kind==='est'){
      const v=kind==='ing'?'ɪŋ':kind==='est'?'ɪst':accent==='uk'?'əʳ':'ɚ';
      if(p.endsWith('ʳ'))return p.slice(0,-1)+'.r'+v;
      let stem=p;
      if(accent==='us'&&!/[.ˈˌ]/.test(p)&&/[æeɪʊʌɑːoʊaɪeɪ]t$/.test(p))stem=p.slice(0,-1)+'t̬';
      return stem+'.'+v;
    }
    return p+'.li';
  }
  function inflected(k,accent){
    let kind,candidates=[];
    if(k.endsWith("'s")){kind='s';candidates=[k.slice(0,-2)];}
    else if(k.endsWith('ies')){kind='s';candidates=[k.slice(0,-3)+'y',k.slice(0,-1)];}
    else if(k.endsWith('ied')){kind='ed';candidates=[k.slice(0,-3)+'y',k.slice(0,-1)];}
    else if(k.endsWith('ing')){kind='ing';let s=k.slice(0,-3);candidates=[s,s+'e'];if(/([b-df-hj-np-tv-z])\1$/.test(s))candidates.push(s.slice(0,-1));}
    else if(k.endsWith('ed')){kind='ed';let s=k.slice(0,-2);candidates=[k.slice(0,-1),s];if(/([b-df-hj-np-tv-z])\1$/.test(s))candidates.push(s.slice(0,-1));}
    else if(k.endsWith('s')){kind='s';candidates=[k.slice(0,-1)];if(/(?:[sxz]|ch|sh|o)es$/.test(k))candidates.push(k.slice(0,-2));}
    else if(k.endsWith('ly')){kind='ly';let s=k.slice(0,-2);candidates=[s];if(s.endsWith('i'))candidates.push(s.slice(0,-1)+'y');}
    // Only produce regular inflections when a known base exists.
    for(const c of candidates){if(c.length<2)continue;const p=base(c,accent);if(p)return suffix(p,kind,accent);}
    return null;
  }
  const letters={a:'eɪ',b:'biː',c:'siː',d:'diː',e:'iː',f:'ef',g:'dʒiː',h:'eɪtʃ',i:'aɪ',j:'dʒeɪ',k:'keɪ',l:'el',m:'em',n:'en',o:'oʊ',p:'piː',q:'kjuː',r:'ɑːr',s:'es',t:'tiː',u:'juː',v:'viː',w:'ˈdʌb.əl.juː',x:'eks',y:'waɪ',z:'ziː'};
  const initials=new Set(['AI','IT','US','UK','EU','UI','ID','CEO','GPU','CPU','IPA','CC','USB','HTML','CSS','API','URL','HTTP','HTTPS','VPN','BBC','CNN','TV','PC','USB','DNA','RNA','GDP','FBI','CIA','NASA']);
  const numbers='zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(' ');
  const tens='  twenty thirty forty fifty sixty seventy eighty ninety'.split(' ');
  function spellNumber(s){if(s.length>9||/^0\d/.test(s))return [...s].map(x=>numbers[+x]).join(' ');const n=Number(s);if(n<20)return numbers[n];if(n<100)return tens[Math.floor(n/10)]+(n%10?' '+numbers[n%10]:'');for(const [v,label] of [[1000000,'million'],[1000,'thousand'],[100,'hundred']]){if(n>=v)return spellNumber(String(Math.floor(n/v)))+' '+label+(n%v?' '+spellNumber(String(n%v)):'');}}
  function word(raw,accent){
    const k=raw.toLowerCase().replace(/[’‘]/g,"'");
    if(/^\d+$/.test(k))return spellNumber(k).split(' ').map(x=>word(x,accent)).join(' ');
    if(initials.has(raw)&&raw!=='NASA')return [...k].map(x=>accent==='uk'?(x==='z'?'zed':british(letters[x])):letters[x]).join(' ');
    if(raw==='NASA')return 'ˈnæs.ə';
    return base(k,accent)||inflected(k,accent)||'['+raw+']';
  }
  // Weak forms are deliberately limited to common function words. Context is heuristic.
  const weak={a:'ə',an:'ən',the:'ðə',and:'ənd',or:['ɚ','əʳ'],but:'bət',for:['fɚ','fəʳ'],of:'əv',to:'tə',from:'frəm',at:'ət',as:'əz',than:'ðən',that:'ðət',some:'səm',can:'kən',could:'kəd',should:'ʃəd',would:'wəd',must:'məst',am:'əm',are:['ɚ','əʳ'],was:'wəz',were:['wɚ','wəʳ'],be:'bi',been:'bɪn',do:'də',does:'dəz',have:'həv',has:'həz',had:'həd',will:'wəl',shall:'ʃəl',he:'hi',she:'ʃi',we:'wi',me:'mi',him:'ɪm',her:['hɚ','həʳ'],them:'ðəm',us:'əs',you:'jə',your:['jɚ','jəʳ'],there:['ðɚ','ðəʳ']};
  const token=/[A-Za-z]+(?:['’‘][A-Za-z]+)*|\d+/g;
  function transcribe(text,options={}){
    if(typeof options==='boolean')options={stress:options};
    const {accent='us',stress=true,weak:useWeak=true}=options;
    const source=String(text).replace(/\[(?:music|applause|laughter|laughs|inaudible|cheering)\]|\((?:music|applause|laughter|laughs|inaudible|cheering)\)/gi,' ');
    const words=[...source.matchAll(token)];let i=0;
    const result=source.replace(token,(raw,offset)=>{
      const k=raw.toLowerCase(), n=i++, next=words[n+1], prev=words[n-1];
      const strong=word(raw,accent);
      if(!useWeak||!own(weak,k)||initials.has(raw))return strong;
      const gap=next?source.slice(offset+raw.length,next.index):'';
      if((!next||/[.!?;:]/.test(gap))&&!['a','an','the'].includes(k))return strong;
      if(k==='can'&&prev&&/^(a|an|the|this|that|my|your|his|her|one|each|some)$/i.test(prev[0]))return strong;
      if(k==='that'&&next&&!/^(i|you|he|she|it|we|they|there|this|the|a|an|my|your|his|her|our|their)$/i.test(next[0]))return strong;
      if(k==='there'&&next&&!/^(is|are|was|were|has|have|will|can|could|may|might|should|would)$/i.test(next[0]))return strong;
      if((k==='the'||k==='to')&&next&&nextVowel.test(word(next[0],accent)))return k==='the'?'ði':'tu';
      return Array.isArray(weak[k])?weak[k][accent==='uk'?1:0]:weak[k];
    }).replace(/\s+/g,' ').trim();
    return stress?result:result.replace(/[ˈˌ]/g,'');
  }
  function isEnglish(text){const latin=(text.match(/[A-Za-z]/g)||[]).length,other=(text.match(/[^\p{Script=Latin}\p{Number}\p{Punctuation}\p{Symbol}\p{Separator}\s]/gu)||[]).length;return latin>0&&other<=latin*.15;}
  globalThis.YTIPA={transcribe,isEnglish};
})();
