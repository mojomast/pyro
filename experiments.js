// Coordinates are grid cells, distances and times are deliberately abstract.
export const presets=[
  {
    name:'Woodland clearing',
    description:'Try heat on the center pile. Which side reaches the stone ring first?',
    build(put){
      for(let x=-6;x<=6;x++)for(let z=-5;z<=5;z++){
        const d=Math.hypot(x*.84,z)
        if(d>=4.5&&d<5.45)put(x,z,'stone')
        else if(d<4.5){
          if(d<2.6){
            put(x,z,(x+z)%2?'bark':'pine')
            put(x,z,d<1.5?'twigs':z<0?'oak':'pine',1)
            if(d<1.5)put(x,z,x===0?'straw':'leaves',2)
          }else if((x*z+25)%5!==1)put(x,z,x<0?'leaves':z>0?'twigs':'bark')
        }
      }
      for(const side of [-1,1])for(let z=-2;z<=2;z++){
        put(side*8,z,side<0?'oak':'ice')
        if(Math.abs(z)<2)put(side*8,z,side<0?'pine':'snow',1)
      }
    }
  },
  {
    name:'Heat bridges',
    description:'Compare how copper, steel, ceramic and cork move heat between the ends of a row.',
    build(put){
      for(const [i,kind] of ['copper','steel','ceramic','cork'].entries()){
        const z=i*3-4
        for(let x=-6;x<=6;x++)put(x,z,x<-3?'charcoal':x>3?'beeswax':kind)
        put(0,z,'ice',1)
      }
    }
  },
  {
    name:'The pottery yard',
    description:'Try firing the clay. Compare a hot tile with one you cool down quickly.',
    build(put){
      for(let x=-6;x<=6;x++)for(let z=-3;z<=3;z++){
        if(Math.abs(x)<2)continue
        const rim=Math.abs(x)===2||Math.abs(x)===6||z===-3
        put(x,z,rim?'brick':'charcoal')
        if(rim||z<2)put(x,z,rim?'brick':x<0?'clay':'ceramic',1)
        if(z===-3)put(x,z,'glass',2)
      }
    }
  },
  {
    name:'Rain shadow',
    description:'Toggle rain and inspect the moisture under each cap. Remove a cap and compare.',
    build(put){
      for(const [i,kind] of ['cotton','wool','cork','steel'].entries()){
        const x=i*4-6
        for(let a=x-1;a<=x+1;a++)for(let z=-3;z<=3;z++){
          put(a,z,z<1?'cardboard':'paper')
          if(z<=0)put(a,z,kind,1)
        }
      }
    }
  },
  {
    name:'Ice falls',
    description:'Melt a frozen support and watch the upper layers settle. Try a different base.',
    build(put){
      for(let x=-6;x<=6;x++)for(let z=-3;z<=3;z++){
        const h=5-Math.floor(Math.hypot(x*.6,z))
        for(let y=0;y<h;y++)put(x,z,y===h-1?'snow':y===0&&Math.abs(x)>4?'sand':'ice',y)
        if(h>3)put(x,z,x===0?'copper':'stone',h)
      }
    }
  },
  {
    name:'Wind rose',
    description:'Start in the middle, then change the wind. Can you protect a single arm?',
    build(put){
      put(0,0,'paper')
      for(const [dx,dz] of [[1,0],[0,1],[-1,0],[0,-1]])for(let i=1;i<=6;i++){
        for(let j=i>1?-1:0;j<=(i>1?1:0);j++)put(dx*i+dz*j,dz*i+dx*j,i<5?'paper':'cardboard')
        if(i===6)put(dx*i,dz*i,'cotton',1)
      }
    }
  },
]

export function populate(sim,index){
  sim.clear()
  presets[index].build((x,z,kind,y=0)=>sim.place(x+10,y,z+7,kind))
}
