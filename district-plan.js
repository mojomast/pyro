// Blender consumes this list of local-space primitives. Neither the modeling
// recipes nor their intermediate geometry need to be shipped to the browser.
import {buildShell} from './district-buildings.js'
import {furnish} from './district-interiors.js'

const plans={}
for(const style of ['warehouse','office','garage','market','storage','service']){
  const parts=plans[style]=[]
  let current
  const api={
    part(info,draw){
      current={...info,primitives:[]}
      parts.push(current)
      draw()
      current=null
    },
    box(pos,size,color,rot=[0,0,0],texture='plain'){
      current.primitives.push({shape:'box',pos,size,color,rot,texture})
    },
    cyl(pos,radius,height,color,axis='y',texture='plain'){
      current.primitives.push({shape:'cyl',pos,radius,height,color,axis,texture})
    },
    sign(pos,size,text,background,color,yaw=0){
      current.primitives.push({shape:'sign',pos,size,text,background,color,yaw})
    }
  }
  buildShell(api,style)
  furnish(api,style)
}
process.stdout.write(JSON.stringify(plans))
