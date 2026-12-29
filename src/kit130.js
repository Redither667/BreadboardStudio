// Wang Xiaopeng, 《面包板电子制作130例》, tables 1-1-1 and 1-6-1.
// Models on a drawing remain regular editable values. Numeric markings are
// search terms, never passed off as capacitances or resistance in ohms.
const kitValues={
 resistor:['100','470','1K','2K','4.7K','10K','27K','47K','100K','200K','470K','1M']
  .map(v=>[v,'1/4W 0.25W '+v+'Ω',{value:v},v+'Ω']),
 trimmer:[['10K','103'],['200K','204']].map(([v,code])=>[v,code,{value:v},code+' · '+v]),
 ceramic:[['0.001μF','102','1nF'],['0.01μF','103','10nF'],['0.1μF','104','100nF']]
  .map(([v,code,n])=>[v,code+' '+n+' 50V',{value:v},code+' · '+n]),
 electrolytic:[1,4.7,10,47,100,220,470].map(n=>[n+'μF',n+'uF 16V',{value:n+'μF'}]),
 led:['red','green','yellow'].map(color=>['3mm-'+color,'3mm 3 mm '+color+' '+colorNames[color],{value:'LED',color,mm:3}]),
 ldr:[['MG45','MG-45',{value:'MG45'}]],
 speaker:[['8Ω 0.5W','40mm 8ohm 0.5W',{value:'8Ω 0.5W'}]],
 microphone:[['ECM Ø10','10mm MIC',{value:'ECM Ø10'}]]
};
function kitPreset(t,v){
 return kitValues[t]?.find(([name])=>name===v)?.[2]||{};
}
function kitTitle(k,model){
 const entry=kitValues[k]?.find(([v])=>v===model);
 if(!entry)return model;
 if(k==='led')return colorLabel(entry[2].color)+' 3 mm';
 return entry[3]||model;
}
const kitGroups=[
 ['电源与检测',[['aaHolder'],['relay4100'],['probe'],['touch'],['wire'],['dipswitch']]],
 ['半导体器件',[['transistor','9012'],['transistor','9013'],['signal'],...kitRows('led')]],
 ['集成电路',['555','4011','4013','4017','4069'].map(v=>['chip',v])],
 ['传感与声音',kitRows('ldr','microphone','speaker')],
 ['电位器',kitRows('trimmer')],['陶瓷电容',kitRows('ceramic')],
 ['电解电容',kitRows('electrolytic')],['电阻',kitRows('resistor')],
 ['其他三极管',['9011','9014','9015','9016','9018','8050','8550'].map(v=>['transistor',v])]
];
function kitRows(...types){
 return types.flatMap(type=>kitValues[type].map(([v])=>[type,v]));
}
const logicPins={
 '74HC393':'1CP 1MR 1QA 1QB 1QC 1QD GND 2QD 2QC 2QB 2QA 2MR 2CP VCC',
 '74HC08':'1A 1B 1Y 2A 2B 2Y GND 3Y 3A 3B 4Y 4A 4B VCC',
 '74HC32':'1A 1B 1Y 2A 2B 2Y GND 3Y 3A 3B 4Y 4A 4B VCC',
 '74HC27':'1A 1B 2A 2B 2C 2Y GND 3Y 3A 3B 3C 1Y 1C VCC',
 '4011':'A1 B1 Y1 Y2 A2 B2 VSS A3 B3 Y3 Y4 A4 B4 VDD',
 '4013':'Q1 /Q1 CP1 R1 D1 S1 VSS S2 D2 R2 CP2 /Q2 Q2 VDD',
 '4017':'Q5 Q1 Q0 Q2 Q6 Q7 Q3 VSS Q8 Q4 Q9 CO EN CP RST VDD',
 '4069':'A1 Y1 A2 Y2 A3 Y3 VSS Y4 A4 Y5 A5 Y6 A6 VDD',
 '4026':'CP INH DEI DEO CO F G VSS D A E B C C_UNGATED RST VDD',
 'LM741':'OFFSET − + V− OFFSET OUT V+ NC',
 'LM386':'GAIN − + GND OUT VCC BYPASS GAIN',
 'LM339':'OUT2 OUT1 VCC −1 +1 −2 +2 −3 +3 −4 +4 GND OUT4 OUT3',
 'ULN2003':'IN1 IN2 IN3 IN4 IN5 IN6 IN7 GND COM OUT7 OUT6 OUT5 OUT4 OUT3 OUT2 OUT1',
 '555':'GND TRIG OUT RESET CTRL THR DIS VCC'
};

function kitTerminals(p){
 if(p.type==='relay4100')return ['NC','NO','COIL 1','COIL 2','COM','COM'];
 if(p.type==='transistor')return [...bjtOrder(p)];
 if(p.type==='relay')return ['NO1','NO2','NC1','NC2','COM1','COM2','COIL 1','COIL 2'];
 if(p.type==='regulator')return ['IN','GND','OUT'];
 if(p.type==='display')return ['G','E','F','D','COM','COM','A','C','B','DP'];
 if(p.type==='chip'){
  const id=labChip(p);
  const names=Object.hasOwn(logicPins,id)&&logicPins[id].split(' ');
  if(names&&names.length===p.count)return names.map((n,i)=>(i+1)+' · '+n);
 }
 return terminalNames[p.type];
}
// Fig. 1-9-18. The two pins at the far end share the moving contact.
// Rotate a 5-by-3 drawing into the same local axes as a DIP footprint.
function relay4100Art(p,old,move=restingFace){
 let s='';
 for(const x of [0,1,5])s+=lead([x,0],[x,.64])+lead([x,3],[x,2.36]);
 const shell=old?'#fba858':'#f3973a',wire='#472811';
 s+=old?box(-.44,.34,5.88,2.32,shell,.09,ink):
  raisedCase(-.38,.29,5.88,2.28,.14,.13,shell,'#be5b20','#87380c')+
  path('M-.23 .48H5.33V2.41','none','#ffc87d',.06);
 const trace=y=>path('M0 .35V1.87H.16M0 2.61V2.3H.16M1 .35V.74M1 2.6V2.27M1 2.01V1.56M5 .35V2.6M5 1.82H3.74L.16 '+y,'none',wire,.081);
 s+=move(trace(2.25),trace(1.87))+
  box(.72,.74,.56,.82,'#fecb89',0,wire,.075)+line([.72,1.45],[1.28,.85],wire,.065);
 for(const [x,y] of [[.16,1.87],[.16,2.3],[3.74,1.82],[5,1.82]])s+=dot(x,y,.105,wire);
 const label=p.value||'4100';
 s+=lettering(3.13,.99,label,Math.min(.64,3.06/stringWidth(label,1)),wire,'middle',700);
 return at([3,0],s,90);
}
// A touch plate or a stripped probe can have one contact, or float off-board.
function electrodeArt(d,p,hit){
 const old=d.ed===2,geometry=powerGeometry(d,p),{a,tip,delta}=geometry;
 const metal=old?'#d7d8dd':grad('steel'),touch=p.type==='touch';
 const angle=Math.atan2(delta[1],delta[0])*180/Math.PI+90;
 let end;
 if(touch){
  end=dot(0,0,.94,old?'#cf8848':'#98572c',ink)+dot(0,0,.82,'#eaa859',ink,.04)+
   dot(0,.54,.18,metal,ink,.045)+dot(0,.54,.075,'#51515a');
  if(!old)end+=path('M-.72 -.24A.75 .75 0 0 1 .08 -.75','none','#ffe8bd',.091);
 }else{
  end=path('M-.116 .45V-.76L0 -1.21L.116 -.76V.45Z',metal,ink,.049)+
   box(-.268,.12,.536,.91,old?'#c04837':'#ae3126',.09,ink)+box(-.38,.09,.76,.19,'#ef6958',.056,ink);
  if(!old)end+=line([-.15,.39],[-.15,.91],'#ff9980',.069);
 }
 const label=powerLabel(d,p,geometry);
 return cable([a,tip],'#51555d',hit)+at(tip,end,angle,hit?'data-frame="1"':'')+
  (label?at(label.pos,lettering(0,0,p.value,label.size,ink,label.anchor,400,old?serif:sans),0,hit?'data-label="1"':''):'');
}
