import * as THREE from 'three';
export function sicurezza(stage) {
  const debris = new THREE.Group(), nero = new THREE.MeshStandardMaterial({ color:0x101524 }); stage.add(debris);
  const chip = new THREE.TetrahedronGeometry(.13);
  for(let i=0;i<10;i++) debris.add(new THREE.Mesh(chip,nero));
  return r => {
    const a = r.rottami, age = a ? r.time-a.da : -1;
    debris.visible = age>=0 && age<4 && !r.over;
    if (debris.visible) {
      const u = Math.min(1,age);
      debris.position.set(a.x,r.track.at(a.d).y+.1,a.z);
      debris.children.forEach((o,i)=>{
        o.position.set(u*Math.sin(i*9)*3,u*(1-u)*(i%4+2),u*Math.cos(i*9)*3);
        o.rotation.set(u*i,0,u*6); o.scale.set(2,1,1);
      });
    }
  };
}
