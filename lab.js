/* =========================================================================
   Laboratorio · Juan Beltran
   Crea cócteles con lo que hay en la barra y ponlos a prueba con 6 jueces:
   3 profesionales (ficha de cata + araña de sabores) y 3 de gusto de pueblo.
   Todo se calcula aquí mismo (sin internet ni IA): dulzor, acidez, alcohol,
   dilución, cuerpo, aroma, frescura y equilibrio con reglas de coctelería.
   ========================================================================= */
(()=>{
'use strict';
const LS='jbLab1';
let st;try{st=JSON.parse(localStorage.getItem(LS)||'{}')}catch(e){st={}}
st.custom=st.custom||[];st.saved=st.saved||[];st.off=st.off||[];
const persist=()=>{try{localStorage.setItem(LS,JSON.stringify(st))}catch(e){}};
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const cl=(v,a=0,b=10)=>Math.max(a,Math.min(b,v));
const r1=v=>Math.round(v*10)/10;
const fmtMl=v=>(Math.round(v*10)/10).toString().replace('.',',');
/* todo se muestra en onzas (1 oz = 30 ml, cuartos de onza) */
const OZ=30;const fmtOz=ml=>{const q=Math.round(ml/OZ*4);const w=Math.floor(q/4),f=['','¼','½','¾'][q%4];return (w?w+(f?' '+f:''):(f||'0'))};
const ozText=s=>String(s).replace(/(\d+(?:,\d+)?)(?:–(\d+(?:,\d+)?))?\s?ml\b/g,(m,a,b)=>{const n=x=>fmtOz(parseFloat(x.replace(',','.')));return b?`${n(a)}–${n(b)} oz`:`${n(a)} oz`});
const uid=()=>Math.random().toString(36).slice(2,9);

/* ---------------- ingredientes de la barra de Social ----------------
   por cada 100 ml: abv (%), sug (g azúcar), acid (% ácido), bit (amargor 0-10),
   body (cuerpo 0-10), aro {familia: intensidad}, col [r,g,b], op (opacidad 0-1)
   unit ≠ ml → por unidad (hojas, rodajas, pizca)                           */
const CATS=['Destilados','Licores','Frutas y jugos','Dulces','Lácteos y otros','Para alargar','Hierbas y especias'];
const BASE=[
 {id:'vodka',n:'Vodka',cat:'Destilados',abv:40,sug:0,acid:0,bit:0,body:1,aro:{},col:[245,245,240],op:0},
 {id:'gin',n:'Ginebra',cat:'Destilados',abv:40,sug:0,acid:0,bit:1,body:1,aro:{enebro:6,herbal:3,'cítrico':1},col:[245,245,240],op:0},
 {id:'ronb',n:'Ron blanco',cat:'Destilados',abv:38,sug:0,acid:0,bit:0,body:1.5,aro:{'caña':4},col:[245,243,235],op:0},
 {id:'caldas',n:'Ron Caldas',cat:'Destilados',abv:35,sug:2,acid:0,bit:.5,body:2.5,aro:{caramelo:5,madera:3,vainilla:2},col:[150,85,30],op:.1,local:1},
 {id:'caldas8',n:'Ron Caldas 8 años',cat:'Destilados',abv:37,sug:1.5,acid:0,bit:1,body:3,aro:{madera:6,caramelo:4,vainilla:3},col:[140,70,25],op:.1,local:1},
 {id:'tequila',n:'Tequila',cat:'Destilados',abv:38,sug:0,acid:0,bit:.5,body:1.5,aro:{agave:6,herbal:1},col:[245,240,225],op:0},
 {id:'whisky',n:"Whisky (Buchanan's)",cat:'Destilados',abv:40,sug:0,acid:0,bit:1.5,body:2.5,aro:{madera:5,vainilla:3,ahumado:2},col:[190,120,40],op:.05},
 {id:'oldparr',n:'Whisky Old Parr',cat:'Destilados',abv:40,sug:0,acid:0,bit:1.5,body:2.5,aro:{madera:5,miel:2,ahumado:2},col:[185,115,40],op:.05},
 {id:'guaro',n:'Aguardiente',cat:'Destilados',abv:29,sug:3,acid:0,bit:.5,body:1,aro:{'anís':6},col:[245,245,240],op:0,local:1},
 {id:'bolegancho',n:'Bolegancho',cat:'Destilados',abv:30,sug:8,acid:0,bit:1,body:2,aro:{'anís':7,panela:4},col:[225,205,160],op:.05,local:2},
 {id:'triple',n:'Triple sec',cat:'Licores',abv:35,sug:25,acid:0,bit:.5,body:2,aro:{naranja:7},col:[250,245,235],op:0},
 {id:'curacao',n:'Blue curaçao',cat:'Licores',abv:25,sug:30,acid:0,bit:.5,body:2,aro:{naranja:6},col:[20,110,230],op:0},
 {id:'cafel',n:'Licor de café',cat:'Licores',abv:20,sug:40,acid:.1,bit:2.5,body:4,aro:{'café':7,caramelo:2},col:[55,30,15],op:.2,local:1},
 {id:'baileys',n:'Baileys',cat:'Licores',abv:17,sug:20,acid:0,bit:.5,body:8,aro:{crema:6,cacao:3},col:[200,170,130],op:.9},
 {id:'vino',n:'Vino tinto',cat:'Licores',abv:12,sug:.3,acid:.6,bit:3,body:3,aro:{'frutos rojos':5,vino:5},col:[110,15,30],op:.2},
 {id:'limon',n:'Zumo de limón',cat:'Frutas y jugos',abv:0,sug:1.5,acid:6,bit:.5,body:.5,aro:{'cítrico':5},col:[235,240,200],op:.25},
 {id:'naranja',n:'Jugo de naranja',cat:'Frutas y jugos',abv:0,sug:9,acid:.8,bit:0,body:2,aro:{naranja:5},col:[250,170,40],op:.7},
 {id:'mandarina',n:'Jugo de mandarina',cat:'Frutas y jugos',abv:0,sug:10,acid:1,bit:0,body:2,aro:{naranja:6},col:[250,150,30],op:.7},
 {id:'maracuya',n:'Pulpa de maracuyá',cat:'Frutas y jugos',abv:0,sug:11,acid:3.5,bit:0,body:3,aro:{tropical:8},col:[250,200,40],op:.7,local:1},
 {id:'pina',n:'Jugo de piña',cat:'Frutas y jugos',abv:0,sug:12,acid:.8,bit:0,body:2.5,aro:{tropical:6},col:[250,225,110],op:.6},
 {id:'mango',n:'Pulpa de mango',cat:'Frutas y jugos',abv:0,sug:14,acid:.5,bit:0,body:5,aro:{tropical:7},col:[250,175,40],op:.9,local:1},
 {id:'fresa',n:'Pulpa de fresa',cat:'Frutas y jugos',abv:0,sug:6,acid:1,bit:0,body:3,aro:{'frutos rojos':7},col:[220,40,60],op:.8},
 {id:'sirope',n:'Sirope simple',cat:'Dulces',abv:0,sug:62,acid:0,bit:0,body:2.5,aro:{},col:[250,250,245],op:0},
 {id:'granadina',n:'Granadina',cat:'Dulces',abv:0,sug:70,acid:.2,bit:0,body:3,aro:{'frutos rojos':4},col:[200,20,50],op:.1},
 {id:'miel',n:'Miel',cat:'Dulces',abv:0,sug:80,acid:.1,bit:0,body:6,aro:{floral:5,miel:5},col:[220,160,40],op:.2},
 {id:'coco',n:'Crema de coco',cat:'Dulces',abv:0,sug:40,acid:0,bit:0,body:8,aro:{coco:7},col:[250,248,240],op:.95},
 {id:'condensada',n:'Leche condensada',cat:'Dulces',abv:0,sug:55,acid:0,bit:0,body:9,aro:{crema:5},col:[250,245,230],op:.95},
 {id:'skiwi',n:'Sirope de kiwi',cat:'Dulces',abv:0,sug:60,acid:.5,bit:0,body:2.5,aro:{verde:5},col:[140,200,60],op:.2},
 {id:'sfrutos',n:'Sirope de frutos rojos',cat:'Dulces',abv:0,sug:60,acid:.5,bit:0,body:2.5,aro:{'frutos rojos':6},col:[170,20,60],op:.2},
 {id:'ssandia',n:'Sirope de sandía y lichi',cat:'Dulces',abv:0,sug:60,acid:.3,bit:0,body:2.5,aro:{floral:3,tropical:3},col:[245,110,130],op:.2},
 {id:'leche',n:'Leche',cat:'Lácteos y otros',abv:0,sug:5,acid:0,bit:0,body:5,aro:{crema:3},col:[250,250,245],op:1},
 {id:'clara',n:'Clara de huevo',cat:'Lácteos y otros',abv:0,sug:0,acid:0,bit:0,body:3,aro:{},col:[250,250,245],op:.6,foam:1},
 {id:'espresso',n:'Espresso',cat:'Lácteos y otros',abv:0,sug:0,acid:.3,bit:7,body:2.5,aro:{'café':9},col:[45,25,12],op:.9,local:1},
 {id:'soda',n:'Soda',cat:'Para alargar',abv:0,sug:0,acid:.05,bit:0,body:0,aro:{},col:[250,250,250],op:0,carb:1},
 {id:'bretana',n:'Soda Bretaña',cat:'Para alargar',abv:0,sug:0,acid:.05,bit:0,body:0,aro:{},col:[250,250,250],op:0,carb:1,local:1},
 {id:'gingerale',n:'Ginger ale',cat:'Para alargar',abv:0,sug:9,acid:.2,bit:0,body:.5,aro:{picante:2},col:[245,230,190],op:0,carb:1},
 {id:'gingerbeer',n:'Ginger beer',cat:'Para alargar',abv:0,sug:10,acid:.3,bit:.5,body:1,aro:{picante:5},col:[235,215,160],op:.3,carb:1},
 {id:'coca',n:'Coca-Cola',cat:'Para alargar',abv:0,sug:10.6,acid:.1,bit:.5,body:1,aro:{caramelo:3},col:[60,25,10],op:.3,carb:1},
 {id:'cocazero',n:'Coca-Cola Zero',cat:'Para alargar',abv:0,sug:0,acid:.1,bit:.5,body:.5,aro:{caramelo:2},col:[60,25,10],op:.3,carb:1},
 {id:'agua',n:'Agua',cat:'Para alargar',abv:0,sug:0,acid:0,bit:0,body:0,aro:{},col:[250,250,250],op:0},
 {id:'hierbabuena',n:'Hierbabuena',cat:'Hierbas y especias',unit:'hojas',per:{aro:{mentolado:.7,herbal:.2}},col:[60,150,70]},
 {id:'jengibre',n:'Jengibre fresco',cat:'Hierbas y especias',unit:'rodajas',per:{aro:{picante:1}}},
 {id:'sal',n:'Sal',cat:'Hierbas y especias',unit:'pizcas',per:{sal:1}},
];
const UNITS_TXT={hojas:'hojas',rodajas:'rodajas',pizcas:'pizca(s)'};
function allIng(){return BASE.concat(st.custom).filter(i=>!st.off.includes(i.id))}
function ingBy(id){return BASE.concat(st.custom).find(i=>i.id===id)}
function defMl(i){if(i.unit)return i.id==='hierbabuena'?6:1;return {Destilados:45,Licores:15,'Frutas y jugos':22.5,Dulces:15,'Lácteos y otros':i.id==='clara'?20:30,'Para alargar':90}[i.cat]||15}
function stepOf(i){return i.unit?1:(i.cat==='Para alargar'?15:7.5)}

/* ---------------- técnicas, vasos, hielo, herramientas, decoración ---------------- */
const TECH=[
 {id:'shake',n:'Shakeado',d:'Coctelera con hielo, colado'},
 {id:'stir',n:'Refrescado',d:'Vaso mezclador y cuchara'},
 {id:'build',n:'Construido',d:'Directo en el vaso con hielo'},
 {id:'direct',n:'Directo',d:'Servido tal cual, sin enfriar'},
];
const GLASS=[
 {id:'coupe',n:'Copa coupe',cap:200,svg:'M14 12h36c0 14-8 22-18 22S14 26 14 12zM32 34v18M22 54h20'},
 {id:'martini',n:'Copa martini',cap:180,svg:'M10 12h44L32 36zM32 36v16M22 54h20'},
 {id:'nick',n:'Nick & Nora',cap:150,svg:'M18 10h28c0 16-6 24-14 24S18 26 18 10zM32 34v18M23 54h18'},
 {id:'margarita',n:'Copa margarita',cap:300,svg:'M8 12h48c0 8-8 12-16 12-2 6-4 10-8 10s-6-4-8-10C16 24 8 20 8 12zM32 34v18M22 54h20'},
 {id:'rocks',n:'Rocks',cap:280,svg:'M16 22h32l-3 32H19z'},
 {id:'drocks',n:'Doble rocks',cap:350,svg:'M14 18h36l-3 36H17z'},
 {id:'highball',n:'Highball',cap:350,svg:'M20 8h24l-2 46H22z'},
 {id:'collins',n:'Collins',cap:420,svg:'M21 4h22l-1 50H22z'},
 {id:'balon',n:'Copa balón',cap:600,svg:'M14 10h36c2 18-6 28-18 28S12 28 14 10zM32 38v14M22 54h20'},
 {id:'vino',n:'Copa de vino',cap:450,svg:'M18 8h28c2 16-4 26-14 26S16 24 18 8zM32 34v18M22 54h20'},
 {id:'flauta',n:'Flauta',cap:180,svg:'M25 6h14c0 22-2 30-7 30s-7-8-7-30zM32 36v16M23 54h18'},
 {id:'cobre',n:'Taza de cobre',cap:450,svg:'M16 14h28v32a6 6 0 0 1-6 6H22a6 6 0 0 1-6-6zM44 22h6a4 4 0 0 1 0 14h-6'},
 {id:'tiki',n:'Tiki / hurricane',cap:450,svg:'M22 6h20c-4 10 4 16 0 28-2 8 2 12 2 20H20c0-8 4-12 2-20-4-12 4-18 0-28z'},
 {id:'shot',n:'Caballito',cap:45,svg:'M24 30h16l-2 22H26z'},
];
const ICE=[
 {id:'none',n:'Sin hielo',frac:0,dil:0},
 {id:'cubos',n:'Cubos',frac:.4,dil:.12},
 {id:'bloque',n:'Bloque grande',frac:.35,dil:.07},
 {id:'esfera',n:'Esfera',frac:.3,dil:.06},
 {id:'picado',n:'Picado / frappé',frac:.6,dil:.25},
];
const TOOLS=[
 {id:'jigger',n:'Jigger'},{id:'boston',n:'Coctelera Boston'},{id:'mezclador',n:'Vaso mezclador'},
 {id:'cuchara',n:'Cuchara bailarina'},{id:'hawthorne',n:'Colador Hawthorne'},{id:'fino',n:'Colador fino'},
 {id:'julep',n:'Colador julep'},{id:'mortero',n:'Mortero / muddler'},{id:'exprimidor',n:'Exprimidor'},
 {id:'pinzas',n:'Pinzas'},{id:'pelador',n:'Pelador'},{id:'rallador',n:'Rallador / zester'},
 {id:'atomizador',n:'Atomizador'},{id:'soplete',n:'Soplete'},
];
const GARN=[
 {id:'cnaranja',n:'Cáscara de naranja',aro:{naranja:2},fam:'cítrico'},
 {id:'climon',n:'Cáscara de limón',aro:{'cítrico':2},fam:'cítrico'},
 {id:'rlimon',n:'Rueda de limón',aro:{'cítrico':.8}},
 {id:'rnaranja',n:'Rodaja de naranja',aro:{naranja:.8}},
 {id:'menta',n:'Ramita de hierbabuena',aro:{mentolado:2}},
 {id:'cereza',n:'Cereza',aro:{}},
 {id:'pina',n:'Trozo de piña',aro:{tropical:.5}},
 {id:'cafe',n:'Granos de café',aro:{'café':1}},
 {id:'escsal',n:'Escarchado de sal',aro:{},sal:1},
 {id:'escazucar',n:'Escarchado de azúcar',aro:{},sug:1},
 {id:'deshidratada',n:'Fruta deshidratada',aro:{}},
 {id:'flor',n:'Flor comestible',aro:{floral:1}},
];

/* ---------------- estado de la creación ---------------- */
let ctx={restaurants:[],socRid:null,saveIdea:null};
let view='pick',rest=null,res=null,showAdd=false,shelfCat='Destilados';
const blank=()=>({id:uid(),name:'',tech:'shake',glass:'coupe',ice:'none',tools:['jigger','boston','hawthorne'],garn:[],items:[]});
let R=blank();

/* ---------------- física del cóctel ---------------- */
function calc(r){
 const ice=ICE.find(x=>x.id===r.ice)||ICE[0],glass=GLASS.find(g=>g.id===r.glass)||GLASS[0];
 let vin=0,alc=0,sug=0,acid=0,bit=0,body=0,carb=0,foam=0,sal=0,op=0,colw=0,col=[0,0,0],local=0;const aro={},aroRaw={};const used=[];
 for(const it of r.items){const i=ingBy(it.id);if(!i)continue;used.push(i);if(i.local)local+=i.local;
  if(i.unit){const p=i.per||{};for(const k in (p.aro||{}))aro[k]=(aro[k]||0)+p.aro[k]*it.ml;bit+=(p.bit||0)*it.ml*10;if(p.sal)sal+=p.sal*it.ml;continue}
  const m=+it.ml||0;vin+=m;alc+=m*i.abv;sug+=m*i.sug;acid+=m*i.acid;bit+=m*i.bit;body+=m*i.body;if(i.carb)carb+=m;if(i.foam)foam+=m;
  for(const k in (i.aro||{}))aroRaw[k]=(aroRaw[k]||0)+m*i.aro[k];
  const w=m*(0.25+(i.op||0));col=col.map((c,k)=>c+i.col[k]*w);colw+=w;op+=m*(i.op||0)}
 let dil=0;
 if(r.tech==='shake')dil=.45;else if(r.tech==='stir')dil=.38;else if(r.tech==='build')dil=ice.dil;
 const carbLost=r.tech==='shake'&&carb>0;
 const vol=vin*(1+dil)||0.0001;
 const abv=alc/vol,sg=sug/vol,ac=acid/vol,bt=bit/vol,bd=body/vol;
 for(const k in aroRaw)aro[k]=(aro[k]||0)+aroRaw[k]/vol*2.2;
 const carbShare=vin?carb/vin:0,carbEff=carbLost?carbShare*.25:carbShare;
 const dairy=r.items.reduce((s,it)=>{const i=ingBy(it.id);return s+(i&&!i.unit&&i.body>=6?+it.ml:0)},0)/(vin||1);
 for(const g of r.garn){const G=GARN.find(x=>x.id===g);if(G)for(const k in G.aro)aro[k]=(aro[k]||0)+G.aro[k]}
 const muddle=r.tools.includes('mortero')||r.tech==='shake';
 if(!muddle&&aro.mentolado)aro.mentolado*=.45;
 const fams=Object.entries(aro).filter(([k,v])=>v>.6).sort((a,b)=>b[1]-a[1]);
 const aroInt=fams.reduce((s,[,v])=>s+v,0);
 const cold=r.tech==='shake'||r.tech==='stir'||r.ice!=='none';
 const iceInGlass=r.ice==='none'?0:ice.frac*glass.cap;
 const fill=(vol+iceInGlass)/glass.cap;
 const opac=op/(vin||1)+(foam?.2:0);
 const C=colw?col.map(c=>Math.round(c/colw)):[240,240,240];
 const egg=foam>0;
 let style;
 if(r.tech==='direct')style='direct';
 else if(dairy>.15)style='cream';
 else if(carbShare>.25&&r.tech!=='shake')style='long';
 else if(r.tech==='stir')style='stir';
 else if(r.tech==='build')style=ac>.25?'long':'rocks';
 else if(ac<.3)style='shakedry';
 else style='sour';
 const sweetP=cl(sg*.75-ac*2.6+.6),acidP=cl(ac*7-sg*.1),bitP=cl(bt*1.35+(abv>28?1:0)),alcP=cl(abv/3.2),
  bodyP=cl(bd*1.1+sg*.14+(egg?2.2:0)-(carbEff>.2?.6:0)),aroP=cl(aroInt*.9),
  freshP=cl((cold?5:1.3)+carbEff*6+((aro['cítrico']||0)+(aro.mentolado||0))*.35-Math.max(0,abv-20)*.18);
 return {vol,vin,abv,sg,ac,bt,bd,dil,carbShare,carbEff,carbLost,egg,dairy,aro,fams,aroInt,cold,fill,glass,ice,opac,col:C,style,local,used,sal,
  p:{Dulzor:sweetP,Acidez:acidP,Amargor:bitP,Alcohol:alcP,Cuerpo:bodyP,Aroma:aroP,Frescura:freshP}};
}

/* rangos ideales por estilo (referencias de coctelería clásica) */
const TARGET={
 sour:{abv:[13,18],sg:[6.5,9.5],ac:[.6,1.0],vol:[110,180],lbl:'sour / shakeado'},
 cream:{abv:[10,16],sg:[7,11],ac:[0,.35],vol:[110,200],lbl:'cremoso'},
 shakedry:{abv:[11,20],sg:[3.5,10],ac:[0,.4],vol:[90,170],lbl:'shakeado sin cítrico'},
 stir:{abv:[20,30],sg:[1.5,6],ac:[0,.2],vol:[80,140],lbl:'refrescado (spirit-forward)'},
 long:{abv:[7,13],sg:[4,9],ac:[.1,.65],vol:[200,380],lbl:'largo con burbuja'},
 rocks:{abv:[14,30],sg:[2,8],ac:[0,.45],vol:[70,160],lbl:'en las rocas'},
 direct:{abv:[12,35],sg:[0,14],ac:[0,1],vol:[30,200],lbl:'directo'},
};
const dev=(x,[a,b])=>x<a?(a-x)/Math.max(b-a,.5):x>b?(x-b)/Math.max(b-a,.5):0;
function balanceOf(c,shift={}){const T=TARGET[c.style];const sg=[T.sg[0]+(shift.sg||0),T.sg[1]+(shift.sg||0)];
 return cl(10-4.2*dev(c.abv,T.abv)-4*dev(c.sg,sg)-3.2*dev(c.ac,T.ac)-(c.style==='sour'&&c.ac>0&&(c.sg/c.ac<6||c.sg/c.ac>14)?1.2:0))}
function idealProfile(style,shift={}){const T=TARGET[style];const mid=a=>(a[0]+a[1])/2;
 const sg=mid(T.sg)+(shift.sg||0),ac=mid(T.ac),abv=mid(T.abv);
 return {Dulzor:cl(sg*.75-ac*2.6+.6),Acidez:cl(ac*7-sg*.1),Amargor:shift.bit??(style==='stir'?3:1.5),Alcohol:cl(abv/3.2),
  Cuerpo:style==='cream'?7:style==='long'?2.5:4.5,Aroma:shift.aro??6,Frescura:style==='stir'||style==='rocks'?5:style==='direct'?3:7,Equilibrio:9}}

/* ---------------- generador pseudoaleatorio estable por receta ---------------- */
function seedOf(r){const s=JSON.stringify([r.items,r.tech,r.glass,r.ice,r.garn,r.tools]);let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}return h>>>0}
function rng(seed){let a=seed;return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
let RND=Math.random;const pick=a=>a[Math.floor(RND()*a.length)];

/* ---------------- descripción sensorial ---------------- */
function colorName([r,g,b],opac){const mx=Math.max(r,g,b),mn=Math.min(r,g,b),l=(mx+mn)/510,s=mx===mn?0:(mx-mn)/(255-Math.abs(mx+mn-255));
 let h=0;if(mx!==mn){if(mx===r)h=((g-b)/(mx-mn)+6)%6;else if(mx===g)h=(b-r)/(mx-mn)+2;else h=(r-g)/(mx-mn)+4;h*=60}
 let n;if(s<.12)n=l>.85?'cristalino':l>.6?'blanco perla':l>.3?'gris':'negro';
 else if(h<15||h>=340)n=l<.35?'rubí profundo':'rojo';else if(h<35)n=l<.35?'caoba':'naranja';else if(h<52)n=l<.4?'ámbar oscuro':'ámbar dorado';
 else if(h<70)n='amarillo';else if(h<160)n=l<.4?'verde botella':'verde claro';else if(h<200)n='turquesa';else if(h<250)n='azul';else if(h<290)n='violeta';else n='rosado';
 if(n==='naranja'&&l>.7)n='durazno';if(n==='rojo'&&l>.72)n='rosado';
 const t=opac>.6?'opaco':opac>.3?'turbio':'brillante';return n+', '+t}
const FAMTXT={'cítrico':'cítrico vivo','naranja':'piel de naranja',tropical:'fruta tropical','frutos rojos':'frutos rojos',enebro:'enebro',herbal:'herbal',
 'anís':'anís','panela':'panela','café':'café tostado',caramelo:'caramelo',madera:'madera',vainilla:'vainilla',ahumado:'ahumado',agave:'agave',
 'caña':'caña de azúcar',crema:'lácteo',cacao:'cacao',coco:'coco',floral:'floral',miel:'miel',mentolado:'hierbabuena',picante:'jengibre picante',verde:'fruta verde',vino:'vino'};
const famList=c=>c.fams.slice(0,3).map(([k])=>FAMTXT[k]||k);
const joinY=a=>a.length<2?(a[0]||''):a.slice(0,-1).join(', ')+' y '+a[a.length-1];

/* ---------------- reglas de presentación ---------------- */
function glassFit(r,c){const g=r.glass,t=r.tech,ice=r.ice;
 const up=['coupe','martini','nick','margarita'],rocks=['rocks','drocks'],tall=['highball','collins','balon','cobre','tiki'];
 if(t==='direct')return g==='shot'||g==='vino'||g==='flauta'||rocks.includes(g)?1:.4;
 if(c.style==='long')return tall.includes(g)?1:rocks.includes(g)?.5:.15;
 if(ice==='none')return up.includes(g)?1:g==='flauta'?.6:.3;
 if(t==='stir')return rocks.includes(g)&&(ice==='bloque'||ice==='esfera')?1:rocks.includes(g)?.7:.35;
 if(rocks.includes(g)||tall.includes(g))return c.vol>220&&rocks.includes(g)?.5:.9;
 return up.includes(g)?.3:.6}
function iceFit(r,c){const t=r.tech,ice=r.ice;
 if(t==='direct')return ice==='none'?1:.7;
 if(['coupe','martini','nick','flauta','margarita'].includes(r.glass))return ice==='none'?1:.2;
 if(t==='stir')return ice==='bloque'||ice==='esfera'?1:ice==='none'?.8:ice==='picado'?.2:.6;
 if(c.style==='long')return ice==='cubos'?1:ice==='picado'?.75:.6;
 if(r.glass==='tiki')return ice==='picado'?1:.7;
 return ice==='none'?.5:.85}

/* ---------------- revisión técnica (usada por los profesionales) ---------------- */
function techIssues(r,c){const T=new Set(r.tools),out=[];const has=id=>r.items.some(i=>i.id===id);
 const herbs=has('hierbabuena')||has('jengibre'),pulp=r.items.some(i=>['maracuya','mango','fresa'].includes(i.id));
 const juices=r.items.some(i=>{const g=ingBy(i.id);return g&&!g.unit&&(g.cat==='Frutas y jugos'||g.body>=6||g.foam||(g.op||0)>=.5)});
 if(!T.has('jigger'))out.push({p:1.5,t:'Sin jigger todo es a ojo: así no se puede repetir la receta igual dos veces.'});
 if(r.tech==='shake'){if(!T.has('boston'))out.push({p:2.5,t:'Dice shakeado pero no veo coctelera. ¿Con qué lo batiste?'});
  if(!T.has('hawthorne')&&!T.has('julep'))out.push({p:1.2,t:'Falta el colador: el hielo de la coctelera termina en la copa.'});
  if((c.egg||herbs||pulp)&&r.ice==='none'&&!T.has('fino'))out.push({p:1,t:'Con '+(c.egg?'clara':herbs?'hierbas':'pulpa')+' y servido sin hielo, pide doble colado con colador fino.'});
  if(c.carbLost)out.push({p:3,t:'Metiste la gaseosa a la coctelera: la burbuja se murió. El gas va al final, sobre el vaso.'});
  if(!juices&&!c.egg)out.push({p:1.5,t:'Solo destilados y licores se refrescan, no se shakean: lo nublaste y lo aguaste de más.'});
  if(c.egg)out.push({p:-.5,t:'Bien la clara: un dry shake primero y luego con hielo le da la espuma.'})}
 if(r.tech==='stir'){if(!T.has('mezclador'))out.push({p:1.5,t:'Refrescado sin vaso mezclador: lo ideal es mezclarlo aparte y colarlo.'});
  if(!T.has('cuchara'))out.push({p:2,t:'Sin cuchara bailarina no hay refrescado de verdad.'});
  if(juices||c.egg)out.push({p:2.5,t:'Jugos, pulpas, cremas o clara no se refrescan: eso pide coctelera para integrarse.'})}
 if(r.tech==='build'){if(c.egg)out.push({p:3,t:'Clara de huevo construida en el vaso no emulsiona: queda flotando.'});
  if(c.carbShare>0&&!T.has('cuchara'))out.push({p:.6,t:'Una vuelta de cuchara bailarina después del gas ayuda a integrar sin matar la burbuja.'});
  if(pulp||r.items.some(i=>(ingBy(i.id)?.body||0)>=6))out.push({p:1.2,t:'Con pulpa o crema construido directo se separa en capas. Shakéalo antes.'})}
 if(r.tech==='direct'&&r.items.length>2)out.push({p:1.5,t:'Tantos ingredientes servidos directo, sin enfriar ni diluir, no se integran.'});
 if(herbs&&r.tech!=='shake'&&!T.has('mortero'))out.push({p:1.2,t:'La hierbabuena o el jengibre sin macerar casi no sueltan aroma.'});
 if(r.garn.some(g=>g==='cnaranja'||g==='climon')&&!T.has('pelador'))out.push({p:.5,t:'Para una buena cáscara usa pelador y expresa los aceites sobre el trago.'});
 if(r.garn.length&&T.has('pinzas'))out.push({p:-.3,t:'Decoración puesta con pinzas: así se trabaja en barra.'});
 return out}

/* ---------------- jueces ---------------- */
const PROS=[
 {id:'vale',n:'Valentina Ríos',role:'Head bartender · jurado de competencias',av:'VR',bg:'#173C32',w:{eq:40,tec:25,sab:20,pre:10,ori:5},shift:{},
  voice:['técnica','equilibrio']},
 {id:'tomas',n:'Tomás Herrera',role:'Catador y sommelier',av:'TH',bg:'#5B2A3C',w:{eq:30,tec:10,sab:40,pre:10,ori:10},shift:{sg:-1.2,bit:3,aro:7},
  voice:['aroma','complejidad']},
 {id:'cami',n:'Camila Duarte',role:'Mixóloga de autor',av:'CD',bg:'#2F4F8F',w:{eq:25,tec:10,sab:20,pre:25,ori:20},shift:{},
  voice:['concepto','presentación']},
];
const POPS=[
 {id:'chucho',n:'Jhon Fredy',role:'38 años, mototaxista, fiel al aguardiente',av:'🧢',bg:'#8A5A2B'},
 {id:'marleny',n:'Daniela',role:'26 años, le gusta lo dulcecito',av:'💅',bg:'#B0477A'},
 {id:'yeison',n:'Yeison',role:'19 años, rumbero, todo pa\' la foto',av:'😎',bg:'#2E7FD6'},
];

function judgePro(J,r,c,issues){
 const sh=J.shift,T=TARGET[c.style];
 const eq=balanceOf(c,sh);
 const tec=cl(10-issues.reduce((s,i)=>s+i.p,0));
 const nf=c.fams.length;
 let sab=cl(4+Math.min(c.aroInt,9)*.5+(nf>=2&&nf<=4?1.5:nf>5?-1.5:0)+(J.id==='tomas'?Math.min(c.bt,3)*.5-Math.max(0,c.sg-(T.sg[1]+(sh.sg||0)))*.8:0)-(c.sg>T.sg[1]+2?1:0));
 if(c.vin<20)sab=1;
 const gf=glassFit(r,c),ifit=iceFit(r,c);
 const garnAro=r.garn.some(id=>{const G=GARN.find(x=>x.id===id);return G&&Object.keys(G.aro).some(k=>c.aro[k]>1)});
 let pre=cl(2+gf*3+ifit*1.5+(r.garn.length?(garnAro?1.8:.6):-1)+(c.fill>=.62&&c.fill<=.92?1:c.fill<.55?-1.5:c.fill>1.02?-2.5:0)+(J.id==='cami'&&r.garn.includes('cereza')?-1:0)+(J.id==='cami'&&(r.garn.includes('flor')||r.garn.includes('deshidratada'))?.8:0));
 const n=r.items.length;
 let ori=cl(4.5+Math.min(c.local,3)*1+(n>=3&&n<=6?1:n>7?-1:0)+(new Set(c.fams.map(f=>f[0])).size>=3?1:0)+(c.aro['anís']&&(c.aro['café']||c.aro.tropical)?1.5:0)+(r.name.trim().length>2?.5:0));
 const sc={eq,tec,sab,pre,ori};
 const raw=Object.entries(J.w).reduce((s,[k,w])=>s+sc[k]*w/10,0)-(r.items.length<=2&&!c.local?6:0);
 const total=Math.min(97,Math.round(100*Math.pow(Math.max(0,raw)/100,1.8)));
 /* ficha de cata */
 const vista=colorName(c.col,c.opac)+(c.egg&&r.tech==='shake'?', con espuma blanca firme':'')+(c.carbEff>.15?', burbuja fina':'')+(c.carbLost?', sin burbuja':'');
 const nariz=c.fams.length?'Domina '+joinY(famList(c))+(c.aroInt<2.5?', pero se siente tímido':c.aroInt>9?', muy intenso':''):'Casi neutro, poca nariz';
 const entrada=c.p.Dulzor>c.p.Acidez+1.5?'entra dulce':c.p.Acidez>c.p.Dulzor+1.5?'entra ácido':'entrada equilibrada';
 const medio=c.p.Cuerpo>6.5?'cuerpo denso y sedoso':c.p.Cuerpo>3.5?'cuerpo medio':'cuerpo ligero';
 const alcoh=c.abv>25?'el alcohol calienta bastante':c.abv>16?'alcohol presente':c.abv>8?'alcohol amable':'casi no se siente el alcohol';
 const boca=`${entrada}, ${medio}; ${alcoh}`;
 const fin=(c.p.Amargor>3.5||c.abv>22)&&c.aroInt>3?'Largo, con '+(c.p.Amargor>3.5?'amargor que se queda':'calor del destilado'):c.aroInt>3?'Medio, limpio':'Corto, se va rápido';
 const temp=c.cold?(c.dil>.2?'Bien frío y bien diluido ('+Math.round(c.dil*100)+'% de agua del hielo)':'Frío, poca dilución'):'Servido a temperatura ambiente';
 /* comentarios */
 const C=[];const say=(p,t)=>C.push({p,t});
 if(c.vin<20)say(10,'No hay suficiente líquido para evaluar: arma la receta completa.');
 const sgHi=T.sg[1]+(sh.sg||0),sgLo=T.sg[0]+(sh.sg||0);
 if(c.sg>sgHi+1.5)say(8,pick(['Está muy dulce, empalaga en el segundo sorbo.','Le sobra azúcar: tapa todo lo demás.','Demasiado dulce para un '+T.lbl+'.']));
 else if(c.sg>sgHi)say(5,pick(['Un punto dulce de más.','Ligeramente dulce, le quitaría un poco de sirope.']));
 if(c.sg<sgLo-1&&c.style!=='stir'&&c.style!=='direct')say(6,pick(['Le falta dulzor: queda seco y agresivo.','Muy seco, el ácido no tiene con qué equilibrarse.']));
 if(c.ac>T.ac[1]+.25)say(7,pick(['La acidez está muy alta, raspa la garganta.','Demasiado ácido: el limón se come el cóctel.']));
 else if(c.ac<T.ac[0]-.15&&T.ac[0]>.3)say(5,pick(['Le falta acidez, queda plano y pesado.','Sin acidez se siente aguado de sabor.']));
 if(c.abv>T.abv[1]+3)say(7,pick(['El alcohol está muy fuerte para este estilo.','Pega demasiado: el destilado no deja ver nada más.']));
 else if(c.abv<T.abv[0]-3)say(6,pick(['Muy suave de alcohol, se pierde el destilado.','Se siente más jugo que cóctel.']));
 if(eq>=8.5&&c.vin>=20)say(6,pick(['Muy bien equilibrado: dulce, ácido y alcohol en su sitio.','El balance está logrado, se toma solo.','Equilibrio de barra profesional.']));
 if(J.id==='tomas'){if(c.fams.length>5)say(6,'Demasiadas cosas a la vez: los aromas se pelean.');else if(c.fams.length>=2&&c.aroInt>3)say(5,'La nariz tiene capas: '+joinY(famList(c))+'.');if(c.aroInt<2)say(6,'Le falta nariz. Una cáscara expresada o un toque aromático lo levantaría.');if(c.bt>2&&c.bt<6)say(4,'Ese amargor le da carácter.')}
 if(J.id==='cami'){if(c.local)say(6,pick(['Me gusta que use ingredientes de la región: eso es identidad.','Lo local es lo que lo hace de autor.']));if(!r.name.trim())say(4,'Le falta un nombre: un cóctel de autor necesita historia.');if(gf<.5)say(6,'El vaso no acompaña el estilo del trago.');if(!r.garn.length)say(5,'Sin decoración se ve plano en la foto.');if(c.aro['anís']&&c.aro['café'])say(6,'Anís con café es una combinación con mucha personalidad.')}
 if(J.id==='vale'){issues.filter(i=>i.p>0).sort((a,b)=>b.p-a.p).slice(0,2).forEach(i=>say(7+i.p/2,i.t));issues.filter(i=>i.p<0).slice(0,1).forEach(i=>say(4,i.t))}
 if(c.fill<.55)say(4,'El vaso se ve medio vacío: o cambia de vaso o ajusta la medida.');
 if(c.fill>1.02)say(6,'No cabe: se rebosa del vaso.');
 if(ifit<.4)say(4,'El hielo no es el indicado para este servicio.');
 C.sort((a,b)=>b.p-a.p);
 const top=C.slice(0,4).map(x=>x.t);
 const verdict=total>=85?'Listo para carta. Lo pondría en competencia.':total>=72?'Muy buen trago, con un ajuste queda redondo.':total>=58?'Va por buen camino, pero todavía no está.':'Hay que volver a la barra.';
 return {J,total,sc,ficha:{vista,nariz,boca,fin,temp},comments:top,verdict,prof:{...c.p,Equilibrio:eq},ideal:idealProfile(c.style,sh)}}

function judgePop(J,r,c){
 const P=c.p;const C=[];const say=(p,t)=>C.push({p,t});let s=7;
 const small=['coupe','martini','nick','shot','flauta'].includes(r.glass),big=['collins','highball','balon','tiki','cobre','drocks'].includes(r.glass);
 const fruity=(c.aro.tropical||0)+(c.aro['frutos rojos']||0)+(c.aro.naranja||0);
 if(c.vin<20){return {J,score:1,comments:['¿Y el trago dónde está, mijo?'],again:false,ideal:{}}}
 if(J.id==='chucho'){
  const ideal={Dulzor:3.5,Acidez:3,Amargor:2.5,Alcohol:6,Cuerpo:4,Aroma:4,Frescura:5,Equilibrio:7};
  if(c.abv<8){s-=2.5;say(8,pick(['Esto es un juguito, mijo. ¿Dónde está el trago?','Muy pasito, no se siente nada de licor.']))}
  else if(c.abv>=13&&c.abv<=24){s+=1;say(5,pick(['Ahí sí se siente el trago, así me gusta.','Tiene su fuercita, bueno.']))}
  else if(c.abv>28){s-=.5;say(5,'Fuertecito, pero uno aguanta.')}
  if(P.Dulzor>6.5){s-=2;say(7,pick(['Muy dulce, eso es pa\' las muchachas.','Empalagoso, parece almíbar.']))}
  if(c.aro['anís']){s+=1.5;say(6,pick(['Eso sabe a guaro del bueno, ¡sabroso!','Ese anisado me recuerda las fiestas del pueblo.']))}
  if(P.Cuerpo>6.5){s-=1;say(5,'Muy espeso, parece una colada.')}
  if(c.aro['café']&&!c.aro['anís'])say(3,'Sabe a tinto con trago, no está mal.');
  if(small){s-=1;say(6,pick(['¿Esa copita de juguete? Muy poquito pa\' lo que cobran.','Sírvalo en vaso, que en esa copa se me riega.']))}
  if(r.items.length>5){s-=.8;say(4,'Mucha vuelta pa\' un trago. Eso con dos cositas basta.')}
  if(P.Acidez>6.5){s-=1;say(5,'Muy agrio, eso me cae mal al estómago.')}
  if(c.fill<.55)say(3,'Y medio vaso nada más...');
  return fin(J,s,C,ideal)}
 if(J.id==='marleny'){
  const ideal={Dulzor:7,Acidez:3,Amargor:.5,Alcohol:3,Cuerpo:6,Aroma:5,Frescura:6,Equilibrio:7};
  if(P.Dulzor>=5.5&&P.Dulzor<=8.5){s+=1.5;say(6,pick(['Ay, qué rico, dulcecito como me gusta.','Sabroso, suavecito y dulce.']))}
  else if(P.Dulzor<4){s-=2;say(7,pick(['Le falta dulce, mijo, está muy amargo.','Uy, eso está muy simple, échele azuquita.']))}
  else if(P.Dulzor>9){s-=.5;say(4,'Bien dulce, pero rico.')}
  if(c.abv>15){s-=2;say(8,pick(['Ay no, esto me quema la garganta.','Muy fuerte, con esto quedo mareada al toque.']))}
  if(P.Amargor>3){s-=1.5;say(6,pick(['Tiene un amargo feo, como a remedio.','Me sabe amarguito, no me gusta.']))}
  if(c.dairy>.15){s+=1;say(5,'Cremosito, parece un postre. ¡Me encanta!')}
  if(fruity>3){s+=.8;say(4,'Se siente la fruta, eso me gusta.')}
  if(c.aro['anís']&&c.abv>12)say(4,'Huele a aguardiente... eso no es lo mío.');
  if(P.Acidez>6){s-=1.2;say(6,'Muy ácido, me da agriera.')}
  const nm=colorName(c.col,c.opac);if(/rosado|rojo|azul|violeta|turquesa|durazno|amarillo/.test(nm)){s+=.6;say(3,'Y qué color tan bonito.')}
  return fin(J,s,C,ideal)}
 /* yeison */
 const ideal={Dulzor:6,Acidez:4,Amargor:1,Alcohol:5,Cuerpo:3.5,Aroma:6,Frescura:8,Equilibrio:7};
 if(c.carbEff>.15){s+=1;say(5,pick(['Bien refrescante, con burbujita, de una.','Eso con gas está bacano pa\' la rumba.']))}
 if(fruity>3||c.aro.tropical){s+=1;say(5,pick(['Sabe tropical, parce, eso está brutal.','Ese sabor a fruta está una chimba.']))}
 const nm=colorName(c.col,c.opac);if(/azul|rosado|rojo|violeta|turquesa|verde claro|amarillo/.test(nm)){s+=1;say(5,'Ese color pa\' la historia de Instagram está durísimo.')}
 if(P.Dulzor<3.5){s-=1.5;say(6,'Muy seco, parce, le falta dulcecito.')}
 if(P.Dulzor>8.5){s-=.8;say(4,'Muy dulce, eso empalaga rápido.')}
 if(c.abv<7){s-=1;say(5,'Muy light, eso no prende la noche.')}
 if(c.abv>22){s-=1.2;say(6,'Uff, muy fuerte, eso tumba de una.')}
 if(c.aro['café']&&P.Amargor>3){s-=1;say(5,'El café amargo no me cuadra pa\' rumbear.')}
 if(c.egg&&!big){s+=.5;say(4,'Esa espumita se ve elegante, pa\' la foto.')}
 if(big){s+=.5;say(3,'Buen tamaño, rinde.')}
 if(small&&!c.egg){s-=.6;say(4,'Muy chiquito ese vaso, se acaba en dos sorbos.')}
 if(r.garn.length){s+=.5;say(3,'Con la decoración se ve más pro.')}else{s-=.5;say(4,'Le falta algo encima, se ve simple.')}
 return fin(J,s,C,ideal);
 function fin(J,s,C,ideal){C.sort((a,b)=>b.p-a.p);const score=Math.round(cl(s,1,10)*10)/10;
  if(!C.length)C.push({p:1,t:pick(['Normal, se deja tomar.','Ni fu ni fa, está bien.'])});
  return {J,score,comments:C.slice(0,3).map(x=>x.t),again:score>=7,ideal}}
}

function suggestions(r,c){const T=TARGET[c.style],out=[];const has=id=>r.items.some(i=>i.id===id);
 const sweetener=r.items.find(i=>['Dulces'].includes(ingBy(i.id)?.cat));const sour=r.items.find(i=>i.id==='limon');
 if(c.sg>T.sg[1])out.push(sweetener?`Baja ${fmtMl(Math.min(sweetener.ml,7.5))} ml de ${ingBy(sweetener.id).n.toLowerCase()} para quitar dulzor.`:'Súbele 7,5 ml de limón para cortar el dulce.');
 if(c.sg<T.sg[0]&&c.style!=='stir')out.push(sweetener?`Súbele 7,5 ml a ${ingBy(sweetener.id).n.toLowerCase()}.`:'Agrega 15 ml de sirope simple (o un licor dulce) para equilibrar.');
 if(c.ac>T.ac[1])out.push(sour?'Baja el limón 7,5 ml o compensa con 7,5 ml de sirope.':'Baja el ingrediente ácido o compensa con un poco de dulce.');
 if(c.ac<T.ac[0]&&T.ac[0]>.3)out.push(sour?'Súbele 7,5 ml de limón.':'Agrega 15–22,5 ml de zumo de limón para darle vida.');
 if(c.abv>T.abv[1])out.push(c.style==='long'?'Alárgalo con 30 ml más de soda o baja el destilado.':'Baja el destilado a 45 ml o diluye más.');
 if(c.abv<T.abv[0])out.push('Súbele 15 ml al destilado base.');
 if(c.aroInt<2.5)out.push('Termina con una cáscara de naranja o limón expresada para darle nariz.');
 if(c.fill<.55)out.push('Usa un vaso más pequeño o sube la medida.');
 if(c.fill>1.02)out.push('No cabe: cambia a un vaso más grande o baja la medida.');
 if(c.carbLost)out.push('Saca la gaseosa de la coctelera: shakea lo demás y termina con el gas en el vaso.');
 if(!r.garn.length)out.push('Ponle una decoración que aporte aroma, no solo color.');
 return out.slice(0,5)}

function evaluate(r){RND=rng(seedOf(r));const c=calc(r);const issues=techIssues(r,c);
 const pros=PROS.map(J=>judgePro(J,r,c,issues)),pops=POPS.map(J=>judgePop(J,r,c));
 const proAvg=pros.reduce((s,x)=>s+x.total,0)/3,popAvg=pops.reduce((s,x)=>s+x.score,0)/3*10;
 return {c,pros,pops,proAvg,popAvg,sug:suggestions(r,c),date:new Date().toISOString()}}

/* ---------------- gráfico araña ---------------- */
const AXES=['Dulzor','Acidez','Amargor','Alcohol','Cuerpo','Aroma','Frescura','Equilibrio'];
function spider(val,ideal,color){const W=260,cx=130,cy=125,R=88,N=AXES.length;const pt=(i,v)=>{const a=-Math.PI/2+i*2*Math.PI/N;return [cx+Math.cos(a)*R*v/10,cy+Math.sin(a)*R*v/10]};
 let g='';for(const lv of [2,4,6,8,10])g+=`<polygon points="${AXES.map((_,i)=>pt(i,lv).join(',')).join(' ')}" fill="none" stroke="currentColor" stroke-opacity=".12"/>`;
 AXES.forEach((a,i)=>{const [x,y]=pt(i,10);g+=`<line x1="${cx}" y1="${cy}" x2="${x}" y2="${y}" stroke="currentColor" stroke-opacity=".12"/>`;const [lx,ly]=pt(i,12.6);g+=`<text x="${lx}" y="${ly}" font-size="10" font-weight="700" text-anchor="middle" dominant-baseline="middle" fill="currentColor" fill-opacity=".7">${a}</text>`});
 if(ideal&&Object.keys(ideal).length)g+=`<polygon points="${AXES.map((a,i)=>pt(i,ideal[a]??5).join(',')).join(' ')}" fill="none" stroke="currentColor" stroke-opacity=".55" stroke-dasharray="4 4" stroke-width="1.5"/>`;
 g+=`<polygon points="${AXES.map((a,i)=>pt(i,val[a]??0).join(',')).join(' ')}" fill="${color}" fill-opacity=".28" stroke="${color}" stroke-width="2.2" stroke-linejoin="round"/>`;
 AXES.forEach((a,i)=>{const [x,y]=pt(i,val[a]??0);g+=`<circle cx="${x}" cy="${y}" r="3" fill="${color}"/>`});
 return `<svg viewBox="-34 -4 ${W+68} 258" class="lb-spider" role="img" aria-label="Araña de sabores">${g}</svg>`}

function glassSvg(g,sel){return `<svg viewBox="0 0 64 64" width="38" height="38" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="${g.svg}"/></svg>`}

/* ---------------- estilos ---------------- */
const CSS=`
#jbLab{position:fixed;inset:0;z-index:9000;background:var(--bg,#F4EFE6);color:var(--fg,#1E1E1E);overflow:auto;-webkit-overflow-scrolling:touch;font-family:var(--font,system-ui,-apple-system,Segoe UI,Roboto,sans-serif)}
#jbLab *{box-sizing:border-box}
#jbLab .lb-hd{position:sticky;top:0;z-index:3;display:flex;align-items:center;gap:10px;padding:calc(env(safe-area-inset-top,0px) + 12px) 16px 12px;background:var(--bg,#F4EFE6)}
#jbLab .lb-hd h1{margin:0;font-size:22px;font-weight:800;letter-spacing:-.02em;flex:1;min-width:0}
#jbLab .lb-hd small{display:block;font-size:12px;font-weight:700;color:var(--muted,#7a7a7a)}
#jbLab .lb-x{width:42px;height:42px;border-radius:12px;border:0;background:var(--panel,#fff);box-shadow:var(--shadow,0 2px 10px rgba(0,0,0,.08));font-size:18px;font-weight:800;color:inherit;cursor:pointer;flex:none}
#jbLab .lb-wrap{max-width:980px;margin:0 auto;padding:4px 16px 140px;display:flex;flex-direction:column;gap:14px}
#jbLab .lb-card{background:var(--panel,#fff);border-radius:16px;box-shadow:var(--shadow,0 2px 10px rgba(0,0,0,.08));padding:14px}
#jbLab .lb-h{margin:0 0 10px;font-size:13px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;color:var(--muted,#7a7a7a)}
#jbLab .lb-row{display:flex;flex-wrap:wrap;gap:8px}
#jbLab .lb-chip{border:2px solid var(--line,#e3ddd2);background:transparent;color:inherit;border-radius:999px;padding:8px 13px;font:inherit;font-size:14px;font-weight:700;cursor:pointer;line-height:1.1}
#jbLab .lb-chip[aria-pressed="true"]{background:#173C32;border-color:#173C32;color:#F3EBDD}
#jbLab .lb-chip.sm{padding:5px 9px;font-size:12px}
#jbLab .lb-seg{display:grid;grid-template-columns:repeat(4,1fr);gap:8px}
#jbLab .lb-seg button{border:2px solid var(--line,#e3ddd2);background:transparent;color:inherit;border-radius:14px;padding:10px 8px;font:inherit;cursor:pointer;text-align:left}
#jbLab .lb-seg b{display:block;font-size:15px}#jbLab .lb-seg span{display:block;font-size:11px;color:var(--muted,#7a7a7a);margin-top:2px}
#jbLab .lb-seg button[aria-pressed="true"]{background:#173C32;border-color:#173C32;color:#F3EBDD}#jbLab .lb-seg button[aria-pressed="true"] span{color:#cfe3d9}
#jbLab .lb-glasses{display:grid;grid-template-columns:repeat(auto-fill,minmax(92px,1fr));gap:8px}
#jbLab .lb-glasses button{border:2px solid var(--line,#e3ddd2);background:transparent;color:inherit;border-radius:14px;padding:8px 4px;font:inherit;font-size:12px;font-weight:700;cursor:pointer;display:flex;flex-direction:column;align-items:center;gap:4px}
#jbLab .lb-glasses button[aria-pressed="true"]{border-color:#173C32;background:#173C32;color:#F3EBDD}
#jbLab .lb-in{width:100%;border:2px solid var(--line,#e3ddd2);background:var(--panel-2,#faf7f2);color:inherit;border-radius:12px;padding:11px 12px;font:inherit;font-size:16px;font-weight:700}
#jbLab .lb-shelf{display:flex;gap:6px;overflow-x:auto;padding-bottom:6px;margin-bottom:8px}
#jbLab .lb-shelf button{flex:none}
#jbLab .lb-bottles{display:grid;grid-template-columns:repeat(auto-fill,minmax(130px,1fr));gap:8px}
#jbLab .lb-bottle{border:0;border-radius:12px;padding:10px;text-align:left;font:inherit;font-size:13px;font-weight:800;cursor:pointer;color:inherit;display:flex;gap:8px;align-items:center;min-height:48px}
#jbLab .lb-bottle i{width:12px;height:26px;border-radius:4px 4px 3px 3px;flex:none;box-shadow:inset 0 0 0 1.5px rgba(0,0,0,.18)}
#jbLab .lb-mix{display:flex;flex-direction:column;gap:8px}
#jbLab .lb-li{display:flex;align-items:center;gap:8px;flex-wrap:wrap;padding:8px 10px;border-radius:12px;background:var(--panel-2,#faf7f2)}
#jbLab .lb-li .nm{flex:1;min-width:120px;font-weight:800}
#jbLab .lb-step{display:flex;align-items:center;gap:4px}
#jbLab .lb-step button{width:34px;height:34px;border-radius:10px;border:0;background:var(--panel,#fff);box-shadow:var(--shadow,0 1px 4px rgba(0,0,0,.1));font-size:18px;font-weight:800;color:inherit;cursor:pointer}
#jbLab .lb-step output{min-width:76px;text-align:center;font-weight:800;font-variant-numeric:tabular-nums}
#jbLab .lb-jig{display:flex;gap:4px;flex-wrap:wrap}
#jbLab .lb-bar{position:fixed;left:0;right:0;bottom:0;z-index:4;background:var(--panel,#fff);box-shadow:0 -6px 24px rgba(0,0,0,.12);padding:10px 14px calc(env(safe-area-inset-bottom,0px) + 10px)}
#jbLab .lb-bar .in{max-width:980px;margin:0 auto;display:flex;gap:10px;align-items:center;flex-wrap:wrap}
#jbLab .lb-stats{display:grid;grid-template-columns:repeat(6,auto);gap:4px 14px;flex:1;min-width:240px;font-size:11px;font-weight:700;color:var(--muted,#7a7a7a)}
#jbLab .lb-stats b{display:block;font-size:16px;color:var(--fg,#1E1E1E);font-variant-numeric:tabular-nums}
#jbLab .lb-go{border:0;border-radius:14px;background:#173C32;color:#F3EBDD;font:inherit;font-weight:800;font-size:16px;padding:14px 18px;cursor:pointer}
#jbLab .lb-go.alt{background:var(--panel-2,#eee);color:inherit}
#jbLab .lb-go:disabled{opacity:.45;cursor:not-allowed}
#jbLab .lb-score{display:grid;grid-template-columns:1fr 1fr;gap:12px}
#jbLab .lb-big{font-size:44px;font-weight:900;letter-spacing:-.03em;line-height:1}
#jbLab .lb-meter{height:12px;border-radius:999px;background:linear-gradient(90deg,#2E7FD6,#E0A800 50%,#173C32);position:relative;margin:14px 0 6px}
#jbLab .lb-meter i{position:absolute;top:-5px;width:22px;height:22px;border-radius:50%;background:#fff;border:4px solid #1E1E1E;transform:translateX(-50%)}
#jbLab .lb-judges{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,300px),1fr));gap:12px}
#jbLab .lb-j{display:flex;gap:10px;align-items:center;margin-bottom:8px}
#jbLab .lb-av{width:46px;height:46px;border-radius:50%;display:grid;place-items:center;color:#fff;font-weight:900;font-size:16px;flex:none}
#jbLab .lb-av.emo{font-size:24px}
#jbLab .lb-j b{display:block;font-size:16px}#jbLab .lb-j small{color:var(--muted,#7a7a7a);font-weight:700;font-size:12px}
#jbLab .lb-pts{margin-left:auto;font-size:26px;font-weight:900;font-variant-numeric:tabular-nums}
#jbLab .lb-pts small{font-size:12px}
#jbLab .lb-spider{width:100%;max-width:300px;display:block;margin:0 auto}
#jbLab .lb-ficha{display:grid;grid-template-columns:auto 1fr;gap:4px 10px;font-size:13px;margin:8px 0}
#jbLab .lb-ficha dt{font-weight:800;color:var(--muted,#7a7a7a)}#jbLab .lb-ficha dd{margin:0;font-weight:600}
#jbLab .lb-bars{display:grid;grid-template-columns:auto 1fr auto;gap:4px 8px;align-items:center;font-size:12px;font-weight:700;margin:8px 0}
#jbLab .lb-bars span.b{height:8px;border-radius:4px;background:var(--line,#e3ddd2);overflow:hidden}#jbLab .lb-bars span.b i{display:block;height:100%;border-radius:4px}
#jbLab .lb-q{margin:6px 0 0;padding:0;list-style:none;display:flex;flex-direction:column;gap:6px}
#jbLab .lb-q li{background:var(--panel-2,#faf7f2);border-radius:12px;padding:8px 10px;font-weight:600;font-size:14px}
#jbLab .lb-verd{font-weight:800;margin-top:8px}
#jbLab .lb-rest{display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:12px}
#jbLab .lb-rest button{border:0;border-radius:18px;padding:22px 16px;text-align:left;font:inherit;cursor:pointer;color:#fff;min-height:120px;display:flex;flex-direction:column;justify-content:flex-end}
#jbLab .lb-rest button b{font-size:22px}#jbLab .lb-rest button span{font-size:13px;font-weight:700;opacity:.85}
#jbLab .lb-rest button:disabled{filter:grayscale(1);opacity:.45;cursor:not-allowed}
#jbLab .lb-legend{display:flex;gap:12px;justify-content:center;font-size:11px;font-weight:700;color:var(--muted,#7a7a7a)}
#jbLab .lb-muted{color:var(--muted,#7a7a7a);font-size:13px;font-weight:600}
#jbLab .lb-grid2{display:grid;grid-template-columns:1fr 1fr;gap:8px}
#jbLab .lb-del{border:0;background:transparent;color:var(--muted,#7a7a7a);font-size:16px;font-weight:800;cursor:pointer;padding:4px 6px}
#jbLab .lb-preview{display:flex;gap:14px;align-items:center}
#jbLab .lb-drink{width:70px;height:90px;flex:none}
@media (max-width:560px){#jbLab .lb-stats{grid-template-columns:repeat(3,auto)}#jbLab .lb-go[data-judge]{width:100%}#jbLab .lb-seg{grid-template-columns:1fr 1fr}#jbLab .lb-score{grid-template-columns:1fr}}
`;

/* ---------------- render ---------------- */
let root;
function mount(){if(root)return;const s=document.createElement('style');s.textContent=CSS;document.head.appendChild(s);root=document.createElement('div');root.id='jbLab';root.setAttribute('role','dialog');root.setAttribute('aria-label','Laboratorio');document.body.appendChild(root)}
function close(){if(root){root.remove();root=null}document.documentElement.style.overflow=''}
function head(title,sub,backTo){return `<div class="lb-hd"><button class="lb-x" data-back="${backTo||''}" aria-label="${backTo?'Volver':'Cerrar'}">${backTo?'←':'✕'}</button><h1>${esc(title)}<small>${esc(sub||'')}</small></h1>${view==='bar'?'<button class="lb-x" data-mine aria-label="Mis creaciones" title="Mis creaciones">📒</button>':''}</div>`}

function render(){if(!root)return;const y=root.scrollTop;
 root.innerHTML=ozText(view==='pick'?pickView():view==='bar'?barView():view==='res'?resView():mineView());
 bind();if(view==='bar')root.scrollTop=y;}

function pickView(){const RS=(ctx.restaurants||[]).slice().sort((a,b)=>(b.id===ctx.socRid)-(a.id===ctx.socRid));const cols=['#173C32','#5B2A3C','#2F4F8F','#8A5A2B','#7A4BC2','#B8860B'];
 return head('Laboratorio','Elige el restaurante')+`<div class="lb-wrap"><p class="lb-muted" style="margin:0">Arma cócteles con lo que hay en la barra del restaurante y pruébalos con 3 jueces profesionales y 3 de gusto de pueblo.</p>
 <div class="lb-rest">${RS.map((r,i)=>{const on=r.id===ctx.socRid;return `<button data-rest="${esc(r.id)}" ${on?'':'disabled'} style="background:${r.color||cols[i%cols.length]}"><span>${on?'Barra lista':'Próximamente'}</span><b>${esc(r.name)}</b></button>`}).join('')||'<div class="lb-card">No hay restaurantes creados.</div>'}</div></div>`}

function barView(){const c=calc(R);const T=TARGET[c.style];
 const cats=CATS.map(k=>`<button class="lb-chip sm" data-cat="${k}" aria-pressed="${shelfCat===k}">${k}</button>`).join('')+`<button class="lb-chip sm" data-cat="+" aria-pressed="${shelfCat==='+'}">＋ Mi barra</button>`;
 const bottles=shelfCat==='+'?addView():allIng().filter(i=>i.cat===shelfCat).map(i=>{const [r,g,b]=i.col||[200,200,200];const inMix=R.items.some(x=>x.id===i.id);return `<button class="lb-bottle" data-add="${i.id}" style="background:rgba(${r},${g},${b},.26);${inMix?'outline:3px solid #173C32':''}"><i style="background:rgb(${r},${g},${b})"></i>${esc(i.n)}${i.local?' <span title="De la región">📍</span>':''}</button>`}).join('');
 const mix=R.items.length?R.items.map((it,k)=>{const i=ingBy(it.id);if(!i)return '';const u=i.unit?UNITS_TXT[i.unit]:'ml';
  return `<div class="lb-li"><span class="nm">${esc(i.n)}</span><div class="lb-step"><button data-dec="${k}" aria-label="Menos">−</button><output>${fmtMl(it.ml)} ${u}</output><button data-inc="${k}" aria-label="Más">＋</button></div>${i.unit?'':`<div class="lb-jig">${[7.5,15,22.5,30,45,60].map(v=>`<button class="lb-chip sm" data-set="${k}:${v}" aria-pressed="${+it.ml===v}">${fmtMl(v)}</button>`).join('')}</div>`}<button class="lb-del" data-rm="${k}" aria-label="Quitar">✕</button></div>`}).join(''):'<p class="lb-muted" style="margin:0">Toca las botellas de arriba para ponerlas en tu mezcla. Ajusta los ml con el jigger.</p>';
 const fillPct=Math.round(c.fill*100);
 return head(R.name||'Nuevo cóctel',(rest?.name||'Social')+' · Laboratorio','pick')+`<div class="lb-wrap">
 <div class="lb-card"><p class="lb-h">Nombre</p><input class="lb-in" id="lbName" maxlength="40" placeholder="¿Cómo se llama tu cóctel?" value="${esc(R.name)}"></div>
 <div class="lb-card"><p class="lb-h">Técnica</p><div class="lb-seg">${TECH.map(t=>`<button data-tech="${t.id}" aria-pressed="${R.tech===t.id}"><b>${t.n}</b><span>${t.d}</span></button>`).join('')}</div></div>
 <div class="lb-card"><p class="lb-h">Botellas de la barra</p><div class="lb-shelf">${cats}</div><div class="lb-bottles">${bottles}</div></div>
 <div class="lb-card"><p class="lb-h">Tu mezcla</p><div class="lb-mix">${mix}</div></div>
 <div class="lb-card"><p class="lb-h">Cristalería</p><div class="lb-glasses">${GLASS.map(g=>`<button data-glass="${g.id}" aria-pressed="${R.glass===g.id}">${glassSvg(g)}${g.n}<span class="lb-muted" style="font-size:10px">${g.cap} ml</span></button>`).join('')}</div></div>
 <div class="lb-card"><p class="lb-h">Hielo en el vaso</p><div class="lb-row">${ICE.map(i=>`<button class="lb-chip" data-ice="${i.id}" aria-pressed="${R.ice===i.id}">${i.n}</button>`).join('')}</div></div>
 <div class="lb-card"><p class="lb-h">Herramientas que usas</p><div class="lb-row">${TOOLS.map(t=>`<button class="lb-chip" data-tool="${t.id}" aria-pressed="${R.tools.includes(t.id)}">${t.n}</button>`).join('')}</div></div>
 <div class="lb-card"><p class="lb-h">Decoración</p><div class="lb-row">${GARN.map(g=>`<button class="lb-chip" data-garn="${g.id}" aria-pressed="${R.garn.includes(g.id)}">${g.n}</button>`).join('')}</div></div>
 </div>
 <div class="lb-bar"><div class="in"><div class="lb-stats"><span>Volumen<b>${Math.round(c.vol)} ml</b></span><span>Alcohol<b>${r1(c.abv)}%</b></span><span>Azúcar<b>${r1(c.sg)} g</b></span><span>Acidez<b>${r1(c.ac)}%</b></span><span>Vaso<b style="color:${c.fill>1.02?'#C8402F':c.fill<.55?'#B8860B':'inherit'}">${fillPct}%</b></span><span>Estilo<b>${esc(T.lbl)}</b></span></div>
 <button class="lb-go" data-judge ${R.items.length?'':'disabled'}>🧑‍⚖️ Llamar a los jueces</button></div></div>`}

function addView(){return `<div class="lb-card" style="grid-column:1/-1;box-shadow:none;padding:0;background:transparent"><p class="lb-muted" style="margin:0 0 8px">¿Tienes algo que no está? Agrégalo a la barra de este restaurante.</p>
 <div class="lb-grid2"><input class="lb-in" id="adN" placeholder="Nombre (ej: Licor de mora)"><select class="lb-in" id="adT">${Object.keys(TYPES).map(k=>`<option>${k}</option>`).join('')}</select>
 <input class="lb-in" id="adA" inputmode="decimal" placeholder="% alcohol (si tiene)"><select class="lb-in" id="adF">${Object.keys(FAMTXT).map(k=>`<option value="${k}">Sabor: ${FAMTXT[k]}</option>`).join('')}</select></div>
 <div class="lb-row" style="margin-top:8px"><button class="lb-go" data-addcustom>Agregar a la barra</button></div>
 ${st.custom.length?`<p class="lb-h" style="margin-top:14px">Agregados por ti</p><div class="lb-row">${st.custom.map(i=>`<span class="lb-chip sm">${esc(i.n)} <button class="lb-del" data-delcustom="${i.id}" aria-label="Quitar">✕</button></span>`).join('')}</div>`:''}</div>`}
const TYPES={
 'Destilado':{cat:'Destilados',abv:40,sug:0,acid:0,bit:.5,body:1.5,col:[240,235,220],op:0},
 'Licor dulce':{cat:'Licores',abv:25,sug:30,acid:0,bit:.5,body:3,col:[200,120,90],op:.1},
 'Licor amargo':{cat:'Licores',abv:25,sug:15,acid:0,bit:6,body:2.5,col:[150,40,30],op:.1},
 'Jugo ácido':{cat:'Frutas y jugos',abv:0,sug:3,acid:4,bit:0,body:1,col:[230,230,150],op:.3},
 'Jugo / pulpa dulce':{cat:'Frutas y jugos',abv:0,sug:12,acid:.8,bit:0,body:3,col:[240,160,80],op:.7},
 'Sirope':{cat:'Dulces',abv:0,sug:60,acid:0,bit:0,body:2.5,col:[220,120,120],op:.2},
 'Crema / lácteo':{cat:'Lácteos y otros',abv:0,sug:10,acid:0,bit:0,body:8,col:[245,240,230],op:.95},
 'Gaseosa / soda':{cat:'Para alargar',abv:0,sug:9,acid:.2,bit:0,body:.5,col:[240,240,240],op:0,carb:1},
 'Amargo (bitter)':{cat:'Licores',abv:40,sug:5,acid:0,bit:9,body:1,col:[120,30,20],op:.2},
};

function resView(){const E=res;const c=E.c;const diff=E.proAvg-E.popAvg;const pos=cl(50+diff*1.2,4,96);
 const verdict=E.proAvg>=75&&E.popAvg>=70?'Le gusta a la gente y aguanta un concurso. Este va pa\' la carta.':diff>18?'Muy de bartender: a los profes les gusta, a la gente le va a costar. Súbele un poco el dulce o bájale el alcohol.':diff<-18?'Muy de pueblo: la gente lo pide, pero un profesional lo bajaría. Cuida el equilibrio y la técnica.':E.proAvg<60&&E.popAvg<60?'Todavía no convence a nadie: vuelve a la barra con las sugerencias.':'Va bien encaminado y está balanceado entre los dos públicos.';
 const pro=E.pros.map(P=>{const sc=P.sc;const bars=[['Equilibrio',sc.eq],['Técnica',sc.tec],['Sabor y aroma',sc.sab],['Presentación',sc.pre],['Originalidad',sc.ori]];
  return `<div class="lb-card"><div class="lb-j"><div class="lb-av" style="background:${P.J.bg}">${P.J.av}</div><div><b>${esc(P.J.n)}</b><small>${esc(P.J.role)}</small></div><div class="lb-pts">${P.total}<small>/100</small></div></div>
  ${spider(P.prof,P.ideal,P.J.bg)}<div class="lb-legend"><span>━ Tu cóctel</span><span>┅ Lo que espera</span></div>
  <p class="lb-h" style="margin-top:10px">Ficha de cata</p><dl class="lb-ficha"><dt>Vista</dt><dd>${esc(P.ficha.vista)}</dd><dt>Nariz</dt><dd>${esc(P.ficha.nariz)}</dd><dt>Boca</dt><dd>${esc(P.ficha.boca)}</dd><dt>Final</dt><dd>${esc(P.ficha.fin)}</dd><dt>Servicio</dt><dd>${esc(P.ficha.temp)}</dd></dl>
  <div class="lb-bars">${bars.map(([k,v])=>`<span>${k}</span><span class="b"><i style="width:${v*10}%;background:${P.J.bg}"></i></span><span>${r1(v)}</span>`).join('')}</div>
  <ul class="lb-q">${P.comments.map(t=>`<li>“${esc(t)}”</li>`).join('')}</ul><p class="lb-verd">${esc(P.verdict)}</p></div>`}).join('');
 const pop=E.pops.map(P=>`<div class="lb-card"><div class="lb-j"><div class="lb-av emo" style="background:${P.J.bg}">${P.J.av}</div><div><b>${esc(P.J.n)}</b><small>${esc(P.J.role)}</small></div><div class="lb-pts">${String(P.score).replace('.',',')}<small>/10</small></div></div>
  <ul class="lb-q">${P.comments.map(t=>`<li>“${esc(t)}”</li>`).join('')}</ul><p class="lb-verd">${P.again?'👍 Lo volvería a pedir':'👎 No lo volvería a pedir'}</p></div>`).join('');
 const g=GLASS.find(x=>x.id===R.glass);
 return head(R.name||'Tu cóctel','Veredicto de los jueces','bar')+`<div class="lb-wrap">
 <div class="lb-card"><div class="lb-preview">${drinkSvg(c)}<div style="flex:1;min-width:0"><b style="font-size:18px">${esc(R.name||'Sin nombre')}</b><div class="lb-muted">${esc(TECH.find(t=>t.id===R.tech).n)} · ${esc(g.n)} · ${esc(ICE.find(i=>i.id===R.ice).n)}</div><div class="lb-muted">${R.items.map(it=>{const i=ingBy(it.id);return i?fmtMl(it.ml)+' '+(i.unit?UNITS_TXT[i.unit]:'ml')+' '+i.n:''}).join(' · ')}</div></div></div>
  <div class="lb-score" style="margin-top:14px"><div><div class="lb-muted">Profesionales</div><div class="lb-big">${Math.round(E.proAvg)}<small style="font-size:16px">/100</small></div></div><div><div class="lb-muted">La gente</div><div class="lb-big">${Math.round(E.popAvg)}<small style="font-size:16px">/100</small></div></div></div>
  <div class="lb-meter"><i style="left:${pos}%"></i></div><div class="lb-legend" style="justify-content:space-between"><span>Gusto de pueblo</span><span>Balance</span><span>Gusto profesional</span></div>
  <p class="lb-verd">${esc(verdict)}</p></div>
 <p class="lb-h" style="margin:4px 0 0">Jueces profesionales</p><div class="lb-judges">${pro}</div>
 <p class="lb-h" style="margin:4px 0 0">Jueces de pueblo</p><div class="lb-judges">${pop}</div>
 ${E.sug.length?`<div class="lb-card"><p class="lb-h">Qué ajustaría</p><ul class="lb-q">${E.sug.map(t=>`<li>${esc(t)}</li>`).join('')}</ul></div>`:''}
 <div class="lb-row"><button class="lb-go alt" data-back="bar">← Volver a la barra</button><button class="lb-go" data-save>💡 Guardar en Ideas</button></div>
 </div>`}

function drinkSvg(c){const [r,g,b]=c.col;const fill=`rgb(${r},${g},${b})`;return `<svg class="lb-drink" viewBox="0 0 70 90"><path d="M12 14h46l-5 66H17z" fill="${fill}" fill-opacity="${.35+c.opac*.6}"/>${c.egg?'<path d="M13 14h44l-1 9H14z" fill="#fff"/>':''}${c.carbEff>.15?'<circle cx="30" cy="50" r="2" fill="#fff" fill-opacity=".8"/><circle cx="40" cy="38" r="1.6" fill="#fff" fill-opacity=".8"/><circle cx="34" cy="64" r="1.4" fill="#fff" fill-opacity=".8"/>':''}<path d="M10 8h50l-6 74H16z" fill="none" stroke="currentColor" stroke-width="3" stroke-linejoin="round"/></svg>`}

function mineView(){return head('Mis creaciones',rest?.name||'Social','bar')+`<div class="lb-wrap">${st.saved.length?st.saved.slice().reverse().map(s=>`<div class="lb-card"><div class="lb-j"><div style="flex:1"><b style="font-size:17px">${esc(s.r.name||'Sin nombre')}</b><div class="lb-muted">${new Date(s.date).toLocaleDateString('es-CO',{day:'numeric',month:'short'})} · Profes ${Math.round(s.pro)} · Gente ${Math.round(s.pop)}</div></div><button class="lb-chip" data-open="${s.id}">Abrir</button><button class="lb-del" data-delsaved="${s.id}" aria-label="Borrar">✕</button></div></div>`).join(''):'<div class="lb-card lb-muted">Aún no has guardado cócteles. Cuando los jueces califiquen uno, toca “Guardar en Ideas”.</div>'}
 <button class="lb-go" data-new>＋ Empezar un cóctel nuevo</button></div>`}

/* ---------------- eventos ---------------- */
function bind(){const q=s=>root.querySelectorAll(s),on=(s,f)=>q(s).forEach(b=>b.onclick=e=>{e.preventDefault();f(b)});
 on('[data-back]',b=>{const t=b.dataset.back;if(!t){close();return}view=t;render();root.scrollTop=0});
 on('[data-rest]',b=>{rest=(ctx.restaurants||[]).find(r=>r.id===b.dataset.rest);view='bar';render();root.scrollTop=0});
 on('[data-mine]',()=>{view='mine';render();root.scrollTop=0});
 const nm=root.querySelector('#lbName');if(nm)nm.oninput=()=>{R.name=nm.value;const h=root.querySelector('.lb-hd h1');if(h)h.firstChild.textContent=nm.value||'Nuevo cóctel'};
 on('[data-tech]',b=>{R.tech=b.dataset.tech;const T=new Set(R.tools);
   if(R.tech==='shake'){T.add('boston');T.add('hawthorne')}if(R.tech==='stir'){T.add('mezclador');T.add('cuchara');T.add('julep')}
   if(R.tech==='shake'||R.tech==='stir'){}else{['boston','hawthorne','mezclador','julep'].forEach(x=>T.delete(x))}
   R.tools=[...T];render()});
 on('[data-cat]',b=>{shelfCat=b.dataset.cat;render()});
 on('[data-add]',b=>{const i=ingBy(b.dataset.add);const ex=R.items.find(x=>x.id===i.id);if(ex){ex.ml=+ex.ml+stepOf(i)}else R.items.push({id:i.id,ml:defMl(i)});render()});
 on('[data-inc]',b=>{const it=R.items[+b.dataset.inc];it.ml=+it.ml+stepOf(ingBy(it.id));render()});
 on('[data-dec]',b=>{const k=+b.dataset.dec,it=R.items[k];it.ml=+it.ml-stepOf(ingBy(it.id));if(it.ml<=0)R.items.splice(k,1);render()});
 on('[data-set]',b=>{const [k,v]=b.dataset.set.split(':');R.items[+k].ml=+v;render()});
 on('[data-rm]',b=>{R.items.splice(+b.dataset.rm,1);render()});
 on('[data-glass]',b=>{R.glass=b.dataset.glass;render()});
 on('[data-ice]',b=>{R.ice=b.dataset.ice;render()});
 on('[data-tool]',b=>{const t=b.dataset.tool;R.tools=R.tools.includes(t)?R.tools.filter(x=>x!==t):[...R.tools,t];render()});
 on('[data-garn]',b=>{const t=b.dataset.garn;R.garn=R.garn.includes(t)?R.garn.filter(x=>x!==t):[...R.garn,t];render()});
 on('[data-judge]',()=>{res=evaluate(R);view='res';render();root.scrollTop=0});
 on('[data-addcustom]',()=>{const n=root.querySelector('#adN').value.trim();if(!n)return;const T=TYPES[root.querySelector('#adT').value];const a=parseFloat((root.querySelector('#adA').value||'').replace(',','.'));const f=root.querySelector('#adF').value;
   const i={...JSON.parse(JSON.stringify(T)),id:'c_'+uid(),n,aro:{[f]:6}};if(isFinite(a))i.abv=a;st.custom.push(i);persist();shelfCat=i.cat;render()});
 on('[data-delcustom]',b=>{st.custom=st.custom.filter(i=>i.id!==b.dataset.delcustom);R.items=R.items.filter(x=>x.id!==b.dataset.delcustom);persist();render()});
 on('[data-save]',b=>{const E=res;const g=GLASS.find(x=>x.id===R.glass);const txt=`🍸 ${R.name||'Cóctel sin nombre'} · Laboratorio\n${TECH.find(t=>t.id===R.tech).n} · ${g.n} · ${ICE.find(i=>i.id===R.ice).n}\n`+R.items.map(it=>{const i=ingBy(it.id);return `• ${fmtMl(it.ml)} ${i.unit?UNITS_TXT[i.unit]:'ml'} ${i.n}`}).join('\n')+(R.garn.length?`\nDecoración: ${R.garn.map(id=>GARN.find(x=>x.id===id).n).join(', ')}`:'')+`\n\nAlcohol ${r1(E.c.abv)}% · Azúcar ${r1(E.c.sg)} g/100 ml · Acidez ${r1(E.c.ac)}%\nProfesionales ${Math.round(E.proAvg)}/100 · La gente ${Math.round(E.popAvg)}/100`;
   st.saved.push({id:uid(),date:E.date,r:JSON.parse(JSON.stringify(R)),pro:E.proAvg,pop:E.popAvg,rid:rest?.id});persist();
   if(ctx.saveIdea){try{ctx.saveIdea(rest?.id,ozText(txt))}catch(e){}}b.textContent='✓ Guardado en Ideas';b.disabled=true});
 on('[data-open]',b=>{const s=st.saved.find(x=>x.id===b.dataset.open);if(s){R=JSON.parse(JSON.stringify(s.r));view='bar';render();root.scrollTop=0}});
 on('[data-delsaved]',b=>{if(b.dataset.sure!=='1'){b.dataset.sure='1';b.textContent='?';return}st.saved=st.saved.filter(x=>x.id!==b.dataset.delsaved);persist();render()});
 on('[data-new]',()=>{R=blank();view='bar';render();root.scrollTop=0});
}

window.JBLab={open(o){ctx=o||{};mount();document.documentElement.style.overflow='hidden';view='pick';render();root.scrollTop=0},
 close,_calc:calc,_eval:evaluate,_set(r){R=r},ozText,fmtOz};
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&root)close()});
})();
