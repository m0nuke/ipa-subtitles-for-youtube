globalThis.YTIPA_DEFAULTS = Object.freeze({enabled:true, size:18, color:'#b0b0b0', background:'#000000', opacity:75, stress:true, native:true, accent:'us', weak:true});
globalThis.YTIPA_API = globalThis.browser || globalThis.chrome;
globalThis.YTIPA_color = (value,fallback) => /^#[0-9a-f]{6}$/i.test(value||'') ? value.toLowerCase() : fallback;
globalThis.YTIPA_background = (settings) => {
  const hex=YTIPA_color(settings.background,YTIPA_DEFAULTS.background);
  const rgb=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16));
  const n=Number(settings.opacity), alpha=Number.isFinite(n)?Math.max(0,Math.min(100,n))/100:YTIPA_DEFAULTS.opacity/100;
  return `rgba(${rgb.join(',')},${alpha})`;
};
