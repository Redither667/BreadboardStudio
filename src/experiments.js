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
