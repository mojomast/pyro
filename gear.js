import * as T from 'three/webgpu'
import {gear} from './workshop.js'

export function fieldKit(scene,camera,game){
  const lamp=new T.SpotLight(0xfff4dc,0,20,.57,.78,1.6)
  const marker=new T.Vector3()
  scene.add(lamp,lamp.target)
  function update(){
    const zoom=game.gear===1?2.45:1
    if(camera.zoom!==zoom){
      camera.zoom=zoom
      camera.updateProjectionMatrix()
    }
    lamp.intensity=game.gear===0?145:0
    if(lamp.intensity){
      lamp.position.copy(camera.position)
      lamp.target.position.copy(camera.position).add(camera.getWorldDirection(marker))
    }
  }
  function toggle(ui){
    if(game.state.level<2)return ui.toast('Field gear unlocks at level 2.')
    const on=game.activate()
    ui.update()
    ui.toast(`${gear[game.state.power].name} · ${on?'On':'Off'}`)
  }
  return {update,toggle}
}

export const tint={wood:0xff611a,paper:0xff9023,fabric:0xff4818,rubber:0xe9350a,
  cardboard:0xff7920,foam:0xff4f0d,plastic:0xff661f,glass:0xddeeff,
  metal:0xff991f,crystal:0xe2eeff,stone:0xb5aaa1,brick:0xc67547}
