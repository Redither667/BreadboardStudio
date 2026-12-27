// Editable builds based on Charles Platt's circuits. The layout uses the
// same socket coordinates and part data as a drawing made in the editor.
const bookExamples=[
 {id:'delay',book:'Make: Electronics',source:'第三版 · 实验 10 · 图 10-21',create:relayDelay,
  hint:'用透视图追踪电位器的滑动端，看看它怎样接到三极管基极。'},
 {id:'light-sound',book:'Make: More Electronics',source:'实验 3 · 图 3-2',create:lightSound,
  hint:'沿绿色跳线找到 555 的 2、6 脚，再看光敏三极管怎样接到 5 脚。'}
];
function experiment(title,ed,rails,rows,voltage){
 const d={...blank(),title,ed,rails,rows,voltage};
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
 put('transistor',[0,16],null,{offset:[-4.25,-.51]});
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
