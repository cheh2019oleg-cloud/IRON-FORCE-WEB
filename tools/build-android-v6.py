# Run from the repository root. Requires PyYAML.
import copy,json,re,yaml
from pathlib import Path
a=yaml.safe_load(Path('reference/android/v2/openapi.yaml').read_text())
p=a['paths']
c=a['components']['schemas']
a['info'].update(version='0.6.0', description='Пакет інтеграції V6, звірений з Cloudflare Worker 9dad3c31-eaa1-48a2-ad43-8cd5afee84bf. REST /api/v1, протокол Sync V2.')
a['servers'].insert(0,{'url':'https://iron-force-staging-20261205-sprint.cheh2021-oleg.workers.dev/api/v1','description':'Чинний staging'})
e={'$ref':'#/components/schemas/Error'}
auth=[{'cookieSession':[]},{'androidBearer':[]}]
cookie=[{'cookieSession':[]}]
def string(**kw): return {'type':'string',**kw}
def obj(fields, required=None): return {'type':'object','properties':fields,'required':list(fields if required is None else required)}
def body(schema): return {'required':True,'content':{'application/json':{'schema':schema}}}
def response(schema,description='Відповідь сервера'): return {'description':description,'content':{'application/json':{'schema':schema}}}
def op(path,method,summary,status='200',result=None,request=None,security=auth,errors=()):
 o={'summary':summary,'security':security,'responses':{status:response(result or {'type':'object','description':'Форма відповіді уточнюється за реалізацією Worker.'})}}
 for v in errors: o['responses'][str(v)]=response(e,'Помилка')
 if request: o['requestBody']=body(request)
 for var in re.findall(r'{([^}]+)}',path):
  o.setdefault('parameters',[]).append({'name':var,'in':'path','required':True,'schema':string(format='uuid')})
 p.setdefault(path,{})[method]=o
 return o
ok=obj({'ok':{'const':True}})
op('/ready','get','Готовність схеми й поштової конфігурації',result=obj({'status':{'const':'ready'}}),security=[],errors=[503])['responses']['503']=response(obj({'status':string(enum=['configuration_required','database_unavailable'])}))
p['/health']['get']['responses']['503']=response(obj({'status':{'const':'database_unavailable'}}))
register=p['/register']['post']
register['summary']='Створити акаунт; staging вимагає підтвердження пошти до входу'
register['responses']['201']['content']['application/json']['schema']['properties']['verificationRequired']={'const':True}
register['responses']['503']=response(e,'Поштовий канал недоступний')
for kind in ['verify','reset']:
 op(f'/auth/email/{kind}/request','post',f'Поставити запит листа {kind} у чергу','202',ok,obj({'email':string(format='email')}),[],[400,403,503])
 fields={'token':string(pattern='^[a-f0-9]{64}$')}
 if kind=='reset': fields['password']=string(minLength=12,maxLength=128)
 op(f'/auth/email/{kind}/confirm','post',f'Використати одноразовий токен {kind}',result=ok,request=obj(fields),security=[],errors=[400,403])
op('/account/profile','get','Профіль і стан підтвердження пошти',result=obj({'account':{'$ref':'#/components/schemas/Account'},'emailVerified':{'type':'boolean'},'searchable':{'type':'boolean'}}),errors=[401,403])
op('/account/profile','put','Змінити ім’я та видимість пошуку',result=ok,request=obj({'name':string(maxLength=80),'searchable':{'type':'boolean'}}),errors=[400,401,403])
op('/account/support','post','Створити звернення','201',ok,obj({'subject':string(maxLength=120),'body':string(maxLength=1600)}),errors=[400,401,403,409])
op('/account/delete','post','Видалити акаунт після повторної перевірки пароля',result=ok,request=obj({'confirm':{'const':'DELETE'},'password':string(minLength=12,maxLength=128)}),errors=[400,401,403])
op('/account/web-sessions','get','Кількість активних WEB-сесій',result=obj({'count':{'type':'integer','minimum':0}}),security=cookie,errors=[401,403,404])
op('/account/web-sessions','delete','Відкликати решту WEB-сесій',result=ok,security=cookie,errors=[401,403,404])
op('/workouts/{workout}/sets','post','Записати підхід','201',ok,obj({'exerciseId':string(),'reps':{'type':'integer','minimum':1,'maximum':200},'weightGrams':{'type':'integer','minimum':0,'maximum':1000000}}),errors=[400,401,403,404,409])
op('/nutrition','post','Записати харчування','201',ok,obj({'date':string(format='date'),'title':string(maxLength=120),**{key:{'type':'integer','minimum':0,'maximum':cap} for key,cap in [('kcal',20000),('proteinGrams',2000),('carbGrams',2000),('fatGrams',2000)]}}),errors=[400,401,403,409])
for path,methods in {
'/account/export':'get','/account/support':'get','/workouts/{workout}/sets':'get','/workouts/{workout}/sets/{set}':'delete','/nutrition':'get','/nutrition/{id}':'delete','/training/records':'get',
'/rooms/{room}/invite':'put','/rooms/{room}/roster':'get','/rooms/{room}/progress':'get','/rooms/{room}/consent':'get put delete','/rooms/{room}/schedule':'get post','/rooms/{room}/schedule/{session}':'delete','/rooms/{room}/schedule/{session}/attendance':'get','/rooms/{room}/schedule/{session}/attendance/{member}':'put',
'/community/people':'get','/community/posts/{post}/comments':'get post','/community/posts/{post}/comments/{comment}':'delete','/community/posts/{post}/comments/{comment}/report':'post','/community/events/{id}/result':'get put','/community/events/{id}/leaderboard':'get','/community/events/{id}/reviews':'get','/community/events/{id}/reviews/{member}':'put',
'/admin/operations':'get','/admin/rooms/{room}/admission':'put','/admin/comments/{comment}':'put','/admin/support':'get','/admin/support/{ticket}':'delete'
}.items():
 for method in methods.split():
  if method in p.get(path,{}): continue
  options={'security':cookie if path.startswith('/admin/') else auth,'errors':[401,403,404]}
  if method=='post': options['status']='201'
  op(path,method,'Маршрут реалізовано у чинному Worker',**options)['x-iron-force-schema-status']='route-verified-payload-not-modeled'
p['/nutrition']['get'].setdefault('parameters',[]).append({'name':'day','in':'query','schema':string(format='date')})
p['/community/people']['get'].setdefault('parameters',[]).append({'name':'q','in':'query','required':True,'schema':string(minLength=2,maxLength=80)})
p['/sync/pull']['get']['parameters'].append({'name':'include','in':'query','schema':string(enum=['extended','community'])})
date=string(format='date')
uid=string(format='uuid')
count={'type':'integer','minimum':0}
def bounded(low,high): return {'type':'integer','minimum':low,'maximum':high}
diary={
 'workoutSet':obj({'workoutId':uid,'exerciseId':string(),'reps':bounded(1,200),'weightGrams':bounded(0,1000000)}),
 'nutritionEntry':obj({'date':date,'title':string(maxLength=120),'kcal':bounded(0,20000),**{k:bounded(0,2000) for k in ('proteinGrams','carbGrams','fatGrams')}})
}
change=c['SyncChange']['oneOf']
mutation=c['SyncMutation']['oneOf']
for entity,payload in {**diary,'eventResult':obj({'value':bounded(1,100000000),'unit':string(enum=['seconds','grams']),'state':string(enum=['submitted','verified','rejected'])})}.items():
 entity_id=string(pattern='^[a-f0-9-]{36}:[a-f0-9-]{36}$') if entity=='workoutSet' else uid
 entry=copy.deepcopy(change[0])
 stored=copy.deepcopy(payload)
 if entity in diary:
  stored['properties']['createdAt']=count
  stored['required'].append('createdAt')
 entry['properties'].update(entity={'const':entity},id=entity_id,data=stored)
 change.insert(-1,entry)
 change[-1]['properties']['entity']['enum'].append(entity)
 if entity in diary:
  for index in (0,1):
   item=copy.deepcopy(mutation[index])
   item['properties'].update(entity={'const':entity},id=entity_id)
   if index==0: item['properties']['data']=payload
   mutation.append(item)
for path,method,fields,result,status in [
 ('/rooms/{room}/schedule','post',{'title':string(maxLength=120),'startsAt':count,'durationMinutes':bounded(10,240)},obj({'id':uid}),'201'),
 ('/rooms/{room}/schedule/{session}/attendance/{member}','put',{'status':string(enum=['present','absent','excused'])},ok,'200'),
 ('/community/posts/{post}/comments','post',{'body':string(maxLength=500)},ok,'201'),
 ('/community/posts/{post}/comments/{comment}/report','post',{'reason':string(maxLength=240)},ok,'200'),
 ('/community/events/{id}/result','put',{'value':bounded(1,100000000)},ok,'200'),
 ('/community/events/{id}/reviews/{member}','put',{'value':bounded(1,100000000),'state':string(enum=['verified','rejected'])},ok,'200'),
 ('/admin/rooms/{room}/admission','put',{'paused':{'type':'boolean'}},ok,'200'),
 ('/admin/comments/{comment}','put',{'decision':string(enum=['hide','dismiss'])},ok,'200'),
]:
 old=p[path][method]
 op(path,method,old['summary'],status,result,obj(fields),old['security'],[400,401,403,404]+([409] if '/events/' in path else []))
for path in p:
 if path.startswith('/admin/'):
  for method, item in p[path].items():
   if method in {'get','post','put','delete'}: item['security']=cookie
out=Path('reference/android/v6')
(out/'openapi.json').write_text(json.dumps(a,ensure_ascii=False,indent=2)+'\n')
print(len(p),sum(len(set(m)&{'get','post','put','delete','patch'}) for m in p.values()))
