// Editable builds based on Charles Platt's circuits. The layout uses the
// same socket coordinates and part data as a drawing made in the editor.
const basicExamples=[
 {id:'flasher',create:()=>sample(1)},
 {id:'transistors',create:()=>sample(2)},
 {id:'button',create:()=>sample(3)},
 {id:'uno',create:unoExample},
 {id:'external',create:externalExample}
];
const bookExamples=[
 {id:'delay',book:'Make: Electronics',source:'第三版 · 实验 10 · 图 10-21',create:relayDelay,
  hint:'用透视图追踪电位器的滑动端，看看它怎样接到三极管基极。'},
 {id:'light-sound',book:'Make: More Electronics',source:'实验 3 · 图 3-2',create:lightSound,
  hint:'沿绿色跳线找到 555 的 2、6 脚，再看光敏三极管怎样接到 5 脚。'},
 {id:'amplifier',book:'Make: More Electronics',source:'实验 12 · 图 12-2、12-3',create:audioAmplifier,
  hint:'沿绿色跳线，从音量电位器的滑动端追踪到 LM386 的 3 脚。'}
];
// A saved project uses the same reader as Open. Every invocation gets
// independent parts, so edits to an example cannot alter the template.
function registerDrawing(info,project){
 bookExamples.push({...info,create:()=>readProject(project)});
}
function experiment(title,ed,rails,rows,voltage){
 const d=addPowerPair({...blank(),title,ed,rails,rows},voltage);
 const put=(type,a,b,props)=>d.items.push(makePart(d,type,a,b,props));
 const wire=(color,a,b,...via)=>put('wire',a,b,{color,via});
 const resistor=(value,a,b,offset)=>put('resistor',a,b,{value,offset});
 return {d,put,wire,resistor};
}
function relayDelay(){
 // Make: Electronics, third edition, pp. 94–96, Figs. 10-19, 10-21 & 10-22.
 const {d,put,wire,resistor}=experiment('可调延时灯',3,2,22,'9VDC');
 // The normally open throw supplies the LED. The coil is driven by Q1's emitter.
 wire('blue',[11,1],[15,1]);
 wire('red',[-4,7],[0,7]);
 wire('blue',[11,10],[15,10]);
 wire('red',[-4,10],[1,12],[1,10]);
 wire('green',[2,10],[2,18]);
 wire('yellow',[1,13],[1,16]);
 wire('yellow',[7,14],[3,17],[3,16]);
 wire('green',[4,17],[7,17]);
 wire('blue',[11,19],[15,19]);
 put('relay',[4,3],null,{value:'DPDT 9V',offset:[4.43,-.15]});
 put('led',[1,3],[1,1],{body:[2.09,-2.45],offset:[-.92,-1.75]});
 resistor('470',[4,1],[7,1],[.72,-.84]);
 put('slider',[0,12],null,{offset:[-2.18,0]});
 // The wiper is the single pin at the left of VR1. One end is unused.
 resistor('1K',[3,13],[7,13],[.82,-.79]);
 put('trimmer',[9,13],null,{value:'10K',offset:[2.19,-1.53]});
 put('transistor',[0,16],null,{pinOrder:'CBE',offset:[-4.25,-.51]});
 put('electrolytic',[8,17],[9,19],{value:'1000μF',body:[2.08,-1.2],offset:[5.18,-1.42]});
 return d;
}
function lightSound(){
 // Make: More Electronics, pp. 17–19, Fig. 3-2 and Appendix B, pp. 343–344.
 // Follow the schematic (including the 100 ohm resistor), not the 63 ohm
 // loudspeaker variant pictured in Fig. 3-3. Both capacitors are nonpolar.
 const {d,put,wire,resistor}=experiment('光控变调器',2,1,24,'5VDC');
 wire('blue',[15,1],[4,1]);
 wire('blue',[2,1],[2,7]);
 wire('red',[-4,4],[0,4]);
 wire('red',[4,4],[7,4]);
 wire('red',[10,4],[10,7]);
 wire('red',[-4,10],[0,10]);
 wire('red',[3,10],[3,14]);
 // Trigger (2) and threshold (6) share a timing node.
 wire('green',[3,8],[8,9],[3,5.45],[8,5.45]);
 wire('yellow',[10,9],[10,12]);
 wire('orange',[8,10],[8,14]);
 put('chip',[4,7],null,{offset:[0,3.02]});
 resistor('10K',[11,4],[11,8],[1.53,0]);
 resistor('33K',[9,8],[9,12],[2.77,-.04]);
 put('ceramic',[11,12],[15,12],{value:'0.01μF',offset:[.03,-.89]});
 // PT334-6C collector (short lead) to +5 V, emitter to pin 5.
 put('phototransistor',[4,14],[7,14],{offset:[0,1.48],side:-1});
 resistor('3.3K',[9,14],[15,14],[.15,.98]);
 put('ceramic',[1,9],[1,16],{value:'10μF',offset:[-1.98,.03]});
 resistor('100',[9,16],[15,16],[.15,.98]);
 put('speaker',[3,16],[8,16],{value:'50Ω',body:[0,3.26],offset:[4.37,3.24]});
 return d;
}
function audioAmplifier(){
 // Make: More Electronics, pp. 87–89. Follow Fig. 12-2 electrically.
 // Keep the stage order of Fig. 12-3, with room for the feedback loop,
 // the speaker omitted from the photo, and labels in either style.
 const {d,put,wire,resistor}=experiment('双级音频放大器',3,1,41,'9VDC');
 wire('blue',[10,2],[15,2]);
 wire('yellow',[3,6],[3,11]);
 wire('red',[-4,7],[9,10],[9,7]);
 wire('blue',[3,12],[15,13],[3,13.25],[12,13.25]);
 wire('orange',[2,10],[2,15]);
 wire('orange',[8,11],[8,15]);
 wire('blue',[11,19],[15,19]);
 wire('blue',[0,19],[0,23]);
 wire('red',[-4,20],[9,24],[0,20.38],[9,20.38]);
 wire('green',[7,18],[3,24],[3,18]);
 wire('blue',[1,23],[1,25]);
 wire('blue',[2,25],[15,26],[2,26.32],[12,26.32]);

 // MIC1 positive feeds the coupling capacitor. The 68K pair biases U1.3.
 put('microphone',[4,2],[7,2],{body:[0,-1.14],offset:[2.69,-1.12]});
 resistor('4.7K',[-4,2],[2,2],[0,-1]);
 resistor('68K',[-4,6],[1,6],[0,-1]);
 resistor('68K',[4,6],[15,6],[0,-1]);
 put('ceramic',[3,2],[2,6],{value:'0.68μF',offset:[2.93,0]});
 put('chip',[4,9],null,preset('chip','LM741'));
 // R4 returns the output to the inverting input. The two 10 μF parts
 // use the unpolarized symbols in the schematic.
 resistor('100K',[3,15],[7,15],[0,1.03]);
 resistor('10K',[0,10],[0,14],[-1.76,0]);
 put('ceramic',[1,14],[1,19],{value:'10μF',offset:[-2.29,0]});
 put('ceramic',[10,11],[11,17],{value:'10μF',body:[.13,.78],offset:[2.33,.78]});
 put('trimmer',[8,18],null,{value:'10K',offset:[3.14,.03]});

 // U2.5 feeds two separate branches. R6 and the polarized C5 go to
 // the speaker. C4 and R7 return to the negative rail.
 put('chip',[4,22],null,preset('chip','LM386'));
 resistor('100',[8,25],[8,32],[-1.8,0]);
 put('ceramic',[10,25],[9,30],{value:'0.047μF',body:[.03,.71],offset:[2.63,.7]});
 resistor('22',[10,30],[15,30],[0,1]);
 put('electrolytic',[7,32],[2,32],{value:'330μF',offset:[-3.67,-1.13]});
 put('speaker',[1,32],[15,32],{value:'50Ω',body:[-1.5,5.39],offset:[2.85,5.99]});
 return d;
}

registerDrawing({
 id:'dice',book:'Make: Electronics',source:'第三版 · 实验 23 · 图 23-14、23-15',
 hint:'右侧 S1 启动 555，左侧 S2 接入 100 μF 电容。沿黄色跳线追踪 74HC393 的 5 脚如何给第二颗骰子进位。',
 simTip:'点击运行。点右侧 S1 开始掷骰，再点一次停住。点左侧 S2 切换慢速。'
},{
 "format": "BreadboardStudio",
 "version": 2,
 "title": "电子双骰子",
 "defaultTitle": true,
 "ed": 3,
 "rails": 2,
 "rows": 59,
 "view": "board",
 "bg": "blue",
 "marks": "auto",
 "labels": "auto",
 "boards": [
  {
   "id": 1,
   "kind": "core",
   "x": -1.5,
   "y": -1,
   "rows": 59
  },
  {
   "id": 2,
   "kind": "rail",
   "x": -5.5,
   "y": -1,
   "rows": 59,
   "profile": "grid",
   "cuts": [
    [
     5
    ],
    [
     5
    ]
   ]
  },
  {
   "id": 3,
   "kind": "rail",
   "x": 12.5,
   "y": -1,
   "rows": 59,
   "profile": "grid",
   "right": true,
   "cuts": [
    [
     5
    ],
    [
     5
    ]
   ]
  }
 ],
 "joints": [
  [
   1,
   2
  ],
  [
   1,
   3
  ]
 ],
 "items":[
  {"id":1,"type":"power","a":[2,0],"rot":0,"ref":"PS1","value":"9VDC","polarity":"+","free":false},
  {"id":2,"type":"power","a":[15,0],"rot":0,"ref":"PS2","value":"","polarity":"-","free":false},
  {"id":3,"type":"wire","a":[-4,28],"rot":0,"ref":"W1","value":"","b":[-4,30],"color":"red","via":[]},
  {"id":4,"type":"wire","a":[-3,28],"rot":0,"ref":"W2","value":"","b":[-3,30],"color":"blue","via":[]},
  {"id":5,"type":"wire","a":[14,28],"rot":0,"ref":"W3","value":"","b":[14,30],"color":"red","via":[]},
  {"id":6,"type":"wire","a":[15,28],"rot":0,"ref":"W4","value":"","b":[15,30],"color":"blue","via":[]},
  {"id":7,"type":"wire","a":[4,0],"rot":0,"ref":"W5","value":"","b":[7,0],"color":"red","via":[]},
  {"id":8,"type":"wire","a":[4,1],"rot":0,"ref":"W6","value":"","b":[7,1],"color":"blue","via":[]},
  {"id":9,"type":"wire","a":[4,2],"rot":0,"ref":"W7","value":"","b":[7,2],"color":"red","via":[]},
  {"id":10,"type":"wire","a":[11,1],"rot":0,"ref":"W8","value":"","b":[15,1],"color":"blue","via":[]},
  {"id":11,"type":"wire","a":[-4,2],"rot":0,"ref":"W9","value":"","b":[0,2],"color":"red","via":[]},
  {"id":12,"type":"wire","a":[-3,3],"rot":0,"ref":"W10","value":"","b":[15,4],"color":"blue","via":[]},
  {"id":13,"type":"wire","a":[-4,4],"rot":0,"ref":"W11","value":"","b":[14,3],"color":"red","via":[]},
  {"id":14,"type":"wire","a":[11,5],"rot":0,"ref":"W12","value":"","b":[14,7],"color":"red","via":[[12.25,5],[13.1,7]]},
  {"id":15,"type":"wire","a":[-3,7],"rot":0,"ref":"W13","value":"","b":[0,7],"color":"blue","via":[]},
  {"id":16,"type":"wire","a":[-4,10],"rot":0,"ref":"W14","value":"","b":[0,10],"color":"red","via":[]},
  {"id":17,"type":"wire","a":[11,11],"rot":0,"ref":"W15","value":"","b":[15,10],"color":"blue","via":[]},
  {"id":18,"type":"wire","a":[3,8],"rot":0,"ref":"W16","value":"","b":[8,9],"color":"green","via":[[3.78,8.45],[7.4,8.53]]},
  {"id":19,"type":"wire","a":[1,9],"rot":0,"ref":"W17","value":"","b":[1,13],"color":"yellow","via":[]},
  {"id":20,"type":"wire","a":[3,17],"rot":0,"ref":"W18","value":"","b":[8,14],"color":"yellow","via":[[3,12.1],[8,12.1]]},
  {"id":21,"type":"wire","a":[11,13],"rot":0,"ref":"W19","value":"","b":[14,13],"color":"red","via":[]},
  {"id":22,"type":"wire","a":[11,21],"rot":0,"ref":"W20","value":"","b":[14,21],"color":"red","via":[]},
  {"id":23,"type":"wire","a":[11,37],"rot":0,"ref":"W21","value":"","b":[14,37],"color":"red","via":[]},
  {"id":24,"type":"wire","a":[11,29],"rot":0,"ref":"W22","value":"","b":[14,27],"color":"red","via":[[12.3,29],[13.3,27]]},
  {"id":25,"type":"wire","a":[0,19],"rot":0,"ref":"W23","value":"","b":[-3,19],"color":"blue","via":[]},
  {"id":26,"type":"wire","a":[0,24],"rot":0,"ref":"W24","value":"","b":[-3,24],"color":"blue","via":[]},
  {"id":27,"type":"wire","a":[0,25],"rot":0,"ref":"W25","value":"","b":[-3,25],"color":"blue","via":[]},
  {"id":28,"type":"wire","a":[0,27],"rot":0,"ref":"W26","value":"","b":[-3,26],"color":"blue","via":[]},
  {"id":29,"type":"wire","a":[0,29],"rot":0,"ref":"W27","value":"","b":[-3,27],"color":"blue","via":[]},
  {"id":30,"type":"wire","a":[0,30],"rot":0,"ref":"W28","value":"","b":[-3,31],"color":"blue","via":[]},
  {"id":31,"type":"wire","a":[0,35],"rot":0,"ref":"W29","value":"","b":[-3,36],"color":"blue","via":[]},
  {"id":32,"type":"wire","a":[0,43],"rot":0,"ref":"W30","value":"","b":[-3,43],"color":"blue","via":[]},
  {"id":33,"type":"wire","a":[11,25],"rot":0,"ref":"W31","value":"","b":[15,25],"color":"blue","via":[]},
  {"id":34,"type":"wire","a":[11,26],"rot":0,"ref":"W32","value":"","b":[15,26],"color":"blue","via":[]},
  {"id":35,"type":"wire","a":[11,30],"rot":0,"ref":"W33","value":"","b":[15,31],"color":"blue","via":[]},
  {"id":36,"type":"wire","a":[0,14],"rot":0,"ref":"W34","value":"","b":[0,23],"color":"green","via":[[-2,14],[-2,23]]},
  {"id":37,"type":"wire","a":[0,15],"rot":0,"ref":"W35","value":"","b":[0,33],"color":"yellow","via":[[-1,15],[-1,33]]},
  {"id":38,"type":"wire","a":[1,16],"rot":0,"ref":"W36","value":"","b":[1,22],"color":"green","via":[]},
  {"id":39,"type":"wire","a":[2,17],"rot":0,"ref":"W37","value":"","b":[2,21],"color":"yellow","via":[]},
  {"id":40,"type":"wire","a":[3,21],"rot":0,"ref":"W38","value":"","b":[3,31],"color":"yellow","via":[]},
  {"id":41,"type":"wire","a":[2,22],"rot":0,"ref":"W39","value":"","b":[2,32],"color":"green","via":[]},
  {"id":42,"type":"wire","a":[1,31],"rot":0,"ref":"W40","value":"","b":[1,38],"color":"yellow","via":[]},
  {"id":43,"type":"wire","a":[0,32],"rot":0,"ref":"W41","value":"","b":[0,41],"color":"green","via":[[-2,32],[-2,41]]},
  {"id":44,"type":"wire","a":[3,34],"rot":0,"ref":"W42","value":"","b":[3,37],"color":"green","via":[]},
  {"id":45,"type":"wire","a":[3,39],"rot":0,"ref":"W43","value":"","b":[3,40],"color":"yellow","via":[]},
  {"id":46,"type":"wire","a":[3,42],"rot":0,"ref":"W44","value":"","b":[3,44],"color":"green","via":[]},
  {"id":47,"type":"wire","a":[1,40],"rot":0,"ref":"W45","value":"","b":[1,45],"color":"yellow","via":[]},
  {"id":48,"type":"wire","a":[0,37],"rot":0,"ref":"W46","value":"","b":[1,49],"color":"green","via":[[0,39],[-0.58,42.1],[1.68,46.55]]},
  {"id":49,"type":"wire","a":[2,33],"rot":0,"ref":"W47","value":"","b":[3,48],"color":"green","via":[[2,47.35]]},
  {"id":50,"type":"wire","a":[1,47],"rot":0,"ref":"W48","value":"","b":[1,53],"color":"yellow","via":[[0.43,50]]},
  {"id":51,"type":"wire","a":[3,46],"rot":0,"ref":"W49","value":"","b":[3,54],"color":"yellow","via":[[3.75,47],[3.18,50]]},
  {"id":52,"type":"wire","a":[11,15],"rot":0,"ref":"W50","value":"","b":[11,24],"color":"green","via":[[13,15],[13,24]]},
  {"id":53,"type":"wire","a":[11,16],"rot":0,"ref":"W51","value":"","b":[11,34],"color":"yellow","via":[[12,16],[12,34]]},
  {"id":54,"type":"wire","a":[10,17],"rot":0,"ref":"W52","value":"","b":[10,23],"color":"green","via":[]},
  {"id":55,"type":"wire","a":[9,18],"rot":0,"ref":"W53","value":"","b":[9,22],"color":"yellow","via":[]},
  {"id":56,"type":"wire","a":[8,22],"rot":0,"ref":"W54","value":"","b":[8,32],"color":"yellow","via":[]},
  {"id":57,"type":"wire","a":[9,23],"rot":0,"ref":"W55","value":"","b":[9,33],"color":"green","via":[]},
  {"id":58,"type":"wire","a":[10,32],"rot":0,"ref":"W56","value":"","b":[10,39],"color":"yellow","via":[]},
  {"id":59,"type":"wire","a":[11,33],"rot":0,"ref":"W57","value":"","b":[11,42],"color":"green","via":[[13,33],[13,42]]},
  {"id":60,"type":"wire","a":[8,35],"rot":0,"ref":"W58","value":"","b":[8,38],"color":"green","via":[]},
  {"id":61,"type":"wire","a":[8,40],"rot":0,"ref":"W59","value":"","b":[8,41],"color":"yellow","via":[]},
  {"id":62,"type":"wire","a":[8,43],"rot":0,"ref":"W60","value":"","b":[8,44],"color":"green","via":[]},
  {"id":63,"type":"wire","a":[10,41],"rot":0,"ref":"W61","value":"","b":[10,45],"color":"yellow","via":[]},
  {"id":64,"type":"wire","a":[11,38],"rot":0,"ref":"W62","value":"","b":[10,49],"color":"green","via":[[11,39],[11.58,42.1],[9.32,46.55]]},
  {"id":65,"type":"wire","a":[9,34],"rot":0,"ref":"W63","value":"","b":[8,48],"color":"green","via":[[9,47.35]]},
  {"id":66,"type":"wire","a":[10,47],"rot":0,"ref":"W64","value":"","b":[10,53],"color":"yellow","via":[[10.57,50]]},
  {"id":67,"type":"wire","a":[8,46],"rot":0,"ref":"W65","value":"","b":[8,54],"color":"yellow","via":[[7.25,47],[7.82,50]]},
  {"id":68,"type":"regulator","a":[9,0],"rot":0,"ref":"U1","value":"LM7805","offset":[0,-2.28]},
  {"id":69,"type":"ceramic","a":[1,0],"rot":0,"ref":"C1","value":"0.47μF","b":[1,1],"body":[-0.83,0],"offset":[-2.18,-1.28]},
  {"id":70,"type":"ceramic","a":[2,2],"rot":0,"ref":"C2","value":"0.1μF","b":[2,1],"body":[0.8,0],"offset":[-0.25,1.08]},
  {"id":71,"type":"electrolytic","a":[0,6],"rot":0,"ref":"C3","value":"100μF","b":[-3,6],"pack":"S","body":[0,-1.13],"offset":[2.09,-1.28]},
  {"id":72,"type":"ceramic","a":[14,6],"rot":0,"ref":"C4","value":"0.1μF","b":[15,6],"body":[0,-0.62],"offset":[-1,-1.9]},
  {"id":73,"type":"button","a":[9,5],"rot":0,"ref":"S1","value":""},
  {"id":74,"type":"button","a":[2,6],"rot":0,"ref":"S2","value":""},
  {"id":75,"type":"chip","a":[4,7],"rot":0,"ref":"U2","value":"555","count":8,"notch":"shallow","offset":[0.4,-1.97]},
  {"id":76,"type":"resistor","a":[14,8],"rot":0,"ref":"R1","value":"10K","b":[11,8],"offset":[2.83,0]},
  {"id":77,"type":"resistor","a":[8,8],"rot":0,"ref":"R2","value":"10K","b":[11,9],"offset":[1.14,-1.49]},
  {"id":78,"type":"ceramic","a":[9,9],"rot":0,"ref":"C5","value":"0.01μF","b":[9,11],"body":[0.03,0],"offset":[1.87,0.04]},
  {"id":79,"type":"ceramic","a":[8,10],"rot":0,"ref":"C6","value":"0.01μF","b":[8,11],"body":[-0.64,0],"offset":[-2.2,0.65]},
  {"id":80,"type":"chip","a":[4,13],"rot":0,"ref":"U3","value":"74HC393","count":14,"notch":"shallow","wide":false},
  {"id":81,"type":"chip","a":[4,21],"rot":0,"ref":"U4","value":"74HC08","count":14,"notch":"shallow","wide":false},
  {"id":82,"type":"chip","a":[4,29],"rot":0,"ref":"U5","value":"74HC27","count":14,"notch":"shallow","wide":false},
  {"id":83,"type":"chip","a":[4,37],"rot":0,"ref":"U6","value":"74HC32","count":14,"notch":"shallow","wide":false},
  {"id":84,"type":"led","a":[0,45],"rot":0,"ref":"D1","value":"LED","b":[0,47],"color":"red","mm":3,"body":[-1.21,-0.64]},
  {"id":85,"type":"led","a":[4,44],"rot":0,"ref":"D2","value":"LED","b":[4,46],"color":"red","mm":3,"body":[0.35,-0.15]},
  {"id":86,"type":"led","a":[0,49],"rot":0,"ref":"D3","value":"LED","b":[0,50],"color":"red","mm":3,"body":[-1.21,0.47]},
  {"id":87,"type":"led","a":[2,48],"rot":0,"ref":"D4","value":"LED","b":[2,51],"color":"red","mm":3,"body":[0.09,0.3]},
  {"id":88,"type":"led","a":[4,50],"rot":0,"ref":"D5","value":"LED","b":[4,52],"color":"red","mm":3,"body":[0.79,-0.78]},
  {"id":89,"type":"led","a":[0,54],"rot":0,"ref":"D6","value":"LED","b":[1,56],"color":"red","mm":3,"body":[-1.71,0.08]},
  {"id":90,"type":"led","a":[4,53],"rot":0,"ref":"D7","value":"LED","b":[4,57],"color":"red","mm":3,"body":[0.42,0.07]},
  {"id":91,"type":"resistor","a":[0,51],"rot":0,"ref":"R3","value":"1K","b":[-3,51],"offset":[-3.28,0]},
  {"id":92,"type":"resistor","a":[0,52],"rot":0,"ref":"R4","value":"470","b":[-3,52],"offset":[-3.28,0]},
  {"id":93,"type":"resistor","a":[0,56],"rot":0,"ref":"R5","value":"470","b":[-3,56],"offset":[-3.28,0]},
  {"id":94,"type":"resistor","a":[0,57],"rot":0,"ref":"R6","value":"470","b":[-3,57],"offset":[-3.28,0]},
  {"id":95,"type":"led","a":[11,45],"rot":0,"ref":"D8","value":"LED","b":[11,47],"color":"red","mm":3,"body":[1.21,-0.64]},
  {"id":96,"type":"led","a":[7,44],"rot":0,"ref":"D9","value":"LED","b":[7,46],"color":"red","mm":3,"body":[-0.35,-0.15]},
  {"id":97,"type":"led","a":[11,49],"rot":0,"ref":"D10","value":"LED","b":[11,50],"color":"red","mm":3,"body":[1.21,0.47]},
  {"id":98,"type":"led","a":[9,48],"rot":0,"ref":"D11","value":"LED","b":[9,51],"color":"red","mm":3,"body":[-0.09,0.3]},
  {"id":99,"type":"led","a":[7,50],"rot":0,"ref":"D12","value":"LED","b":[7,52],"color":"red","mm":3,"body":[-0.79,-0.78]},
  {"id":100,"type":"led","a":[11,54],"rot":0,"ref":"D13","value":"LED","b":[10,56],"color":"red","mm":3,"body":[1.71,0.08]},
  {"id":101,"type":"led","a":[7,53],"rot":0,"ref":"D14","value":"LED","b":[7,57],"color":"red","mm":3,"body":[-0.42,0.07]},
  {"id":102,"type":"resistor","a":[11,51],"rot":0,"ref":"R7","value":"1K","b":[15,51],"offset":[3.28,0]},
  {"id":103,"type":"resistor","a":[11,52],"rot":0,"ref":"R8","value":"470","b":[15,52],"offset":[3.28,0]},
  {"id":104,"type":"resistor","a":[11,56],"rot":0,"ref":"R9","value":"470","b":[15,56],"offset":[3.28,0]},
  {"id":105,"type":"resistor","a":[11,57],"rot":0,"ref":"R10","value":"470","b":[15,57],"offset":[3.28,0]},
  {"id":106,"type":"text","a":[-4,-0.52],"rot":0,"ref":"T1","value":"5VDC","color":"black","size":0.65,"boxed":true},
  {"id":107,"type":"text","a":[-0.4,16.97],"rot":0,"ref":"T2","value":"A","color":"black","size":0.65,"boxed":true},
  {"id":108,"type":"text","a":[11.4,17.63],"rot":0,"ref":"T3","value":"A","color":"black","size":0.65,"boxed":true},
  {"id":109,"type":"text","a":[0.82,17.709999999999997],"rot":0,"ref":"T4","value":"B","color":"black","size":0.65,"boxed":true},
  {"id":110,"type":"text","a":[10.18,18.369999999999997],"rot":0,"ref":"T5","value":"B","color":"black","size":0.65,"boxed":true},
  {"id":111,"type":"text","a":[2.04,18.45],"rot":0,"ref":"T6","value":"C","color":"black","size":0.65,"boxed":true},
  {"id":112,"type":"text","a":[8.96,19.11],"rot":0,"ref":"T7","value":"C","color":"black","size":0.65,"boxed":true}
 ]
});
