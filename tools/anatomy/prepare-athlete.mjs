import fs from 'node:fs';
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {GLTFExporter} from 'three/addons/exporters/GLTFExporter.js';
globalThis.FileReader=class{readAsArrayBuffer(blob){blob.arrayBuffer().then(value=>{this.result=value;this.onloadend?.();});}readAsDataURL(blob){blob.arrayBuffer().then(value=>{this.result='data:'+blob.type+';base64,'+Buffer.from(value).toString('base64');this.onloadend?.();});}};
const bytes=fs.readFileSync('work/upstream/human-base-rigged.glb');
const gltf=await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'');
const body=gltf.scene.getObjectByProperty('isSkinnedMesh',true);
if(!body)throw Error('Skinned body missing');
body.name='Athlete_surface';body.userData={source:'Innerscene / MakeHuman / MPFB',license:'CC0-1.0',kind:'surface'};
body.material=new THREE.MeshStandardMaterial({color:0x59616b,roughness:.8,metalness:.18});
const geometry=body.geometry,position=geometry.attributes.position,normal=geometry.attributes.normal,joints=geometry.attributes.skinIndex,weights=geometry.attributes.skinWeight,index=geometry.index;
const lower=.635,upper=.995;
const output={position:[],normal:[],skinIndex:[],skinWeight:[]};
function vertex(i){return{p:[position.getX(i),position.getY(i),position.getZ(i)],n:[normal.getX(i),normal.getY(i),normal.getZ(i)],j:[joints.getX(i),joints.getY(i),joints.getZ(i),joints.getW(i)],w:[weights.getX(i),weights.getY(i),weights.getZ(i),weights.getW(i)]};}
function mix(a,b,t){let map=new Map();for(let i=0;i<4;i++){map.set(a.j[i],(map.get(a.j[i])||0)+a.w[i]*(1-t));map.set(b.j[i],(map.get(b.j[i])||0)+b.w[i]*t);}const v=[...map].sort((x,y)=>y[1]-x[1]).slice(0,4);while(v.length<4)v.push([0,0]);const sum=v.reduce((s,x)=>s+x[1],0);return{p:a.p.map((x,i)=>x*(1-t)+b.p[i]*t),n:a.n.map((x,i)=>x*(1-t)+b.n[i]*t),j:v.map(x=>x[0]),w:v.map(x=>x[1]/sum)};}
function clip(poly,height,keepAbove){let out=[];for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length],ia=keepAbove?a.p[1]>=height:a.p[1]<=height,ib=keepAbove?b.p[1]>=height:b.p[1]<=height;if(ia)out.push(a);if(ia!==ib)out.push(mix(a,b,(height-a.p[1])/(b.p[1]-a.p[1])));}return out;}
function garmentVertex(v){let [x,y,z]=v.p;const hipBlend=THREE.MathUtils.smoothstep(y,.78,.91),legCenter=Math.sign(x)*.105*(1-hipBlend),centerZ=.005;const dx=x-legCenter,dz=z-centerZ,len=Math.hypot(dx,dz)||1;
 let nx=dx/len,nz=dz/len;const flare=.015+.014*(1-THREE.MathUtils.smoothstep(y,lower,upper));x+=nx*flare;z+=nz*flare;
 // Smooth cloth across the groin; preserve real body-derived topology.
 if(y>.77&&y<.91&&Math.abs(x)<.13&&z>0){const t=1-Math.abs(x)/.13;z=Math.max(z,.107*t+.062*(1-t));}
 output.position.push(x,y,z);output.normal.push(...v.n);output.skinIndex.push(...v.j);output.skinWeight.push(...v.w);
}
for(let i=0;i<index.count;i+=3){const tri=[vertex(index.getX(i)),vertex(index.getX(i+1)),vertex(index.getX(i+2))];if(tri.some(v=>Math.abs(v.p[0])>.29))continue;let poly=clip(clip(tri,lower,true),upper,false);for(let k=1;k<poly.length-1;k++)for(const v of [poly[0],poly[k],poly[k+1]])garmentVertex(v);}
const shortsGeometry=new THREE.BufferGeometry();shortsGeometry.setAttribute('position',new THREE.Float32BufferAttribute(output.position,3));shortsGeometry.setAttribute('normal',new THREE.Float32BufferAttribute(output.normal,3));shortsGeometry.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(output.skinIndex,4));shortsGeometry.setAttribute('skinWeight',new THREE.Float32BufferAttribute(output.skinWeight,4));shortsGeometry.computeVertexNormals();
const shorts=new THREE.SkinnedMesh(shortsGeometry,new THREE.MeshStandardMaterial({color:0x131922,roughness:.97,metalness:0,side:THREE.DoubleSide}));shorts.name='Training_shorts';shorts.userData={kind:'shorts',source:'IRON FORCE garment derived from CC0 body surface',license:'CC0-1.0'};shorts.bind(body.skeleton,body.bindMatrix);body.parent.add(shorts);
// Remove only body triangles fully covered by the fitted garment. The source file stays untouched.
const kept=[];for(let i=0;i<index.count;i+=3){const ids=[index.getX(i),index.getX(i+1),index.getX(i+2)];if(ids.every(k=>position.getY(k)>lower+.004&&position.getY(k)<upper-.003&&Math.abs(position.getX(k))<.29))continue;kept.push(...ids);}body.geometry.setIndex(kept);
gltf.scene.userData={title:'IRON FORCE external athlete preview',source:'https://www.innerscene.com/tools/library/3d-parts/human-base-mesh-with-editable-53-bone-rig-8e7c8ab1',license:'CC0-1.0',changes:'Matte material; fitted training shorts from original body surface; covered body triangles removed. Skeleton and bind pose retained. No animations.'};
const outputBytes=await new GLTFExporter().parseAsync(gltf.scene,{binary:true,onlyVisible:true});
fs.writeFileSync('work/build/athlete-surface.glb',Buffer.from(outputBytes));
console.log(JSON.stringify({bodyVertices:position.count,sourceTriangles:index.count/3,visibleBodyTriangles:kept.length/3,shortsTriangles:output.position.length/9,joints:body.skeleton.bones.length,bytes:outputBytes.byteLength},null,2));
