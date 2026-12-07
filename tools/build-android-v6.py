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
 o={'summary':summary,'security':security,'responses':{status:response(result)}}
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
register['description']='У середовищі з IRON_AGE_POLICY=1 сервер вимагає birthDate. Юрисдикцію оцінює сервер для неповнолітніх. Для приймального JUNIOR див. junior.openapi.yaml.'
register['requestBody']['content']['application/json']['schema']['properties'].update(
    birthDate=string(format='date',description='Обов’язкова з IRON_AGE_POLICY=1. Використовується для рішення про доступ і не записується до профілю.'),
    jurisdiction=string(pattern='^[A-Z]{2}$',description='Країна проживання за ISO 3166-1 alpha-2. Потрібна для самостійної реєстрації неповнолітнього.'),
)
register['responses']['400']['description']='Некоректний запит або age_required'
register['responses']['403']['description']='junior_invitation_required, guardian_consent_required, adult_coach_required або відмова за правилами авторизації'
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
 op(path,method,'Операція з даними платформи',status,result,obj(fields),cookie if path.startswith('/admin/') else auth,[400,401,403,404]+([409] if '/events/' in path else []))
# SQL projections are intentionally modeled with their wire names (snake_case).
def nullable(schema): return {'anyOf': [schema, {'type': 'null'}]}
def rows(schema): return {'type': 'array', 'items': schema}
def envelope(key, fields): return obj({key: rows(obj(fields))})

timestamp = count
attendance = string(enum=['present', 'absent', 'excused'])
role = string(enum=['athlete', 'coach'])
unit = string(enum=['seconds', 'grams'])
result_state = string(enum=['submitted', 'verified', 'rejected'])
actor = {'id': uid, 'name': string(), 'role': role}
ticket = {'id': uid, 'subject': string(), 'body': string(), 'created_at': timestamp}
set_row = {'id': uid, 'exercise_id': string(), 'reps': bounded(1, 200), 'weight_grams': bounded(0, 1000000)}
macros = {key: count for key in ('kcal', 'protein_g', 'carbs_g', 'fat_g')}
entry = {'id': uid, 'title': string(), **macros}
session = {'id': uid, 'title': string(), 'starts_at': timestamp, 'duration_minutes': bounded(10, 240), 'cancelled_at': nullable(timestamp)}
event_result = {'value': bounded(1, 100000000), 'state': result_state}
post = {'id': uid, 'room_id': nullable(uid), 'body': string(), 'created_at': timestamp}
comment = {'id': uid, 'post_id': uid, 'body': string(), 'created_at': timestamp}
export_fields = {
    'profile': {'email_verified_at': nullable(timestamp), 'searchable': bounded(0, 1)},
    'workouts': {'id': uid, 'title': string(), 'minutes': count, 'completed_on': date, 'created_at': timestamp, 'source_id': nullable(uid)},
    'workoutSets': {**set_row, 'workout_id': uid, 'created_at': timestamp},
    'nutrition': {**entry, 'day': date, 'created_at': timestamp},
    'plans': {'id': uid, 'title': string(), 'items': string(), 'created_at': timestamp},
    'assignments': {'id': uid, 'room_id': uid, 'coach_id': uid, 'athlete_id': uid, 'title': string(), 'items': string(), 'created_at': timestamp},
    'athleteProfile': {key: string() for key in ('goal', 'level', 'equipment')},
    'coachProfile': {'specialty': string(), 'bio': string()},
    'habits': {'id': uid, 'title': string(), 'created_at': timestamp},
    'habitDays': {'habit_id': uid, 'day': date},
    'ecoActivities': {'id': uid, 'activity': string(), 'activity_day': date, 'minutes': count},
    'roomCoachConsents': {'room_id': uid, 'granted_at': timestamp},
    'roomAttendance': {'session_id': uid, 'room_id': uid, 'status': attendance, 'recorded_at': timestamp},
    'organizedRoomSessions': {**session, 'room_id': uid},
    'roomMemberships': {'room_id': uid},
    'ownedRooms': {'id': uid, 'title': string(), 'description': string(), 'accent': string(enum=['orange', 'green', 'blue'])},
    'posts': post,
    'comments': comment,
    'eventResults': {'event_id': uid, **event_result, 'unit': unit, 'submitted_at': timestamp, 'reviewed_at': nullable(timestamp)},
    'reactions': {'post_id': uid},
    'reports': {'post_id': uid, 'reason': string(), 'created_at': timestamp, 'reviewed_at': nullable(timestamp)},
    'events': {'id': uid, 'kind': string(enum=['arena', 'eco']), 'title': string(), 'description': string(), 'event_day': date, 'archived_at': nullable(timestamp)},
    'eventRegistrations': {'event_id': uid},
    'support': {**ticket, 'closed_at': nullable(timestamp)},
    'mobileDevices': {'id': uid, 'device': string(), 'expires_at': timestamp, 'last_used_at': timestamp, 'revoked_at': nullable(timestamp)},
}
c['AccountExport'] = obj({
    'account': {'$ref': '#/components/schemas/Account'},
    'exportedAt': timestamp,
    'data': obj({key: rows(obj(fields)) for key, fields in export_fields.items()}),
})
responses = {
    '/account/export': {'get': ('Експортувати власні дані', {'$ref': '#/components/schemas/AccountExport'})},
    '/account/support': {'get': ('Власні звернення', envelope('requests', {**ticket, 'closed_at': nullable(timestamp)}))},
    '/workouts/{workout}/sets': {'get': ('Підходи тренування', envelope('sets', set_row))},
    '/workouts/{workout}/sets/{set}': {'delete': ('Видалити підхід', ok)},
    '/nutrition': {'get': ('Записи й підсумки харчування за день', obj({'day': date, 'entries': rows(obj(entry)), 'totals': obj(macros)}))},
    '/nutrition/{id}': {'delete': ('Видалити запис харчування', ok)},
    '/training/records': {'get': ('Особисті рекорди вправ', envelope('records', {'exercise_id': string(), 'max_weight_grams': count, 'max_reps': count, 'recorded_sets': count}))},
    '/rooms/{room}/invite': {'put': ('Оновити код запрошення', obj({'invite': string(pattern='^[a-f0-9]{32}$')}))},
    '/rooms/{room}/roster': {'get': ('Учасники кімнати та стан згоди', envelope('members', {**actor, 'granted_at': nullable(timestamp)}))},
    '/rooms/{room}/progress': {'get': ('Прогрес учасників із наданою згодою', envelope('athletes', {'id': uid, 'name': string(), 'sessions': count, 'total_minutes': count}))},
    '/rooms/{room}/consent': {'get': ('Перевірити згоду', obj({'granted': {'type': 'boolean'}})), 'put': ('Надати згоду', ok), 'delete': ('Відкликати згоду', ok)},
    '/rooms/{room}/schedule': {'get': ('Розклад кімнати', envelope('sessions', {**session, 'status': nullable(attendance)}))},
    '/rooms/{room}/schedule/{session}': {'delete': ('Скасувати майбутню сесію', ok)},
    '/rooms/{room}/schedule/{session}/attendance': {'get': ('Відвідування сесії', envelope('members', {'id': uid, 'name': string(), 'status': nullable(attendance)}))},
    '/community/people': {'get': ('Пошук видимих профілів', envelope('people', actor))},
    '/community/posts/{post}/comments': {'get': ('Коментарі публікації', envelope('comments', {'id': uid, 'body': string(), 'created_at': timestamp, 'author': string(), 'owned': bounded(0, 1)}))},
    '/community/posts/{post}/comments/{comment}': {'delete': ('Видалити власний коментар', ok)},
    '/community/events/{id}/result': {'get': ('Власний результат події', obj({'unit': unit, 'result': nullable(obj(event_result))}))},
    '/community/events/{id}/leaderboard': {'get': ('Таблиця підтверджених результатів', obj({'unit': unit, 'rankings': rows(obj({'name': string(), 'value': count, 'rank': count}))}))},
    '/community/events/{id}/reviews': {'get': ('Результати для перевірки організатором', obj({'unit': unit, 'results': rows(obj({'user_id': uid, 'name': string(), **event_result}))}))},
    '/admin/operations': {'get': ('Операційний стан', obj({
        'database': {'const': 'ok'}, 'cloudCalls': count,
        'commentReports': rows(obj({'id': uid, 'reason': string(), 'body': string(), 'created_at': timestamp})),
        'rooms': rows(obj({'id': uid, 'title': string(), 'admission_paused': bounded(0, 1), 'owner': string(), 'members': count})),
    }))},
    '/admin/support': {'get': ('Відкриті звернення', envelope('requests', ticket))},
    '/admin/support/{ticket}': {'delete': ('Закрити звернення', ok)},
}
for path, methods in responses.items():
    for method, (summary, schema) in methods.items():
        op(path, method, summary, result=schema, security=cookie if path.startswith('/admin/') else auth, errors=[401, 403, 404])

p['/account/export']['get']['responses']['200']['headers'] = {
    'Content-Disposition': {'schema': string(const='attachment; filename="iron-force-personal-data.json"')}
}
p['/nutrition']['get']['responses']['400'] = response(e, 'Некоректна дата')
p['/community/people']['get']['responses']['400'] = response(e, 'Некоректний пошуковий запит')

p['/nutrition']['get']['parameters'] = [{'name':'day','in':'query','schema':date}]
p['/community/people']['get']['parameters'] = [{'name':'q','in':'query','required':True,'schema':string(minLength=2,maxLength=80)}]
p['/workouts']['get']['summary'] = 'Останні 100 власних тренувань і загальний підсумок'
workouts_schema = p['/workouts']['get']['responses']['200']['content']['application/json']['schema']
workouts_schema['properties']['summary'] = {
    'description': 'Загальний підсумок усіх власних тренувань. Старі версії Worker можуть його не повертати.',
    **obj({'sessions': count, 'minutes': count}),
}
p['/training/guidance']['post']['description'] = (
    'Спортсмен може запитати звіт за ID власного призначення. Без ID Worker повертає звіт за найновішим актуальним призначенням від тренера, '
    'якщо спортсмен досі в його кімнаті й тренер має доступ. За відсутності такого призначення Worker повертає рекомендації для самостійного тренування. '
    'Тренер може отримати звіт за ID призначення у своїй кімнаті за чинною згодою спортсмена. До звіту тренера входять дані, створені від моменту надання поточної згоди.'
)
p['/sync/pull']['get']['parameters'].append({'name':'include','in':'query','schema':string(enum=['extended','community'])})
for path in p:
 if path.startswith('/admin/'):
  for method, item in p[path].items():
   if method in {'get','post','put','delete'}: item['security']=cookie
out=Path('reference/android/v6')
(out/'openapi.json').write_text(json.dumps(a,ensure_ascii=False,indent=2)+'\n')
print(len(p),sum(len(set(m)&{'get','post','put','delete','patch'}) for m in p.values()))
