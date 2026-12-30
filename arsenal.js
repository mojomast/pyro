import {canvas,seeded} from './surfaces.js'

const steel=['#4e4741','#978f80','#fff7d9','#d2d2cb','#757c84','#393a40','#272728','#716454']
const iron=['#151619','#484b4d','#73716c','#434449','#2d3036','#18191c','#101013','#393632']
const rubber=['#17181a','#393b3b','#27292b','#141619','#101011','#282421']
const brass=['#6c3e1d','#c6863b','#ffe69b','#e5ae51','#995627','#542b15','#935931']
const copper=['#542f22','#e28957','#ffd3a2','#ae6242','#5b2c1e','#24191a']
const red=['#561d14','#ee4224','#ff7650','#b02110','#460d0b']
const yellow=['#b75d06','#ffbd1d','#ffdc5a','#f09805','#b15b00','#6a340a']
const orange=['#802308','#fc6a16','#ff9347','#eb480f','#991d05','#501707']
const blue=['#11263d','#216799','#54abd5','#1b659f','#103360','#121e32']

function gradient(c,x,y,w,h,colors){
  const g=c.createLinearGradient(x,y,x+w,y+h)
  colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color))
  return g
}

// Dimensions in tool-local space, with the business end pointing up.
function workshop(c){
  function paint(fill,x,w,y=0,h=0){
    return Array.isArray(fill)?gradient(c,x,y,w,h,fill):fill
  }
  function rect(x,y,w,h,fill,r=0){
    c.fillStyle=paint(fill,x,w)
    c.beginPath();c.roundRect(x,y,w,h,r);c.fill()
  }
  function path(d,fill,x,w){
    c.fillStyle=paint(fill,x,w);c.fill(new Path2D(d))
  }
  function line(d,width,fill){
    c.lineWidth=width;c.strokeStyle=fill;c.lineJoin='round';c.stroke(new Path2D(d))
  }
  function oval(x,y,rx,ry,fill){
    c.fillStyle=paint(fill,x-rx,2*rx,y-ry,2*ry)
    c.beginPath();c.ellipse(x,y,rx,ry,0,0,2*Math.PI);c.fill()
  }
  function bolt(x,y,r=10){
    oval(x,y+2,r+3,r+3,'#0c0c0daa')
    oval(x,y,r,r,steel)
    oval(x,y,r*.52,r*.52,'#222122')
    line(`M${x-r*.66} ${y+r*.28}l${r*1.32} ${-r*.56}`,2,'#070709')
  }
  function stamp(x,y,text,size,fill='#f6eacd'){
    c.fillStyle=fill;c.textAlign='center';c.font=`900 ${size}px Arial`
    c.fillText(text,x,y)
  }
  function collar(x,y,w,h,fill){
    rect(x-w/2,y,w,h,fill,4)
    rect(x-w/2+3,y+1,w-6,2,'#fff6d275')
    rect(x-w/2+3,y+h-4,w-6,4,'#100a075e')
  }
  return {c,path,line,rect,oval,bolt,stamp,collar}
}

function gas({c,rect,path,oval,collar,stamp,bolt}){
  // Bent burner tube and heat-discoloured stainless shroud.
  path('M116 94Q195 109 192 207H152Q157 148 101 127Z',steel,113,80)
  c.save();c.rotate(-.92)
  collar(0,71,47,106,steel)
  collar(0,115,56,27,brass)
  collar(0,3,77,114,steel)
  rect(-38,3,76,78,gradient(c,0,3,0,78,['#151317ed','#331d35a8','#2f4c8260','#c37b2400']))
  oval(0,4,38,5,steel);oval(0,3,33,3,'#131211')
  for(let x=-30;x<=30;x+=15)rect(x-4,81,9,20,'#171518',4)
  collar(0,106,82,9,steel);c.restore()
  collar(172,175,63,70,brass)
  for(let y=178;y<211;y+=8)collar(172,y,68,6,brass)
  // Replaceable propane cylinder with rolled bottom seam.
  path('M49 776V507Q49 454 124 433V398H220V433Q295 454 295 507V776Q295 803 268 803H76Q49 803 49 776Z',blue,49,246)
  rect(50,504,244,193,'#0c1e33a6')
  rect(50,499,244,8,steel);rect(50,694,244,8,steel)
  stamp(170,554,'PROPANE',36)
  c.save();c.translate(169,617);c.rotate(.785)
  rect(-34,-34,68,68,'#eadbc4');rect(-29,-29,58,58,'#bd2914');c.restore()
  path('M158 630Q141 618 159 595L161 607Q172 599 167 588Q198 615 178 630Q181 620 169 612Q169 623 158 630','#fff7df')
  stamp(170,645,'2',13)
  for(let j=0;j<4;j++)rect(108,711+7*j,116-j*6,3,'#eee6cf99')
  collar(172,769,254,19,blue)
  collar(172,402,132,34,brass)
  for(let x=113;x<236;x+=6)rect(x,409,3,21,'#27140877')
  collar(172,211,92,87,iron)
  rect(54,281,134,90,rubber,18);rect(47,292,47,65,red,12)
  rect(95,235,154,172,rubber,27)
  path('M107 266L126 245H229L239 262V361L221 389H111Z',iron,96,144)
  bolt(135,268);bolt(207,364)
  oval(174,312,39,39,rubber);oval(174,308,32,32,red)
  rect(170,280,7,23,'#f1dfbd',3)
  stamp(217,312,'+',17);stamp(131,312,'−',17)
}

function hammer({c,rect,path,line,oval,collar,stamp},heavy){
  const r=seeded(34)
  if(heavy){
    path('M-47 0H47Q31 307 54 675L61 915Q60 945 0 945Q-60 945 -61 915L-54 675Q-31 307 -47 0',
      ['#683416','#d89042','#f8c575','#d4a15f','#965224','#572b15'],-54,108)
    for(let i=0;i<175;i++){
      const x=r()*74-37,y=91+r()*684
      line(`M${x} ${y}q${r()*12-6} 58 ${r()*8-4} 147`,1+r()*2,r()>.5?'#39150630':'#fff6b73d')
    }
    collar(0,65,124,192,rubber)
    for(let y=98;y<244;y+=26)collar(0,y,130,19,iron)
    collar(0,239,126,25,yellow)
    collar(0,647,114,273,rubber);collar(0,904,132,37,yellow)
  }else{
    path('M-58 52H58Q25 163 48 279H-48Q-25 163 -58 52',steel,-52,104)
    collar(0,211,111,395,blue)
    collar(0,199,123,34,blue);collar(0,578,129,39,blue)
    for(let y=252;y<565;y+=26)collar(0,y,112,16,rubber)
  }
  // A forged octagonal head, viewed across the eye and the near striking face.
  c.save()
  if(!heavy)c.scale(.79,.86)
  path('M-212 -53L-175 -91L-42 -107L62 -101L180 -76L213 -46L216 50L177 82L36 94L-52 88L-195 53Z',iron,-212,428)
  path('M-207 -49L-172 -90L-41 -106L62 -100L180 -75L157 -37L43 -53L-65 -58Z',steel,-207,394)
  path('M-204 -50L-61 -60L45 -55L163 -38V53L51 72L-62 65L-204 40Z',
    gradient(c,0,-58,0,130,heavy?['#78766f','#48484b','#34363b','#1f2024']:['#457497','#274869','#10243b']))
  line('M-201 -49L-60 -59L47 -54L156 -37',3,'#ffedcd9c')
  path('M-213 -51L-180 -85L-157 -86L-186 -52V43L-161 60L-186 56L-215 32Z',steel,-216,58)
  path('M149 -42L177 -76L213 -48L227 -23V38L206 70L177 82L147 51Z',steel,147,78)
  path('M170 -35L189 -54L211 -40L222 -18V34L207 60L184 67L169 44Z',
    gradient(c,175,-48,42,104,['#aaa8a0','#7d7b76','#44474f','#202229']))
  oval(1,-79,54,18,'#1b1714');oval(1,-79,47,13,heavy?brass:iron)
  rect(-38,-83,77,6,'#272321',2)
  for(let i=0;i<165;i++){
    const x=(i%2?174:-211)+r()*28
    rect(x,-32+r()*66,1+r()*7,1+r()*4,r()>.6?'#fff4de80':'#231f1c70')
  }
  stamp(0,16,heavy?'4 KG':'1.4 KG',36,'#100f13')
  stamp(-1,14,heavy?'4 KG':'1.4 KG',36,'#d3cbb8b3')
  c.restore()
}

function cutter({c,rect,path,collar,bolt,oval,stamp}){
  for(const x of [43,79,115]){
    collar(x,83,28,348,steel)
    collar(x,104,35,28,brass);collar(x,391,37,33,brass)
  }
  collar(79,225,121,27,brass);bolt(79,237,7)
  c.save();c.rotate(-.69)
  path('M-20 0H20L30 72H-30Z',copper,-24,48)
  collar(0,40,60,36,copper);collar(0,63,95,49,brass)
  collar(0,102,111,75,brass);oval(0,167,55,21,brass)
  collar(0,2,42,7,copper);c.restore()
  collar(79,411,149,129,brass)
  collar(79,526,171,53,brass)
  for(let x=1;x<162;x+=7)rect(x,534,3,37,'#3a210c70')
  collar(79,578,139,206,rubber)
  for(let x=19;x<145;x+=16)rect(x,581,6,195,'#afaa9580',2)
  collar(79,765,156,95,brass)
  for(const side of [-1,1]){
    const x=79+side*40
    collar(x,855,56,63,brass)
    collar(x,908,41,71,side===1?red:['#0c3426','#4d9960','#133825'])
    const knob=79+side*92
    oval(knob,811,48,48,iron)
    oval(knob,808,38,38,side===1?red:['#619f6a','#0d5030'])
    bolt(knob,807,13)
    stamp(knob,792,side===1?'FUEL':'O₂',13)
  }
  collar(164,462,55,60,steel)
  path('M89 444H152L179 467L218 647V730H191L157 496H89Z',steel,100,111)
  bolt(125,472,17)
  oval(16,467,46,46,iron);oval(16,464,37,37,brass);bolt(16,464,13)
}

function bit({path,line}){
  path('M-57 0H57L32 98L29 294H-29L-32 98Z',steel,-40,80)
  path('M-57 0H57L43 34H-44Z',iron,-57,114)
  line('M-57 2H57',5,'#deddd2')
  path('M-32 98L-14 74H14L32 98L28 288H-28Z',iron,-31,62)
}

function breaker({c,rect,path,line,collar,bolt,stamp}){
  // Side grip, spring-loaded chuck, gearbox, motor and suspended rear grip.
  rect(-357,392,336,62,iron,17)
  rect(-353,373,226,98,gradient(c,0,373,0,98,rubber),32)
  rect(-374,363,37,118,rubber,14)
  rect(-159,348,32,151,iron,12)
  for(let x=-324;x<-160;x+=19)rect(x,376,8,91,'#04050880',4)
  collar(0,221,113,137,rubber)
  for(let y=221;y<316;y+=19)collar(0,y,116+(y-221)*.49,15,iron)
  collar(0,319,163,56,iron);collar(0,332,165,15,yellow)
  collar(0,373,191,172,iron)
  collar(0,390,212,69,steel);bolt(-74,425,14);bolt(66,425,14)
  for(let y=468;y<521;y+=17)collar(0,y,204,11,iron)
  const handle='M-103 841L-103 979Q-103 1008 -70 1008H94Q124 1008 124 978V810'
  line(handle,83,rubber);line(handle,62,iron[1]);line(handle,51,rubber[2])
  rect(74,881,53,77,red,11)
  path('M-93 511H101L147 566L169 774L138 890H-127L-169 817L-154 588Z',yellow,-166,334)
  collar(0,533,230,33,iron)
  path('M-124 605L-78 575H95L133 608L145 744H-139Z',iron,-141,286)
  for(let y=602;y<725;y+=23){
    rect(-85,y,172,15,'#a9a3917d',5)
    rect(-85,y-3,172,14,'#090c0e',5)
  }
  for(const x of [-112,112]){
    bolt(x,616);bolt(x,721);bolt(x,833,12)
  }
  rect(-91,771,182,71,rubber,6);stamp(0,808,'SDS MAX',29);stamp(0,830,'1500 W    •    17 J',14)
  collar(0,864,279,31,iron)
}

// The blade rotates under the stationary shoe and belt cover.
function blade({c,oval,path,rect}){
  for(let i=0;i<30;i++){
    c.rotate(Math.PI/15)
    path('M-25 -228L4 -251H15L18 -228Z','#b8b5a7')
    rect(4,-254,13,22,iron)
    rect(10,-254,7,21,'#ffe5a7')
    if(i%5===0){
      rect(-5,-231,7,49,'#292b2e',3)
      oval(-2,-184,7,7,'#292b2e')
    }
  }
  for(let i=0;i<6;i++){
    c.rotate(Math.PI/3)
    oval(0,-144,24,24,steel);oval(0,-144,20,20,'#222227')
  }
}

function saw({c,rect,oval,path,line,bolt,stamp,collar}){
  c.save();c.scale(.74,1)
  path('M-58 -280A286 286 0 0 1 58 280L28 170L-39 -164Z',iron,-59,345)
  path('M-48 -271A275 275 0 0 1 57 269L39 178L-34 -183Z',orange,-48,318)
  line('M-42 -260A264 264 0 0 1 62 257',6,'#ffc794')
  line('M-25 -203A206 206 0 0 1 60 197',9,'#732105')
  for(let i=0;i<6;i++){
    c.rotate(-.21)
    path('M213 2L251 -5V23L213 30Z','#ffe4a0')
  }
  c.restore()
  // Offset drive, tensioner, engine shroud and front loop handle.
  path('M-56 0Q-51 -77 34 -57L173 33L247 406L-41 401Z',iron,-52,281)
  path('M-23 3L46 -23L148 49L204 346H54Z',steel,-46,266)
  path('M47 53L119 78L165 309H96Z',iron,56,109)
  oval(1,1,65,77,iron);oval(1,1,48,58,steel);bolt(0,0,28)
  bolt(84,50);bolt(136,245,14);bolt(124,191,14)
  const rear='M23 597V784Q23 819 54 819H212Q249 819 249 784V615'
  line(rear,76,'#141415');line(rear,54,'#4c4840')
  rect(172,694,65,70,red,11)
  rect(-61,348,384,330,iron,57)
  rect(-45,313,362,287,orange,53)
  collar(126,579,373,93,steel)
  rect(-10,388,273,172,rubber,25)
  for(let i=0;i<7;i++)rect(10,404+20*i,228,10,iron,5)
  rect(28,455,195,62,'#111417',5);stamp(126,496,'RESCUE',36)
  for(const x of [-26,293]){
    bolt(x,410);bolt(x,557);bolt(x,626)
  }
  const grip='M-35 564Q-143 554 -141 480L-134 320Q-128 273 -58 273H229Q325 273 327 370V462'
  line(grip,70,'#100e0e');line(grip,60,'#595650');line(grip,49,'#262629')
  rect(-70,230,295,85,gradient(c,0,230,0,85,rubber),20)
  for(let x=-55;x<215;x+=14)rect(x,234,5,75,'#0d0c0d88',2)
}

function sprayer({c,rect,path,line,oval,collar,bolt,stamp}){
  // Adjustable jet nozzle, lance and quick-release coupling.
  collar(0,5,73,98,brass)
  collar(0,16,104,64,rubber)
  for(let x=-42;x<=42;x+=12)rect(x-3,19,6,57,'#090c0f99',3)
  collar(0,61,108,15,blue)
  oval(0,5,36,6,steel);oval(0,4,25,4,'#101621')
  collar(0,99,43,166,steel)
  collar(0,108,53,17,brass)
  collar(0,229,84,76,brass)
  for(let y=237;y<271;y+=10)collar(0,y,92,7,brass)
  // Hose ferrule, trigger guard and pistol grip.
  collar(0,782,81,181,rubber)
  collar(0,786,114,89,brass)
  for(let y=818;y<865;y+=13)collar(0,y,119,9,steel)
  const guard='M-74 446Q-149 450 -149 507V669Q-149 719 -50 719'
  line(guard,39,'#111824');line(guard,24,'#515c61')
  path('M-93 475H-38L-75 627L-104 632Z',yellow,-104,66)
  collar(0,474,135,331,rubber)
  for(let y=532;y<775;y+=27)collar(0,y,141,14,iron)
  collar(0,763,171,45,blue)
  rect(-117,284,234,231,blue,49)
  collar(0,285,162,32,iron);collar(0,494,179,30,iron)
  for(const x of [-88,88]){
    bolt(x,324,9);bolt(x,473,9)
  }
  // Enamel pressure dial with a red overpressure sector.
  oval(0,397,86,86,rubber);oval(0,391,80,80,steel);oval(0,391,68,68,'#e1ebe1')
  c.save();c.translate(0,391);c.rotate(-2.25)
  for(let i=0;i<=18;i++){
    rect(-2,-63,4,i%3?8:16,i<15?'#143049':'#c12f14')
    c.rotate(.25)
  }
  c.restore()
  stamp(0,433,'BAR',18,'#143049')
  path('M-14 403L28 347L-2 412Z','#c42c12');bolt(0,391,8)
  path('M-23 367Q-9 354 0 337Q9 354 23 367Q0 376 -23 367','#ffffff70')
}

const enamel=['#082529','#167472','#4fb9aa','#197a78','#0b474d','#06202a']
const flux=['#057e80','#49fbe0','#eaffff','#6bfff4','#0fb9b9']

function winch({c,rect,path,line,oval,collar,bolt}){
  // Rubber overmould, trigger and removable power pack.
  collar(0,455,159,340,rubber)
  for(let y=556;y<779;y+=26)collar(0,y,164,14,iron)
  rect(-109,564,57,106,orange,13)
  collar(0,762,192,40,enamel)
  rect(-108,792,216,66,rubber,17)
  collar(0,800,220,18,yellow)
  for(let x=-78;x<=78;x+=26)rect(x-7,826,14,21,'#090b0d',4)

  // Paired pole shoes, field windings and the cable fairlead inside the U.
  const yoke='M-89 10V98Q-89 180 0 180Q89 180 89 98V10'
  line(yoke,81,'#12171a');line(yoke,70,'#4d5b5c');line(yoke,49,'#163639')
  line(yoke,22,'#00bfb5');line(yoke,9,'#abffef')
  collar(0,0,28,174,steel)
  for(let y=6;y<151;y+=12)line(`M-14 ${y}l28 -9`,4,'#21282c')
  collar(0,99,49,56,iron);collar(0,112,56,24,brass)
  for(const x of [-89,89]){
    collar(x,8,78,120,iron)
    for(let y=52;y<127;y+=13)collar(x,y,91,12,brass)
    collar(x,29,96,25,enamel);collar(x,2,88,31,steel)
    oval(x,3,44,12,iron);oval(x,2,36,8,flux)
    rect(x-45,16,90,11,flux,3)
    collar(x,128,90,18,steel)
  }
  // Cast gearbox and striped guard across the throat.
  c.translate(0,21)
  path('M-144 306L-139 199L-109 162H109L147 205V414L91 555H-91L-155 441Z',enamel,-155,302)
  collar(0,166,284,60,iron)
  rect(-109,175,218,37,yellow,4)
  for(let x=-107;x<78;x+=44)path(`M${x} 212l20 -37h22l-20 37Z`,'#191c1e')
  for(const x of [-125,125])bolt(x,194,9)
  collar(0,541,213,38,iron)

  // The near flange is offset to expose the steel rope on the drum.
  c.translate(0,20)
  oval(-66,377,146,166,rubber);oval(-61,373,145,164,steel)
  oval(-57,373,141,160,iron)
  const rope=gradient(c,0,232,0,278,['#393338','#989a94','#f4edd8','#868c90','#393b41','#15171a','#595354'])
  for(let x=-55;x<=15;x+=14){
    oval(x,373,125,141,'#11171b');oval(x+3,372,124,139,rope)
    c.save();c.setLineDash([4,7])
    line(`M${x+3} 234a123 138 0 0 0 0 276`,6,'#151b235e');c.restore()
  }
  oval(20,377,159,175,rubber);oval(25,370,158,174,steel)
  oval(28,370,151,167,enamel);oval(28,370,133,148,iron)
  oval(28,370,123,137,'#0a1014')
  for(let i=0;i<8;i++){
    const a=(i+.5)*Math.PI/4
    bolt(28+142*Math.cos(a),370+157*Math.sin(a),7)
  }
}

function windingWheel({c,path,oval,bolt,rect}){
  oval(0,0,125,125,iron);oval(0,0,119,119,'#0c181a')
  for(let i=0;i<3;i++){
    c.rotate(2*Math.PI/3)
    path('M-38 -32L-34 -98Q-9 -110 40 -94L22 -23Z',steel,-38,78)
    path('M-22 -37L-17 -90L24 -87L11 -33Z',iron,-22,46)
    rect(-11,-89,21,31,i?brass:flux,5)
    bolt(-3,-73,6)
  }
  oval(0,0,58,58,rubber);oval(0,0,50,50,brass)
  path('M-34 -19L0 -39L34 -19V19L0 39L-34 19Z',steel,-34,68)
  bolt(0,0,23)
}

function hook({c,path,line,collar,bolt}){
  // Forged open hook with a spring gate and swaged swivel.
  line('M-45 -90L7 -35',14,'#13161a');line('M-45 -90L7 -35',8,'#dfa544')
  const forging='M-20 -14Q-23 -49 14 -65C62 -90 34 -137 -2 -126Q-29 -119 -42 -80L-58 -88C-61 -174 62 -188 76 -107Q85 -58 35 -31L20 -13Z'
  line(forging,8,'#171a1d')
  path(forging,gradient(c,-44,-159,93,147,['#787f85','#fffbe7','#aaaeb0','#353941','#90969b','#efe3c4']))
  line('M-47 -105C-25 -182 72 -155 63 -95Q62 -68 25 -49',5,'#fffbe99e')
  bolt(5,-40,9)
  collar(0,-27,58,32,brass);collar(0,-5,45,33,steel)
}

function boot({rect,path,line,oval}){
  const leather=['#301e16','#ac713f','#c59057','#794729','#341e17']
  // Trouser leg and reflective tape behind the padded ankle.
  path('M-121 384H126L231 1240H-238Z',['#10151c','#34404e','#222832','#11151a'],-195,398)
  path('M-134 556L150 602L-94 620L-154 734L-61 639L161 732L-148 705Z','#0a101956')
  path('M-170 752L175 715L187 812L-184 850Z',yellow,-180,361)
  path('M-175 774L178 737L184 790L-180 828Z',steel,-180,361)
  path('M-135 95Q-123 0 -8 0Q119 0 134 95L124 403H-128Z',rubber,-135,270)
  for(let y=98;y<352;y+=37)rect(-140,y,280,24,iron,7)
  path('M-124 116Q-112 23 0 23Q110 23 123 116L114 360L147 470Q0 547 -144 470L-112 360Z',leather,-126,255)
  path('M-124 127Q-121 17 0 17Q118 17 124 127Q0 94 -124 127',iron,-122,245)
  line('M-122 129Q0 97 122 129',7,'#dca64b')
  path('M-53 163Q0 140 53 163L79 433H-79Z',rubber,-65,130)
  for(let y=182;y<391;y+=49){
    for(const x of [-69,69])oval(x,y,14,14,brass)
    const lace=`M-69 ${y}l138 49M69 ${y}l-138 49`
    line(lace,15,'#201711');line(lace,7,'#d19b56')
  }
  rect(-156,427,312,98,rubber,37)
  line('M-139 477Q0 511 139 477',6,'#b27d39')
}

function glove({c,rect,path,line}){
  const hide=['#43291c','#b07843','#976035','#533524','#2a1c16']
  path('M-3 61L164 -2L317 388H-50Z',iron,0,252)
  path('M-42 78L178 10L213 126L-17 176Z',rubber,-30,220)
  line('M-20 149L202 98',7,'#b27d39')
  path('M-59 -73Q0 -153 104 -112Q157 -90 163 -32L187 49L144 104L44 137L-60 115Z',hide,-66,250)
  for(let i=0;i<4;i++){
    c.save();c.translate(-77+i*3,-81+i*50);c.rotate(-.15)
    rect(-4,0,130-i*8,61,'#231a17',23)
    rect(-4,0,125-i*8,53,gradient(c,0,0,0,54,hide),23)
    rect(48,6,54-i*7,41,rubber,16)
    line('M10 16Q18 5 37 8',3,'#efca8d8a')
    c.restore()
  }
  path('M159 13Q120 29 73 -16L-14 -72Q-58 -115 -18 -132Q17 -143 54 -111L146 -74Z',gradient(c,71,-117,-3,125,hide))
  path('M-24 -122Q0 -147 45 -112L26 -68Q-60 -100 -24 -122',rubber,-40,89)
  c.setLineDash([6,5]);line('M40 -65L106 -19Q128 -8 141 -22',3,'#ffda97')
}

// Cache each moving part separately. Stamp a little dirt and surface wear
// onto its opaque pixels once, so marks follow the tool as it moves.
function part(draw,x,y,w,h){
  const c=canvas(w,h),r=seeded(83+w)
  c.save();c.translate(-x,-y);draw(workshop(c));c.restore()
  c.globalCompositeOperation='source-atop'
  for(let i=0;i<w*h/75;i++){
    c.fillStyle=r()<.65?'#1b100b48':'#fff2d241'
    c.fillRect(r()*w,r()*h,r()>.96?14*r():1+3*r(),1+3*r())
  }
  return ctx=>ctx.drawImage(c.canvas,x,y)
}
const bodies=[
  part(gas,-46,-45,350,858),
  part(p=>hammer(p,true),-237,-117,474,1072),
  part(cutter,-85,-32,315,1021),
  part(breaker,-387,203,570,856),
  part(saw,-188,-294,566,1160),
  part(sprayer,-176,-6,302,976),
  part(winch,-219,-14,409,879),
]
const rotor=part(windingWheel,-128,-128,256,256)
const swivel=part(hook,-67,-170,152,202)
const club=part(p=>hammer(p,false),-195,-100,390,725)
const chisel=part(bit,-63,-6,126,306)
const plate=part(({oval})=>{
  oval(0,0,232,232,steel)
  oval(0,0,208,208,'#5358624d')
},-234,-234,468,468)
const disc=part(blade,-258,-258,516,516)
const hand=part(glove,-97,-148,420,544)
// Continue the cuff past the bottom of the frame when the arm extends.
const sleeve=part(({path})=>path('M-48 379H313L465 930H-127Z',iron,0,252),-130,375,600,560)
const foot=part(boot,-241,-4,482,1250)

function reel(c,angle,load){
  if(!load)swivel(c)
  c.save()
  c.translate(28,411);c.scale(.9,1)
  c.save();c.rotate(angle);rotor(c);c.restore()
  // Segmented load meter on the stationary rim, with amber overload sector.
  c.rotate(-2.32)
  c.lineWidth=10
  for(let i=0;i<15;i++){
    c.strokeStyle=i<=load*14?(i<12?'#68ffea':'#ffb92c'):'#184542'
    c.beginPath();c.arc(0,0,111,-1.7,-1.44);c.stroke()
    c.rotate(.33)
  }
  c.restore()
  c.save();c.globalCompositeOperation='lighter'
  c.globalAlpha=.46+load*(.46+.08*Math.sin(angle*5))
  for(const x of [-89,89]){
    const r=78+load*58,g=c.createRadialGradient(x,9,0,x,9,r)
    g.addColorStop(0,'#43ffe4');g.addColorStop(.43,'#06deb68a');g.addColorStop(1,'#00ddcc00')
    c.fillStyle=g;c.fillRect(x-r,9-r,2*r,2*r)
  }
  c.restore()
}

function tool(c,index,heavy=true,motion=0,speed=0){
  if(index===3){
    c.save();c.translate(0,motion);chisel(c);c.restore()
  }else if(index===4){
    // Keep the steel reflection steady as the teeth and relief slots turn.
    c.save();c.scale(.74,1);plate(c);c.rotate(motion)
    if(speed>.15){
      c.save();c.globalAlpha=.31*speed;c.rotate(-.07);disc(c);c.rotate(.14);disc(c);c.restore()
      c.globalAlpha=1-.5*speed
    }
    disc(c);c.restore()
  }
  const body=index===1&&!heavy?club:bodies[index]
  body(c)
  if(index===6)reel(c,motion,speed)
}

export function art(index){
  const c=canvas(216,216)
  const [x,y,s,a]=[[31,20,.244,-.43],[65,50,.197,-.6],[35,24,.218,-.65],
    [53,26,.194,-.66],[56,64,.188,-.61],[29,19,.249,-.72],[46,47,.237,-.78]][index]
  c.translate(x,y);c.rotate(a);c.scale(s,s)
  tool(c,index)
  return c.canvas.toDataURL()
}

function flame(c,t,cut){
  c.save();c.rotate(cut?-.69:-.92)
  const h=(cut?163:142)+9*Math.sin(t*41)+6*Math.sin(t*68)
  const r=cut?18:31,bend=Math.sin(t*34)*(cut?2:11)
  c.globalCompositeOperation='lighter'
  const light=c.createRadialGradient(0,-32,0,0,-32,82)
  light.addColorStop(0,'#3ac7ff94');light.addColorStop(1,'#065bff00')
  c.fillStyle=light;c.fillRect(-82,-114,164,164)
  c.fillStyle=gradient(c,0,2,0,-h,['#309bffd9','#49deffcc',cut?'#c6faff99':'#4b8fff60',cut?'#50aaff00':'#ffb34900'])
  c.beginPath();c.moveTo(-r,2)
  c.bezierCurveTo(-r,-h*.52,bend-r*.5,-h*.72,bend,-h)
  c.bezierCurveTo(bend+r*.72,-h*.73,r,-h*.38,r,2);c.fill()
  for(let j=cut?-1:0;j<=(cut?1:0);j++){
    const x=j*10,w=cut?5:19
    c.fillStyle=gradient(c,0,0,0,-h*.6,['#64caffba','#f2ffffec','#befaff00'])
    c.beginPath();c.moveTo(x-w,1);c.lineTo(x+bend*.2,-h*(j?.32:.6));c.lineTo(x+w,1);c.fill()
  }
  c.restore()
}

const ease=x=>x<0?0:x>1?1:x*x*(3-2*x)

// A short taper traces the arc skipped between the held pose and contact.
function swingTrail(c,swing){
  c.save()
  c.globalAlpha=ease((swing-.76)/.19)
  c.fillStyle=gradient(c,190,0,645,0,['#fff4ce96','#ffedc533','#fff3ca00'])
  c.fill(new Path2D('M174 231Q412 -82 849 162Q418 -43 174 255Z M320 224Q525 56 816 209Q518 82 320 235Z'))
  c.restore()
}

function chargedHammer(c,time,heavy,charge,swing,reach){
  // Release is already contact. The first 20 ms stay planted, then the
  // wrist bounces once before the weight pulls the head down and back.
  const lift=ease(charge)*(1-reach)
  const tension=ease((lift-.75)*4)*Math.sin(time*42)
  const bounce=ease((.95-swing)/.16)*ease((swing-.52)/.27)
  const settle=ease(swing/.18)*ease((.43-swing)/.25)
  const s=(heavy?1:1.16)*(1+.08*lift-.07*reach)
  if(swing>.76)swingTrail(c,swing)
  c.translate(562-(heavy?7:68)*reach+24*bounce,979-110*lift-(heavy?339:402)*reach+74*bounce+31*settle)
  c.rotate(-.32+.41*lift+.009*tension-.31*reach+.14*bounce-.05*settle)
  c.scale(s,s)
  c.save()
  c.translate(0,(heavy?-553:-403)-48*lift)
  tool(c,1,heavy)
  c.restore()
  c.rotate(.79*reach-.08*lift)
  if(lift||reach||settle)sleeve(c)
  hand(c)
}

export function held(canvasEl){
  const c=canvasEl.getContext('2d')
  let previous=-1,lastTool=-1,using=false,heavy=true,started=0,stroke=-Infinity,rotation=0,speed=0
  let moving=false,directed=false
  return (time,index,active,heavyHammer=true,action=null)=>{
    active=Boolean(active)
    const {charge=0,swing=0,kick=0,hurt=0}=action??{}
    const motionNow=Boolean(charge||swing||kick||hurt)
    const dt=time-previous,changed=lastTool!==index||heavy!==heavyHammer||dt<0||directed!==Boolean(action)
    // An input edge or the last recovery frame can arrive with a frozen clock.
    if(!motionNow&&!moving&&!changed&&using===active&&dt<(active?1/70:1/35))return
    if(changed||active&&!using)started=time
    if(changed){speed=rotation=0;stroke=-Infinity}
    // Pin the fairlead at (79vw,58vh) across both HUD aspect ratios.
    if(canvasEl.style&&lastTool!==index&&(index===6||lastTool===6)){
      const style=canvasEl.style
      style.width=index===6?'39.6vh':''
      style.left=index===6?'calc(79% - 13.2vh)':''
      style.bottom=index===6?'-2vh':''
    }
    previous=time;lastTool=index;using=active;heavy=heavyHammer
    const strike=index===1?ease(swing/.95):0,extend=ease(kick/.9)
    const reach=Math.max(strike,extend)
    // The HUD anchors this canvas near 80vw. Bring the striking face or
    // boot toward the sight without clipping it at the left canvas edge.
    if(canvasEl.style&&(reach||moving)){
      canvasEl.style.translate=reach?`calc(${-30*reach}vw + ${29*reach}%) ${-7*reach}vh`:''
    }
    moving=motionNow;directed=Boolean(action)
    c.clearRect(0,0,canvasEl.width,canvasEl.height)
    c.save();c.scale(canvasEl.width/900,canvasEl.height/1250)
    const sway=index===6?0:6*(1-reach)
    c.translate(Math.sin(time*1.35)*sway,Math.sin(time*2.2)*sway)
    c.save()
    const flinch=index===6&&active?0:ease(hurt)*(1-reach)
    c.translate(55*flinch,1170*extend+140*flinch)
    c.rotate(.13*flinch)
    const age=time-started
    if(index===1&&action){
      chargedHammer(c,time,heavy,charge,swing,strike)
    }else if(index===1){
      // Wind up, strike, rebound, recover. Pivot at the glove, not the head.
      if(active)stroke=time-age%.68
      const phase=Math.min(.68,time-stroke)
      const lift=ease(phase/.145)-ease((phase-.145)/.095)
      const hit=ease((phase-.145)/.095)-ease((phase-.25)/.34)
      const rebound=ease((phase-.25)/.08)-ease((phase-.33)/.12)
      const s=(heavy?1:1.16)*(1-.15*hit)
      c.translate(562,979-85*lift-48*hit)
      c.rotate(-.32+.26*lift-.58*hit+.12*rebound)
      c.scale(s,s)
      c.save();c.translate(0,heavy?-553:-403);tool(c,index,heavy);c.restore()
      c.rotate(.54*hit)
      hand(c)
    }else if(index===6){
      // Brace the wrist around the fixed nose as the motor takes up slack.
      const load=active ? .1+.9*ease(charge) : 0
      if(active)rotation+=Math.min(.1,Math.max(0,dt))*(13-9*load)
      const aspect=Math.min(1,globalThis.innerWidth/globalThis.innerHeight||1)
      const s=.6+.52*aspect
      const a=-.51*aspect+.012*Math.sin(time*2)+load*(.085+.009*Math.sin(age*91))
      c.translate(300,250);c.rotate(a);c.scale(s,s)
      tool(c,index,heavy,rotation,load)
      c.translate(0,710);c.rotate(.12-a)
      sleeve(c);hand(c)
    }else{
      const [x,y,s,a]=[[251,362,1.04,-.24],null,[220,378,1.08,-.41],
        [217,331,1.12,-.53],[302,546,1.01,-.412],[155,383,.94,-.81]][index]
      let motion=0
      if(active&&index===5){
        const recoil=14+22*Math.exp(-age*18)
        c.translate(recoil+2*Math.cos(age*97),recoil+3*Math.sin(age*81))
      }else if(active)c.translate(-18,-23)
      if(index===3&&active){
        motion=-18*Math.sin(age*2*Math.PI*22)
        c.translate(3*Math.cos(age*117),-motion*.25)
      }else if(index===4){
        const step=Math.min(.1,Math.max(0,dt))
        speed+=(Number(active)-speed)*(1-Math.exp(-step*(active?11:7)))
        rotation+=step*speed*24
        motion=rotation
        c.translate(speed*3*Math.cos(time*109),speed*3*Math.sin(time*94))
      }
      c.translate(x,y);c.rotate(a);c.scale(s,s)
      tool(c,index,heavy,motion,speed)
      if(index===5){
        c.translate(0,665);c.rotate(.92)
        sleeve(c);hand(c)
      }else if(index===0||index===2){
        if(active)flame(c,time,index===2)
        if(index===0){c.translate(171,696);c.scale(1.28,1.28)}
        else c.translate(82,682)
        hand(c)
      }
    }
    c.restore()
    if(extend){
      c.translate(398-216*extend,1260-1070*extend)
      c.rotate(-.48+.23*extend)
      const size=1.27-.27*extend
      c.scale(size,size);foot(c)
    }
    c.restore()
  }
}

// Contact effects are projected by the scene. Keep the overlay transparent.
export function stream(layer,hand){
  function resize(){
    layer.width=innerWidth;layer.height=innerHeight
  }
  function draw(tool,active,aim,time){}
  return {resize,draw}
}
