/* ---------- «Санузел» view: the toilet niche — the tall cabinet against the back wall, the installation along the left wall ----------
   Bathroom coordinates as in the bath tab, mm: x along the back wall from the left wall, y up, z from the back wall into the room;
   the bathroom's (0,0) is its origin on the plan. The niche, the ceiling and the riser box come from the plan
   (A.bNiche, A.bL, A.H, A.rX, A.rZ), how far the left wall shows is the view's frame (VS.bath.L). Own scope: the room modules share names. */
// the carcass's boards 16 (always), the fronts' as chosen (P.TF); overlay fronts stand DOOR_OUT proud of their carcasses (as in the hall)
const T=16, HDF=4, G=2, DOOR_OUT=2; let TF=16;
// the carcasses on the floor (the tall cabinet's, the section's) stand on feet this high, always
const FEET=10;
// cabinet sizes; W, L, Rx, Rz are the plan's niche and riser box, H the cabinets' height: the plan's ceiling less Gc (gaps: common.js; 0 to start
// with: the cabinets right up to the ceiling and the walls)
const P={W:1250,H:2600,Gc:0,Gw:0,Rx:250,Rz:250,Hi:1200,Di:200,Gap:300,Du:200,Nu:2,Dt:300,L:1100,Lt:800,Wc:800,Dm:200,Pl:80,Nb:2,Nh:3,Ec:30,TF:16,LayU:1,LayT:1,Nsb:2,Nsh:3,Cw:100};
let current=null;

