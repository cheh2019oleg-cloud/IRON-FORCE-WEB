export const locales=['uk','en','ru','zh-Hant'];
export const label=(values,locale)=>values[locales.indexOf(locale)]||values[0];
export const groups=[
 ['quads',['Квадрицепси','Quadriceps','Квадрицепсы','股四頭肌'],/rectus femoris|vastus /i],
 ['glutes',['Сідничні м’язи','Glutes','Ягодичные мышцы','臀肌'],/gluteus /i],
 ['hamstrings',['Задня поверхня стегна','Hamstrings','Задняя поверхность бедра','腿後肌群'],/biceps femoris|semitendinosus|semimembranosus/i],
 ['calves',['Литкові м’язи','Calves','Икроножные мышцы','小腿肌群'],/gastrocnemius|soleus/i],
 ['chest',['Грудні м’язи','Chest','Грудные мышцы','胸肌'],/pectoralis /i],
 ['back',['Найширші м’язи спини','Latissimus dorsi','Широчайшие мышцы спины','背闊肌'],/latissimus dorsi/i],
 ['upperback',['Верх спини','Upper back','Верх спины','上背肌群'],/trapezius|rhomboid|teres major/i],
 ['deltoidFront',['Передні дельти','Anterior deltoids','Передние дельты','前三角肌'],/clavicular part of .*deltoid/i],
 ['deltoidSide',['Середні дельти','Lateral deltoids','Средние дельты','中三角肌'],/acromial part of .*deltoid/i],
 ['deltoidRear',['Задні дельти','Posterior deltoids','Задние дельты','後三角肌'],/spinal part of .*deltoid/i],
 ['biceps',['Біцепси та плечові','Biceps & brachialis','Бицепсы и плечевые','肱二頭肌與肱肌'],/biceps brachii|brachialis/i],
 ['triceps',['Трицепси','Triceps','Трицепсы','肱三頭肌'],/triceps brachii|anconeus/i],
 ['core',['М’язи кора','Core','Мышцы кора','核心肌群'],/rectus abdominis|oblique|transversus abdominis/i],
 ['erectors',['Розгиначі спини','Spinal extensors','Разгибатели спины','豎脊肌群'],/iliocostalis|longissimus|spinalis|multifidus|rotatores|quadratus lumborum/i],
 ['forearms',['Передпліччя','Forearms','Предплечья','前臂肌群'],/brachioradialis|carpi |pronator |supinator|flexor digitorum|extensor digitorum|palmaris longus/i],
 ['adductors',['Привідні м’язи стегна','Hip adductors','Приводящие мышцы бедра','髖內收肌群'],/adductor (brevis|longus|magnus|minimus)|gracilis|pectineus/i],
 ['serratus',['Передні зубчасті','Serratus anterior','Передние зубчатые','前鋸肌'],/serratus anterior/i],
 ['hipflexors',['Згиначі стегна','Hip flexors','Сгибатели бедра','髖屈肌群'],/iliacus|psoas major|sartorius|tensor fasciae latae/i]
].map(([id,names,pattern])=>({id,names,pattern}));
export const exercises=[
 ['squat',['Присідання','Squat','Приседания','深蹲'],['quads','glutes'],['adductors'],['core','erectors']],
 ['pushup',['Віджимання від підлоги','Floor push-up','Отжимания от пола','伏地挺身'],['chest','triceps'],['deltoidFront','serratus'],['core']],
 ['bench-dip',['Віджимання від лавки','Bench dip','Отжимания от скамьи','椅上撐體'],['triceps'],['chest','deltoidFront'],['core']],
 ['wall-pushup',['Віджимання від стіни','Wall push-up','Отжимания от стены','牆面伏地挺身'],['chest','triceps'],['deltoidFront','serratus'],['core']],
 ['pullup',['Підтягування','Pull-up','Подтягивания','引體向上'],['back','biceps'],['upperback','forearms'],['core']],
 ['lunge',['Випади','Lunge','Выпады','弓箭步'],['quads','glutes'],['adductors'],['core','calves']],
 ['deadlift',['Станова тяга','Deadlift','Становая тяга','硬舉'],['glutes','hamstrings'],['quads','adductors'],['erectors','core','forearms']],
 ['bench',['Жим лежачи','Bench press','Жим лёжа','臥推'],['chest'],['triceps','deltoidFront'],['upperback']],
 ['curl',['Згинання рук на біцепс','Biceps curl','Сгибание рук на бицепс','二頭彎舉'],['biceps'],['forearms'],['core']],
 ['front-raise',['Підйом рук перед собою','Front raise','Подъём рук перед собой','前平舉'],['deltoidFront'],['chest'],['core']],
 ['lateral-raise',['Розведення рук убік','Lateral raise','Разведение рук в стороны','側平舉'],['deltoidSide'],['upperback'],['core']],
 ['rear-fly',['Розведення рук у нахилі','Bent-over reverse fly','Разведение рук в наклоне','俯身反向飛鳥'],['deltoidRear'],['upperback'],['erectors','core']],
 ['plank',['Планка','Plank','Планка','棒式'],['core'],['serratus','glutes'],['quads','deltoidFront']]
].map(([id,names,primary,secondary,stabilizers])=>({id,names,primary,secondary,stabilizers}));
export function muscleGroup(name){return groups.find(g=>g.pattern.test(name));}
export function muscleRole(name,exercise){const group=muscleGroup(name);return group&&exercise.primary.includes(group.id)?'primary':group&&exercise.secondary.includes(group.id)?'secondary':'inactive';}
export const ui={
 sport:['Спортивний режим','Sport mode','Спортивный режим','運動模式'],detail:['Детальна анатомія','Detailed anatomy','Подробная анатомия','詳細解剖'],
 exercises:['Вправи','Exercises','Упражнения','運動'],groups:['М’язові групи','Muscle groups','Мышечные группы','肌群'],primary:['Основне навантаження','Primary muscles','Основная нагрузка','主要肌群'],secondary:['Допоміжні м’язи','Secondary muscles','Вспомогательные мышцы','輔助肌群'],stabilizers:['Стабілізатори','Stabilizers','Стабилизаторы','穩定肌群'],catalog:['Детальний анатомічний каталог','Detailed anatomy catalog','Подробный анатомический каталог','詳細解剖目錄'],muscles:['М’язи','Muscles','Мышцы','肌肉'],all:['Усі групи','All groups','Все группы','所有肌群'],selected:['Вибрана група','Selected group','Выбранная группа','所選肌群'],mode:['Режим перегляду','View mode','Режим просмотра','檢視模式'],search:['Пошук назви м’яза','Find a muscle','Поиск названия мышцы','搜尋肌肉名稱'],title:['Анатомія руху','Anatomy of movement','Анатомия движения','動作解剖'],subtitle:['М’язи. Навантаження. Контроль.','Muscles. Load. Control.','Мышцы. Нагрузка. Контроль.','肌群・負荷・控制'],still:['Огляд м’язового навантаження','Muscle engagement preview','Обзор мышечной нагрузки','肌群參與預覽'],pending:['Візуальне приймання · анімації ще не розробляються','Visual acceptance · animations not in development yet','Визуальная приёмка · анимации ещё не разрабатываются','視覺驗收中・尚未製作動畫'],guide:['Виберіть вправу, щоб побачити задіяні м’язи.','Choose an exercise to explore its muscles.','Выберите упражнение, чтобы увидеть задействованные мышцы.','選擇運動以查看參與的肌群。'],neutral:['Незадіяні / стабілізатори','Inactive / stabilizers','Незадействованные / стабилизаторы','非主要肌群／穩定肌群'],loadnote:['Орієнтовна карта м’язів. Анімація та біомеханічна перевірка — після приймання оформлення.','Indicative muscle map. Animation and biomechanical review follow visual acceptance.','Ориентировочная карта мышц. Анимация и биомеханическая проверка — после приёмки оформления.','肌群圖僅供參考。動畫及生物力學驗證將於視覺驗收後進行。']
};
const anatomyNames={
 'rectus femoris':['Прямий м’яз стегна','Прямая мышца бедра','股直肌'], 'vastus lateralis':['Латеральний широкий м’яз стегна','Латеральная широкая мышца бедра','股外側肌'],'vastus medialis':['Медіальний широкий м’яз стегна','Медиальная широкая мышца бедра','股內側肌'],'vastus intermedius':['Проміжний широкий м’яз стегна','Промежуточная широкая мышца бедра','股中間肌'],
 'gluteus maximus':['Великий сідничний м’яз','Большая ягодичная мышца','臀大肌'],'gluteus medius':['Середній сідничний м’яз','Средняя ягодичная мышца','臀中肌'],'gluteus minimus':['Малий сідничний м’яз','Малая ягодичная мышца','臀小肌'],
 'biceps brachii':['Двоголовий м’яз плеча','Двуглавая мышца плеча','肱二頭肌'],'biceps femoris':['Двоголовий м’яз стегна','Двуглавая мышца бедра','股二頭肌'],'triceps brachii':['Триголовий м’яз плеча','Трёхглавая мышца плеча','肱三頭肌'],'pectoralis major':['Великий грудний м’яз','Большая грудная мышца','胸大肌'],'pectoralis minor':['Малий грудний м’яз','Малая грудная мышца','胸小肌'],'deltoid':['Дельтоподібний м’яз','Дельтовидная мышца','三角肌'],'trapezius':['Трапецієподібний м’яз','Трапециевидная мышца','斜方肌'],
 'semitendinosus':['Півсухожилковий м’яз','Полусухожильная мышца','半腱肌'],'semimembranosus':['Півперетинчастий м’яз','Полуперепончатая мышца','半膜肌'],'gastrocnemius':['Литковий м’яз','Икроножная мышца','腓腸肌'],'soleus':['Камбалоподібний м’яз','Камбаловидная мышца','比目魚肌'],'latissimus dorsi':['Найширший м’яз спини','Широчайшая мышца спины','背闊肌'],'rectus abdominis':['Прямий м’яз живота','Прямая мышца живота','腹直肌'],'external oblique':['Зовнішній косий м’яз живота','Наружная косая мышца живота','腹外斜肌'],'internal oblique':['Внутрішній косий м’яз живота','Внутренняя косая мышца живота','腹內斜肌'],'transversus abdominis':['Поперечний м’яз живота','Поперечная мышца живота','腹橫肌'],'serratus anterior':['Передній зубчастий м’яз','Передняя зубчатая мышца','前鋸肌'],'brachialis':['Плечовий м’яз','Плечевая мышца','肱肌'],'brachioradialis':['Плечопроменевий м’яз','Плечелучевая мышца','肱橈肌'],'tensor fasciae latae':['Натягувач широкої фасції стегна','Напрягатель широкой фасции бедра','闊筋膜張肌'],'iliacus':['Клубовий м’яз','Подвздошная мышца','髂肌'],'psoas major':['Великий поперековий м’яз','Большая поясничная мышца','腰大肌'],'sartorius':['Кравецький м’яз','Портняжная мышца','縫匠肌'],'gracilis':['Тонкий м’яз','Тонкая мышца','股薄肌'],'adductor magnus':['Великий привідний м’яз','Большая приводящая мышца','大收肌'],'adductor longus':['Довгий привідний м’яз','Длинная приводящая мышца','長收肌'],'adductor brevis':['Короткий привідний м’яз','Короткая приводящая мышца','短收肌'],'rhomboid major':['Великий ромбоподібний м’яз','Большая ромбовидная мышца','大菱形肌'],'rhomboid minor':['Малий ромбоподібний м’яз','Малая ромбовидная мышца','小菱形肌'],'teres major':['Великий круглий м’яз','Большая круглая мышца','大圓肌'],'teres minor':['Малий круглий м’яз','Малая круглая мышца','小圓肌'],'supraspinatus':['Надостьовий м’яз','Надостная мышца','棘上肌'],'infraspinatus muscle':['Підостьовий м’яз','Подостная мышца','棘下肌'],'subscapularis':['Підлопатковий м’яз','Подлопаточная мышца','肩胛下肌'],'tibialis anterior':['Передній великогомілковий м’яз','Передняя большеберцовая мышца','脛前肌'],'tibialis posterior':['Задній великогомілковий м’яз','Задняя большеберцовая мышца','脛後肌'],'calcaneal tendon':['П’яткове сухожилля','Пяточное сухожилие','跟腱'],'quadratus lumborum':['Квадратний м’яз попереку','Квадратная мышца поясницы','腰方肌'],'sternocleidomastoid':['Груднинно-ключично-соскоподібний м’яз','Грудино-ключично-сосцевидная мышца','胸鎖乳突肌'],'iliotibial tract':['Клубово-великогомілкове пасмо','Подвздошно-большеберцовый тракт','髂脛束']
};
const parts=[['long head',['довга головка','длинная головка','長頭']],['short head',['коротка головка','короткая головка','短頭']],['lateral head',['латеральна головка','латеральная головка','外側頭']],['medial head',['медіальна головка','медиальная головка','內側頭']],['clavicular part',['ключична частина','ключичная часть','鎖骨部']],['acromial part',['акроміальна частина','акромиальная часть','肩峰部']],['spinal part',['остьова частина','остистая часть','肩胛棘部']],['sternocostal part',['груднинно-реброва частина','грудино-рёберная часть','胸肋部']],['abdominal part',['черевна частина','брюшная часть','腹部']],['ascending part',['висхідна частина','восходящая часть','上行部']],['descending part',['низхідна частина','нисходящая часть','下行部']],['transverse part',['поперечна частина','поперечная часть','橫行部']]];
export function localizedStructure(name,locale){
 if(locale==='en')return name;
 const language=locale==='ru'?1:locale==='zh-Hant'?2:0, side=/\bleft\b/i.test(name)?['ліворуч','слева','左側'][language]:/\bright\b/i.test(name)?['праворуч','справа','右側'][language]:'';
 const base=name.replace(/\b(left|right)\s+/ig,'').toLowerCase();
 const exact=anatomyNames[base];
 if(exact)return exact[language]+(side?` · ${side}`:'');
 for(const [part,names] of parts){if(base.startsWith(part+' of ')){const muscle=anatomyNames[base.slice(part.length+4)];if(muscle)return `${muscle[language]} · ${names[language]}${side?' · '+side:''}`;}}
 const group=muscleGroup(name);return group?`${label(group.names,locale)}${side?' · '+side:''}`:name;
}
