// Display regions on the external skin, based on the supplied skin weights and surface orientation.
// These are visual training zones, not individually dissected anatomical meshes.
export function surfaceZone(mesh,i){
 const g=mesh.geometry,p=g.attributes.position,n=g.attributes.normal,skin=g.attributes.skinIndex,w=g.attributes.skinWeight;
 const y=p.getY(i),nz=n.getZ(i),nx=Math.abs(n.getX(i));let strongest=0;
 for(let k=1;k<4;k++)if(w.getComponent(i,k)>w.getComponent(i,strongest))strongest=k;
 const bone=mesh.skeleton.bones[skin.getComponent(i,strongest)]?.name||'';
 if(/head|neck|hand|thumb|index|middle|ring|pinky|foot|ball|Root/.test(bone))return null;
 if(mesh.userData.kind==='shorts')return y>.82&&nz<-.25?'glutes':null;
 if(/thigh/.test(bone)){if(y<.52)return null;return nz>.25?'quads':nz<-.25?(y>.82?'glutes':'hamstrings'):Math.abs(p.getX(i))<.1?'adductors':null;}
 if(/calf/.test(bone))return y>.14&&y<.44&&nz<.1?'calves':null;
 if(/lowerarm/.test(bone))return 'forearms';
 if(/upperarm|clavicle/.test(bone)){if(y>1.265)return nz>.35?'deltoidFront':nz<-.3?'deltoidRear':'deltoidSide';return nz>.05?'biceps':'triceps';}
 if(y<1.02)return nz<-.25&&y>.82?'glutes':null;
 if(y<1.14)return nz>.1?'core':nz<-.2?'erectors':null;
 if(nz>.3)return 'chest';
 if(nz<-.25)return y>1.29?'upperback':'back';
 return nx>.5?'serratus':null;
}
