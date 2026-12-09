const defaults=YTIPA_DEFAULTS, api=YTIPA_API;
const fields=Object.fromEntries(Object.keys(defaults).map(k=>[k,document.getElementById(k)]));
const colors=['color','background'];
const getValue=e=>e.type==='checkbox'?e.checked:e.type==='range'?Number(e.value):e.value;
function preview(){
 const p=document.getElementById('preview'), uk=fields.accent.value==='uk',weak=fields.weak.checked;
 document.getElementById('sizeValue').textContent=fields.size.value+' px';
 document.getElementById('opacityValue').textContent=fields.opacity.value+'%';
 const size=Number(fields.size.value);
 p.style.setProperty('font-size',Math.min(size,32)+'px','important');
 document.querySelector('.preview-label').textContent=size>32?'PREVIEW · SCALED':'PREVIEW';
 p.style.setProperty('color',YTIPA_color(fields.color.value,defaults.color),'important');
 p.style.setProperty('background-color',YTIPA_background({background:fields.background.value,opacity:fields.opacity.value}),'important');
 p.textContent=YTIPA.transcribe('I can talk to the teacher.',{accent:uk?'uk':'us',weak,stress:fields.stress.checked});p.hidden=!fields.enabled.checked;
}
function fill(v){for(const [k,e] of Object.entries(fields)){if(e.type==='checkbox')e.checked=v[k];else e.value=colors.includes(k)?YTIPA_color(v[k],defaults[k]):v[k];}for(const k of colors)document.getElementById(k+'Hex').value=fields[k].value;preview();}
const status=document.createElement('div');status.id='status';status.setAttribute('role','status');document.body.append(status);
function error(e){status.textContent='Could not save settings: '+e.message;}
function save(v){try{api.storage.local.set(v).catch(error);}catch(e){error(e);}}
fill(defaults);
let touched=new Set();
api.storage.local.get(defaults).then(v=>{for(const k of touched)v[k]=getValue(fields[k]);fill(v);}).catch(error);
for(const [k,e] of Object.entries(fields)){
 const update=()=>{touched.add(k);if(colors.includes(k))document.getElementById(k+'Hex').value=e.value;preview();save({[k]:getValue(e)});};
 e.addEventListener('input',update);e.addEventListener('change',update);
}
for(const k of colors){const hex=document.getElementById(k+'Hex');const update=()=>{const val=hex.value.trim();if(/^#?[0-9a-f]{6}$/i.test(val)){fields[k].value=val.startsWith('#')?val:'#'+val;touched.add(k);preview();save({[k]:fields[k].value});}};hex.addEventListener('input',update);hex.addEventListener('change',()=>{update();hex.value=fields[k].value;});}
document.getElementById('reset').addEventListener('click',()=>{Object.keys(defaults).forEach(k=>touched.add(k));fill(defaults);save(defaults);});

// Show the donation link only when the local image loads.
{
 const link=document.getElementById("bmcLink"), image=document.getElementById("bmcButton");
 image.addEventListener("load",()=>{link.hidden=false;});
 image.addEventListener("error",()=>{link.hidden=true;});
 image.src="bmc-button.png";
}
