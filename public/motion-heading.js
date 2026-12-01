const tau=Math.PI*2;
export function turnAngle(from,to,progress){
  const delta=((to-from+Math.PI)%tau+tau)%tau-Math.PI;
  return from+delta*Math.max(0,Math.min(1,progress));
}
export function motionView(dx,dy){
  const eighth=((Math.round(Math.atan2(dy,dx)/(Math.PI/4))%8)+8)%8;
  return {row:[2,3,0,3,2,4,1,4][eighth],mirror:[0,1,7].includes(eighth)};
}

