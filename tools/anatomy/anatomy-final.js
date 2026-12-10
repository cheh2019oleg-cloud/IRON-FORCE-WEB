import {c as compat,s as reactFactory} from './index-pylL1wjB.js';
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import {groups,exercises,label,ui,muscleGroup,muscleRole,localizedStructure} from './sport-data.js';
import {surfaceZone} from './surface-zones.js';

const React=compat(reactFactory()), h=React.createElement;
const dictionary={
 uk:['Анатомічний атлас','Поверхневі м’язи','Глибокі м’язи','Скелет','Усі шари','Спереду','Ззаду','Збоку','Скинути камеру','Завантаження анатомії…','Оберіть структуру на моделі','Обертання: перетягування · масштаб: колесо або жест · переміщення: права кнопка або два пальці','Візуальне приймання моделі · Етап 1–2','Анімації вправ очікують приймання базової моделі.','WebGL недоступний. Увімкніть апаратне прискорення або відкрийте в сумісному браузері.','Не вдалося завантажити модель. Перевірте з’єднання та повторіть.','Повторити','Пошук структури (англійська назва)','Структури','Освітня модель. Біомеханічну точність не перевірено.','До платформи','Збільшити','Зменшити','Обрано','Скинути вибір'],
 en:['Anatomical atlas','Superficial muscles','Deep muscles','Skeleton','All layers','Front','Back','Side','Reset camera','Loading anatomy…','Select a structure on the model','Orbit: drag · zoom: wheel or pinch · pan: right drag or two fingers','Model visual acceptance · Stage 1–2','Exercise animations await acceptance of the base model.','WebGL unavailable. Enable hardware acceleration or use a compatible browser.','Unable to load model. Check the connection and retry.','Retry','Find a structure (English name)','Structures','Educational model. Biomechanical accuracy has not been verified.','Back to platform','Zoom in','Zoom out','Selected','Clear selection'],
 ru:['Анатомический атлас','Поверхностные мышцы','Глубокие мышцы','Скелет','Все слои','Спереди','Сзади','Сбоку','Сбросить камеру','Загрузка анатомии…','Выберите структуру на модели','Вращение: перетаскивание · масштаб: колесо или жест · перемещение: правая кнопка или два пальца','Визуальная приёмка модели · Этап 1–2','Анимации упражнений ожидают приёмки базовой модели.','WebGL недоступен. Включите аппаратное ускорение или используйте совместимый браузер.','Не удалось загрузить модель. Проверьте соединение и повторите.','Повторить','Поиск структуры (английское название)','Структуры','Учебная модель. Биомеханическая точность не проверена.','На платформу','Увеличить','Уменьшить','Выбрано','Сбросить выбор'],
 'zh-Hant':['解剖圖譜','淺層肌肉','深層肌肉','骨骼','所有圖層','正面','背面','側面','重設視角','正在載入解剖模型…','請點選模型上的結構','旋轉：拖曳 · 縮放：滾輪或雙指 · 平移：右鍵拖曳或雙指','模型視覺驗收 · 階段 1–2','運動動畫將於基礎模型驗收後製作。','無法使用 WebGL。請啟用硬體加速或使用相容瀏覽器。','無法載入模型。請檢查連線後重試。','重試','搜尋結構（英文名稱）','結構','教學模型。尚未驗證生物力學準確性。','返回平台','放大','縮小','已選取','清除選取']
};
const layers=['superficial muscles','deep muscles','skeleton'];
const credit='Écorché · Charleeh · BodyParts3D © DBCLS · Z-Anatomy / Gauthier Kervyn';

export default function Anatomy({locale='uk',movementId,setMovement}){
 const text=dictionary[locale]||dictionary.uk;
 const host=React.useRef(null), api=React.useRef(null);
 const [layer,setLayer]=React.useState('surface'),[selected,setSelected]=React.useState(null),[items,setItems]=React.useState([]),[query,setQuery]=React.useState(''),[status,setStatus]=React.useState('loading'),[retry,setRetry]=React.useState(0);
 const [exerciseId,setExerciseId]=React.useState(exercises.some(e=>e.id===movementId)?movementId:'squat'),[groupId,setGroupId]=React.useState('all');
 const exercise=exercises.find(e=>e.id===exerciseId)||exercises[0], tr=key=>label(ui[key],locale), groupName=id=>label(groups.find(g=>g.id===id)?.names||[id],locale);
 React.useEffect(()=>{if(exercises.some(e=>e.id===movementId))setExerciseId(movementId);},[movementId]);
 React.useEffect(()=>{
  const link=document.createElement('link');link.rel='stylesheet';link.href='/assets/anatomy-final.css';document.head.append(link);
  return ()=>link.remove();
 },[]);
 React.useEffect(()=>{
  let disposed=false, model=null, renderer, controls, observer, frame=0, meshes=[];
  const element=host.current, abort=new AbortController();
  setStatus('loading');setSelected(null);
  const scene=new THREE.Scene();
  const camera=new THREE.PerspectiveCamera(32,1,.01,30);
  const target=new THREE.Vector3(0,.88,0);let modelHeight=1.8,modelWidth=.7,viewAngle=0;
  const render=()=>{if(!disposed){renderer.render(scene,camera); element.dataset.rendered='true';}};
  const requestDraw=()=>{if(!frame)frame=requestAnimationFrame(()=>{frame=0;render();});};
  try{renderer=new THREE.WebGLRenderer({antialias:true,alpha:true,powerPreference:'low-power'});}catch{setStatus('webgl');return ()=>abort.abort();}
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.outputColorSpace=THREE.SRGBColorSpace;
  renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;
  element.append(renderer.domElement);
  renderer.domElement.setAttribute('aria-label',text[0]);
  controls=new OrbitControls(camera,renderer.domElement);controls.target.copy(target);controls.minDistance=.45;controls.maxDistance=7;controls.enableDamping=false;controls.maxPolarAngle=Math.PI*.97;
  scene.add(new THREE.HemisphereLight(0xcad9ed,0x14191f,1.45));
  for(const [color,intensity,position] of [[0xf0f5ff,4,[2.5,3.5,4]],[0x8dacc9,1.8,[-3,1.7,2]],[0xd9e9ff,5,[-2,2.6,-2.5]],[0xaabdd2,3,[2,1.6,-3]],[0xffffff,1.5,[0,4,0]]]){const light=new THREE.DirectionalLight(color,intensity);light.position.set(...position);scene.add(light);}
  const fitDistance=()=>Math.max(modelHeight/.88,modelWidth/(Math.max(camera.aspect,.1)*.9))/(2*Math.tan(THREE.MathUtils.degToRad(camera.fov/2)));
  const view=(angle=0)=>{viewAngle=angle;const distance=fitDistance();camera.position.set(target.x+Math.sin(angle)*distance,target.y,target.z+Math.cos(angle)*distance);controls.target.copy(target);camera.zoom=1;camera.updateProjectionMatrix();controls.update();requestDraw();};
  const applyLayer=(value)=>{for(const mesh of meshes)mesh.visible=value==='surface'||value==='combined'||mesh.userData.layer===value||(value==='superficial muscles'&&mesh.userData.layer==='deep muscles');requestDraw();};
  let activeExercise=exercises[0],activeGroup='all',selectedMesh=null;
  const paint=()=>{const primaryColor=new THREE.Color('#FF7315'),secondaryColor=new THREE.Color('#FFC107'),titanium=new THREE.Color('#59616B'),fabric=new THREE.Color('#171E28');for(const m of meshes){
   if(m.userData.kind==='surface'||m.userData.kind==='shorts'){
    const colors=m.geometry.attributes.color,base=m.userData.kind==='shorts'?fabric:titanium;
    m.material.color.setHex(0xffffff);m.material.emissive.setHex(0);m.material.vertexColors=true;m.material.transparent=false;m.material.opacity=1;m.material.depthWrite=true;
    for(let i=0;i<colors.count;i++){const id=m.userData.zones[i],role=activeExercise.primary.includes(id)?'primary':activeExercise.secondary.includes(id)?'secondary':'inactive';let color=role==='primary'?primaryColor:role==='secondary'?secondaryColor:base;const chosen=activeGroup==='all'||activeGroup===id,shade=chosen?1:.35;colors.setXYZ(i,color.r*shade,color.g*shade,color.b*shade);}colors.needsUpdate=true;continue;
   }
   const role=m.userData.layer==='skeleton'?'inactive':muscleRole(m.userData.name,activeExercise);const belongs=activeGroup==='all'||muscleGroup(m.userData.name)?.id===activeGroup;m.material.color.setHex(role==='primary'?0xff7315:role==='secondary'?0xffc107:m.userData.layer==='skeleton'?0x6f7c8a:0x5a6674);m.material.emissive.setHex(m===selectedMesh?0xc8d6e8:role==='primary'?0xff7315:role==='secondary'?0xffc107:0);m.material.emissiveIntensity=m===selectedMesh?.16:role==='inactive'?0:.1;m.material.opacity=belongs||m.userData.layer==='skeleton'?1:.15;m.material.transparent=!belongs&&m.userData.layer!=='skeleton';m.material.depthWrite=!m.material.transparent;}requestDraw();};
  const select=(mesh)=>{selectedMesh=mesh;setSelected(mesh?{...mesh.userData}:null);paint();};
  api.current={view,applyLayer,select,engagement:(value,group)=>{activeExercise=value;activeGroup=group;paint();},zoom:(amount)=>{camera.position.sub(controls.target).multiplyScalar(amount).add(controls.target);controls.update();requestDraw();}};
  controls.addEventListener('change',requestDraw);
  const resize=()=>{const w=Math.max(element.clientWidth,1),height=Math.max(element.clientHeight,1);camera.aspect=w/height;camera.updateProjectionMatrix();renderer.setSize(w,height,false);view(viewAngle);};
  observer=new ResizeObserver(resize);observer.observe(element);view();resize();
  let down=null;
  const pointerdown=e=>{down=[e.clientX,e.clientY];};
  const pointerup=e=>{if(!down||Math.hypot(e.clientX-down[0],e.clientY-down[1])>5)return;const rect=renderer.domElement.getBoundingClientRect(),ray=new THREE.Raycaster();ray.setFromCamera(new THREE.Vector2((e.clientX-rect.left)/rect.width*2-1,-(e.clientY-rect.top)/rect.height*2+1),camera);const hit=ray.intersectObjects(meshes.filter(m=>m.visible),false)[0];if(hit?.object.userData.zones){const id=hit.object.userData.zones[hit.face.a];if(id)setGroupId(id);}else select(hit?.object||null);};
  const contextLost=e=>{e.preventDefault();setStatus('webgl');};
  renderer.domElement.addEventListener('pointerdown',pointerdown);renderer.domElement.addEventListener('pointerup',pointerup);renderer.domElement.addEventListener('webglcontextlost',contextLost);
  const isSurface=layer==='surface';
  fetch(isSurface?'/anatomy/athlete-surface.glb':'/anatomy/ecorche.meshopt.glb',{signal:abort.signal}).then(r=>{if(!r.ok)throw Error(r.status);return r.arrayBuffer();}).then(data=>new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(data,'/anatomy/')).then(gltf=>{
   model=gltf.scene;
   model.traverse(o=>{if(o.isMesh){o.material=o.material.clone();o.material.vertexColors=false;o.material.color.setHex(0x5a6674);o.material.roughness=.8;o.material.metalness=.18;if(isSurface){o.userData.name=o.name;o.userData.zones=Array.from({length:o.geometry.attributes.position.count},(_,i)=>surfaceZone(o,i));o.geometry.setAttribute('color',new THREE.BufferAttribute(new Float32Array(o.geometry.attributes.position.count*3),3));if(o.userData.kind==='shorts'){o.material.roughness=.97;o.material.metalness=0;}}meshes.push(o);}});
   if(disposed){release();return;}
   scene.add(model);model.updateMatrixWorld(true);const bounds=new THREE.Box3().setFromObject(model),size=bounds.getSize(new THREE.Vector3());bounds.getCenter(target);modelHeight=size.y;modelWidth=Math.max(size.x,size.z);view(0);element.dataset.fit='0.88';element.dataset.material='matte-titanium-graphite';element.dataset.model=isSurface?'external-athlete':'ecorche';setItems(isSurface?[]:meshes.map(m=>({...m.userData,key:m.uuid})));api.current.find=key=>select(meshes.find(m=>m.uuid===key));paint();
   element.dataset.meshes=String(meshes.length);element.dataset.triangles=String(meshes.reduce((n,m)=>n+(m.geometry.index?.count||m.geometry.attributes.position.count)/3,0));
   applyLayer(layer);setStatus('ready');requestDraw();
  }).catch(e=>{if(!disposed&&e.name!=='AbortError'){console.error('Anatomy model load failed',e);setStatus('error');}});
  function release(){model?.traverse(o=>{if(o.isMesh){o.geometry.dispose();for(const material of [].concat(o.material)){for(const v of Object.values(material))if(v?.isTexture)v.dispose();material.dispose();}}});}
  return ()=>{disposed=true;abort.abort();api.current=null;cancelAnimationFrame(frame);observer.disconnect();controls.dispose();renderer.domElement.removeEventListener('pointerdown',pointerdown);renderer.domElement.removeEventListener('pointerup',pointerup);renderer.domElement.removeEventListener('webglcontextlost',contextLost);release();renderer.dispose();renderer.forceContextLoss();renderer.domElement.remove();};
 },[retry,layer==='surface']);
 React.useEffect(()=>{api.current?.applyLayer(layer);},[layer,status]);
 React.useEffect(()=>{api.current?.engagement(exercise,groupId);},[exerciseId,groupId,status]);
 const button=(label,action,props={})=>h('button',{type:'button',onClick:action,...props},label);
 const visible=items.filter(x=>(layer==='combined'||x.layer===layer||(layer==='superficial muscles'&&x.layer==='deep muscles'))&&(x.name+' '+localizedStructure(x.name,locale)).toLowerCase().includes(query.toLowerCase()));
 const chooseExercise=id=>{setExerciseId(id);setGroupId('all');setSelected(null);api.current?.select(null);if(setMovement&&exercises.some(e=>e.id===id)&&id===movementId)setMovement(id);};
 const groupCard=(id,role)=>button(h(React.Fragment,null,h('span',{className:'ia-muscle-icon','aria-hidden':true},'◈'),h('span',null,groupName(id)),h('span',{className:'ia-card-arrow','aria-hidden':true},'↗')),()=>setGroupId(groupId===id?'all':id),{key:id,className:'ia-muscle-card '+role,'aria-pressed':groupId===id});
 return h('section',{className:'iron-atlas','aria-label':'IRON ANATOMY'},
  h('header',{className:'ia-title'},h('div',null,h('span',{className:'ia-eyebrow'},'IRON FORCE / PERFORMANCE LAB'),h('h2',null,'IRON ',h('span',null,'ANATOMY')),h('p',null,tr('subtitle'))),h('span',{className:'ia-stage'},tr('pending'))),
  h('div',{className:'ia-layout'},
   h('aside',{className:'ia-exercises'},h('div',{className:'ia-section-heading'},h('span',{className:'ia-eyebrow'},'01 / '+tr('exercises')),h('h3',null,tr('title'))),h('div',{className:'ia-exercise-list'},...exercises.map((e,i)=>button(h(React.Fragment,null,h('span',{className:'ia-ex-number'},String(i+1).padStart(2,'0')),h('span',null,label(e.names,locale)),h('span',{className:'ia-ex-dot','aria-hidden':true})),()=>chooseExercise(e.id),{key:e.id,className:'ia-exercise','aria-pressed':exerciseId===e.id,'data-exercise':e.id}))),h('div',{className:'ia-ex-foot'},tr('guide'))),
   h('div',{className:'ia-main'},
    h('div',{className:'ia-toolbar ia-mode'},button(tr('sport'),()=>setLayer('surface'),{'aria-pressed':layer==='surface','data-layer':'surface'}),button(tr('detail'),()=>setLayer('superficial muscles'),{'aria-pressed':layer==='superficial muscles','data-layer':'superficial muscles'}),button(text[3],()=>setLayer('skeleton'),{'aria-pressed':layer==='skeleton','data-layer':'skeleton'})),
    h('div',{className:'ia-scene-heading'},h('span',{className:'ia-eyebrow'},tr('still')),h('h3',null,label(exercise.names,locale)),h('span',{className:'ia-scene-badge'},'3D / 360°')),
    h('div',{className:'ia-viewport',ref:host},h('div',{className:'ia-scene-line','aria-hidden':true},'IRON / TITANIUM'),status!=='ready'&&h('div',{className:'ia-message',role:'status'},text[status==='loading'?9:status==='webgl'?14:15],status!=='loading'&&button(text[16],()=>setRetry(x=>x+1)))),
    h('div',{className:'ia-toolbar ia-camera'},button(text[5],()=>api.current?.view(0),{'data-view':'front'}),button(text[6],()=>api.current?.view(Math.PI),{'data-view':'back'}),button(text[7],()=>api.current?.view(Math.PI/2),{'data-view':'side'}),button('+',()=>api.current?.zoom(.85),{'aria-label':text[21]}),button('−',()=>api.current?.zoom(1.15),{'aria-label':text[22]}),button(text[8],()=>api.current?.view(0))),
    h('p',{className:'ia-hint'},text[11]),
    h('div',{className:'ia-group-bar'},h('label',{htmlFor:'ia-groups'},tr('groups')),h('select',{id:'ia-groups',value:groupId,onChange:e=>setGroupId(e.target.value)},h('option',{value:'all'},tr('all')),...groups.map(g=>h('option',{key:g.id,value:g.id},label(g.names,locale))))),
   ),h('aside',{className:'ia-aside'},
    h('div',{className:'ia-load-card'},h('div',{className:'ia-section-heading'},h('span',{className:'ia-eyebrow'},'02 / '+tr('groups')),h('h3',null,label(exercise.names,locale))),h('h4',{className:'ia-role-title primary'},tr('primary')),...exercise.primary.map(id=>groupCard(id,'primary')),h('h4',{className:'ia-role-title secondary'},tr('secondary')),...exercise.secondary.map(id=>groupCard(id,'secondary')),h('div',{className:'ia-stabilizers'},h('span',null,tr('stabilizers')),h('p',null,exercise.stabilizers.map(groupName).join(' · ')))),
    selected&&h('div',{className:'ia-card ia-selection'},h('span',{className:'ia-eyebrow'},tr('selected')),h('h3',null,localizedStructure(selected.name,locale)),h('small',null,selected.name),button(text[24],()=>api.current?.select(null))),
    h('div',{className:'ia-legend'},h('span',null,h('i',{className:'primary'}),tr('primary')),h('span',null,h('i',{className:'secondary'}),tr('secondary')),h('span',null,h('i',{className:'inactive'}),tr('neutral'))),
    h('details',{className:'ia-catalog'},h('summary',null,tr('catalog')),h('div',{className:'ia-card'},h('div',{className:'ia-toolbar'},button(text[2],()=>setLayer('deep muscles'),{'aria-pressed':layer==='deep muscles','data-layer':'deep muscles'})),h('label',{htmlFor:'ia-search'},tr('search')),h('input',{id:'ia-search',type:'search',value:query,onChange:e=>setQuery(e.target.value)}),h('div',{className:'ia-count'},`${visible.length} / ${items.length}`),h('div',{className:'ia-structures'},...visible.map(item=>button(h(React.Fragment,null,localizedStructure(item.name,locale),h('small',null,item.name)),()=>api.current?.find(item.key),{key:item.key,'aria-pressed':selected?.name===item.name}))))))),
  h('p',{className:'ia-disclosure'},tr('loadnote')),
  h('footer',{className:'ia-credit'},h('span',null,credit),' · ',h('a',{href:'/anatomy/licenses/ATTRIBUTION.md',target:'_blank',rel:'noreferrer'},'Attribution'),' · ',h('a',{href:'/anatomy/licenses/CC-BY-SA-4.0.txt',target:'_blank',rel:'noreferrer'},'CC BY-SA 4.0')));
}

export function Review(){
 const [locale,setLocale]=React.useState('uk'),[light,setLight]=React.useState(false);
 return h('div',{className:'ia-review','data-theme':light?'light':'dark',lang:locale},h('nav',{className:'ia-review-nav'},h('a',{href:'/'},h('img',{src:'/mark.svg',width:36,height:36,alt:''}),'IRON FORCE'),h('a',{href:'/'},(dictionary[locale]||dictionary.uk)[20]),h('select',{'aria-label':'Language',value:locale,onChange:e=>setLocale(e.target.value)},...['uk','en','ru','zh-Hant'].map(v=>h('option',{value:v,key:v},v))),h('button',{type:'button',onClick:()=>setLight(v=>!v),'aria-label':'Theme'},light?'☾':'☀')),h(Anatomy,{locale}));
}
