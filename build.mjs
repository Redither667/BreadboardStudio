import {readFileSync, writeFileSync, mkdirSync, existsSync} from 'node:fs';
const src = name => readFileSync(new URL('src/'+name,import.meta.url),'utf8');
const core = ['locale','model','boards','artwork','profiles','render','more','kit130','batteries','panels','experiments'].map(n=>src(n+'.js')).join('\n');
const script = [core, ...['sim-devices','simulation','ui','board-ui','canvas','clipboard','sim-controls','sim-audio','sim-ui','editor'].map(n=>src(n+'.js'))].join('\n');
const page=src('index.html').replace('/*STYLES*/',()=>src('style.css')).replace('/*CODE*/',()=>script);
mkdirSync(new URL('docs/',import.meta.url),{recursive:true});
writeFileSync(new URL('docs/.nojekyll',import.meta.url),'');
writeFileSync(new URL('docs/index.html',import.meta.url),page);
// The public artifact is always built without local artwork.
const kit=new URL('artwork.local.json',import.meta.url);
const offline=existsSync(kit)?page.replace('const bundledArtwork=null;',()=>
 'const bundledArtwork='+JSON.stringify(readFileSync(kit,'utf8')).replaceAll('<','\\u003c')+';'):page;
writeFileSync(new URL('面包板工坊.html', import.meta.url),offline);

// Generate the same small circuit in each style, directly from the drawing code.
const {sample,svgText,pageBox,unoExample,externalExample,bookExamples}=Function(core+'\nreturn {sample,svgText,pageBox,unoExample,externalExample,bookExamples}')();
mkdirSync(new URL('docs/examples/',import.meta.url),{recursive:true});
for(const [name,example] of [['uno',unoExample],['external',externalExample],...bookExamples.map(e=>[e.id,e.create])]){
 writeFileSync(new URL('docs/examples/'+name+'.svg',import.meta.url),svgText(example(),true,'',24));
}
const plate=['<svg xmlns="http://www.w3.org/2000/svg" width="1160" height="1160" viewBox="0 0 1160 1160"><rect width="1160" height="1160" fill="#f6f8f8"/>'];
for(const ed of [2,3])for(const rails of [1,2]){
 const d=sample(1);d.ed=ed;d.rails=rails;
 const {w,h}=pageBox(d), x=(rails-1)*580+290,y=(ed-2)*580+60;
 const scale=20.4;
 const heading=(ed===2?'第二版':'第三版')+' · '+(rails===2?'双列':'单列')+'电源轨';
 const graphic=svgText(d,false,'s'+ed+rails).replace(/ width="[^"]+" height="[^"]+"/,' x="'+(x-w*scale/2)+'" y="'+(y+(500-h*scale)/2)+'" width="'+w*scale+'" height="'+h*scale+'"');
 plate.push('<text x="'+x+'" y="'+(y-18)+'" fill="#1e3435" font-family="PingFang SC,Microsoft YaHei,sans-serif" font-size="23" font-weight="600" text-anchor="middle">'+heading+'</text>'+graphic);
}
plate.push('</svg>');
writeFileSync(new URL('四种版式.svg',import.meta.url),plate.join('\n'));

const drawings=Function(core+'\n'+src('catalog.js')+'\nreturn {元件对照:componentCatalog,引脚对照:leadComparison,芯片缺口:notchComparison,主体位置:bodyComparison,"docs/examples/more-components":moreCatalog}')();
for(const [title,draw] of Object.entries(drawings))writeFileSync(new URL(title+'.svg',import.meta.url),draw());
