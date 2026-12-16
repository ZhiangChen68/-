// Keep the independent showroom and comparison page on the same timing.
// Reversing a command resumes at the current hinge angles.
export function cargoMotion(){
 let hatch=0,board=0,open=false,raised=false
 return {
  get hatch(){return hatch},get board(){return board},
  get open(){return open},get raised(){return raised},
  get moving(){return hatch!==+open||board!==+raised},
  set(value){open=value;raised=false},
  reset(){open=raised=false;hatch=board=0},
  toggleBoard(){open=true;raised=!raised},
  step(dt){
   if(!this.moving)return false
   const step=Math.min(.1,Math.max(0,dt))
   if(open)hatch=Math.min(1,hatch+step*1.047)
   else if(!board)hatch=Math.max(0,hatch-step*1.047)
   if(raised&&hatch===1)board=Math.min(1,board+step*1.924)
   else if(!raised)board=Math.max(0,board-step*1.924)
   return true
  }
 }
}
