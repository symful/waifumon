'use strict'
const {brush,edge,white,gold}=require('./studio.cjs')
const {sin,cos,PI}=Math
// Pola dijahit pada sumbu dada. Detail lepas mengejar gerak dada dengan jeda.
function collar(c,m,o,fc){
 const {p,e,at,l,shape,line,fill,blossom,gem,grad}=brush(c)
 const {i,cloth,shade,trim}=m
 const {f,spin,swing}=o
 const pair=fn=>{for(const side of [-1,1])at(0,0,0,()=>fn(side),side,1)}
 const star=(x,y,k,a=0)=>at(x,y,a,()=>{
  p('M0 -13L3 -3L10 0L3 3L0 13L-3 3L-10 0L-3 -3Z',gold,edge,.55)
  e(0,0,2.2,2.7,white)
 },k)
 at(fc,0,0,()=>{
  if(i===1){
   p('M-105 121Q-105 88 -61 91Q16 141 79 87Q114 81 103 129L74 171L36 179L55 207L15 248Q-51 214 -97 166L-81 150Z','#c56232',edge,2)
   p('M-97 118Q8 173 86 97L67 137L92 127L51 168L-7 182L30 183L14 204L-87 145L-53 151Z','#7e3028')
   l('M-85 113Q0 167 83 101M-81 163Q-54 182 21 208L42 186M-73 172Q-40 194 17 217',gold,2)
   for(let k=0;k<7;k++)star(k*13-71,169+k*6,.38,.18)
   p('M-107 182L-83 189L110 371L103 421Z','#553326',edge,1.5)
   l('M-94 188L106 399 M-28 274L-5 253L22 282L3 302Z',gold,3)
  }else if(i===2){
   p('M-53 113L3 206L51 110L86 157L62 403L-52 404L-92 142Z','#48232c',edge,2)
   pair(s=>{
    p('M31 108L64 121L75 285L52 345L40 186L0 205Z','#a46320',edge,1.6)
    l('M43 117Q45 165 17 190M50 108L68 260L52 315',gold,3)
    for(let k=0;k<4;k++)blossom(52+k*1.8,151+k*32,8,5,gold,shade)
   })
   for(let n=0;n<3;n++)l('M-41 '+(104+n*5)+'q44 '+(40+n*7)+' 82 0',gold,2.5)
   gem(3,147,1.02,'#ce4927')
  }else if(i===3||i===16){
   p('M-71 128L61 117L11 351L-18 374Z',shade,edge,1.2)
   if(i===16)p('M-61 131L53 126L-7 296Z','#f8efd5',edge,2)
   pair(s=>{
    p('M-4 209L42 101L76 83Q123 92 139 143L85 138L69 188L91 169L8 285L4 331Z',cloth,edge,2)
    p('M68 84L116 96L143 137L104 121L73 158L88 111L58 129Z',trim,edge,1.5)
    l('M6 220L-2 388M9 234L35 171 M80 114L112 109',white,1.6)
    if(i===3){
     p('M-2 335L16 335L99 135L125 122L98 231L31 357L17 435L-1 424Z','#292439',edge,1.43)
     l('M104 146L70 247 M44 263L68 271L58 301L32 292Z','#cea683',3)
    }
   })
   if(i===16){
    p('M-56 122L43 126L23 156L0 159L14 225L-3 264L-21 217L-11 163Z','#bd4930',edge,1.72)
    l('M-55 126L-22 153L-11 138L20 153L32 132 M-11 200L4 229',gold,2)
    star(77,237,1.23)
   }else gem(4,259,.84,gold)
  }else if(i===4){
   p('M-127 133Q-47 63 74 102L152 165L109 146L92 171L57 169L-3 181L-108 174Z',shade,edge,1.9)
   pair(s=>{
    p('M1 167Q42 66 127 132Q154 181 162 253Q115 197 57 224L39 202L8 216Z',grad(0,120,70,199,shade,trim,cloth),edge,2.09)
    l('M4 173Q53 104 115 130 M8 202L39 191L61 212Q107 195 151 237',gold,2.5)
    for(let k=0;k<5;k++)star(47+18*k,174+13*sin(k*2),k===2?1.42:.62,.18)
    l('M4 189Q21 246 92 205 M0 198Q24 267 69 213',gold,1.6)
   })
   star(0,177,2.58,.2*swing)
   gem(0,175,1.21,'#b05692')
  }else if(i===7){
   p('M-76 154L61 145L71 432L-82 443Z','#6c4623',edge,1.61)
   pair(s=>{
    p('M-2 172Q19 95 91 107L141 140L160 204L131 196L110 217L85 205L67 226L42 210L0 230Z','#f1c555',edge,1.92)
    p('M30 191L59 120L55 160L98 136L78 182L117 162L129 199L90 187L68 208L49 187Z','#c57b37')
    l('M46 212L63 222L86 200L110 213L131 192L154 201M33 231L40 405',white,3)
    for(let k=0;k<4;k++)l('M-30 '+(244+k*36)+'l60 34',gold,3)
    for(let k=0;k<6;k++)blossom(k*17,178-8*k,18-k*1.4,7,k%2?'#fffbe1':'#ffdd84','#ec8429')
   })
  }else if(i===10){
   p('M-73 94Q-13 112 66 95L81 167L38 209L-38 205L-87 135Z',shade,edge,1.8)
   pair(s=>{
    p('M14 179L64 114Q123 84 143 168L103 147L79 225L49 203L6 253Z',cloth,edge,2)
    l('M47 204L76 218L98 148Q67 133 47 161Q44 177 59 172Q66 167 54 163M23 182L77 109',gold,2.94)
    for(let k=0;k<3;k++)l('M0 '+(265+k*38)+'q16 -22 37 -3q-15 23 -37 3',gold,2)
    blossom(69,149,16,9,trim,gold)
   })
   p('M-48 114L41 122L20 156L44 193L12 187L0 214L-23 182L-49 189L-27 151Z',white,edge,1.4)
   gem(1,148,1.27,'#d12431')
  }else if(i===13){
   pair(s=>{
    p('M0 167L59 92L69 137L129 91L95 181L145 174L65 216L9 246Z','#241730',edge,1.5)
    p('M0 167L54 108L56 144L90 131L40 179L12 198Z','#b33252',edge,1.2)
    p('M4 169Q48 140 114 191L73 191L60 222L25 189L43 277L9 250Z',cloth,edge,2.3)
    l('M8 170L49 178L73 195M4 177L23 222',trim,3.4)
   })
   gem(0,176,1.03,'#c15280')
  }else if(i===14){
   p('M-39 114L43 108L46 385L-45 382Z','#392037',edge,1.4)
   for(let k=0;k<6;k++)l('M-35 '+(153+k*43)+'h70',gold,18)
   pair(s=>{
    p('M22 97L46 97L65 128L125 146L157 241Q71 237 32 277L10 231Z',white,edge,2)
    l('M20 115L13 227L33 270Q77 229 151 236 M22 189L32 251Q78 225 145 229',gold,6)
   })
   p('M-56 82Q9 103 55 81L61 138Q6 159 -62 132Z',white,edge,1.45)
   l('M-57 89Q1 106 57 89 M-58 131Q16 154 58 132','#c6983c',5)
   gem(11,116,1.15,'#dd3347')
  }else if(i===9||i===12||i===11){
   for(let k=0;k<3;k++)at(0,148+k*27,.09*swing,()=>{
    p('M0 -14Q33 -2 51 32L25 26L9 43L-16 32L-29 38L-50 21Q-17 9 0 -14Z',trim,edge,1.27)
    p('M0 -4L8 33L19 18L43 26L14 5L20 12L-14 18L-7 6L-35 24Z',shade+'ab')
    l('M-39 23L-25 25L-9 21L9 37L28 20L44 27',i===12?gold:white,1.69)
   },i===11?.56:.93)
   if(i===9)blossom(-20,153,18,7,'#e2a8e3',gold)
   gem(1,147,1.18,trim)
  }else if(i===5){
   l('M-75 119Q-45 160 -7 156L-3 202L8 163Q42 168 74 118',white,4)
   for(let k=0;k<6;k++)blossom((k%2?1:-1)*(40+6*k),227+22*k,11,6,'#ffc58f',shade,k)
  }
 },1-.25*spin,1)
}
module.exports={collar}
