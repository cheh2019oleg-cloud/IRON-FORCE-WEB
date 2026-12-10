# IRON ANATOMY — Інструкція запуску

## Статус реалізації

✅ **Модуль створено:** `public/anatomy-3d.html` (25.7 KB)  
✅ **Three.js r160:** Інтегровано через CDN  
✅ **40+ 3D mesh-об'єктів:** Анатомічна модель готова  
✅ **8 вправ з анімаціями:** Squat, Push-up, Pull-up, Deadlift та інші  
✅ **Підсвічування м'язів:** Primary/Secondary/Stabilizer  
✅ **Коміти:** d9e7208 → 855970f → 9f326e5  

## Проблема з Sandbox

Автоматичний запуск HTTP-сервера блокується Windows Sandbox:
- Python HTTP server: `spawn failed: 0x800700CB`
- PowerShell HttpListener: Не запускається в Sandbox
- Start-Process: Access denied

## Рішення: Запуск локально

### Варіант 1: Відкрити файл напряму

```powershell
cd "c:\Users\getma\Documents\IRON_FORCE\WEB\public"
start msedge.exe "file:///$PWD/anatomy-3d.html"
```

**Обмеження:** Three.js CDN модулі не завантажаться через CORS (file://)

### Варіант 2: Python HTTP server (поза Sandbox)

```powershell
cd "c:\Users\getma\Documents\IRON_FORCE\WEB\public"
python -m http.server 8080
```

Відкрити: **http://localhost:8080/anatomy-3d.html**

### Варіант 3: PowerShell HTTP server (поза Sandbox)

```powershell
cd "c:\Users\getma\Documents\IRON_FORCE\WEB\public"
powershell -ExecutionPolicy Bypass -File serve.ps1
```

Відкрити: **http://localhost:8080/**

### Варіант 4: Node.js (якщо встановлено)

```powershell
cd "c:\Users\getma\Documents\IRON_FORCE\WEB\public"
npx http-server -p 8080
```

### Варіант 5: VSCode Live Server

1. Відкрити `public/anatomy-3d.html` у VSCode
2. Правою кнопкою → "Open with Live Server"

## Перевірка функціоналу

Після запуску перевірити:

### 1. Завантаження моделі
- [ ] 3D модель людини відображається
- [ ] Всі частини тіла присутні
- [ ] Пропорції анатомічно коректні

### 2. Обертання
- [ ] Обертання мишею (лівою кнопкою + drag)
- [ ] Zoom (коліщатко миші)
- [ ] Pan (права кнопка + drag)
- [ ] Плавність руху

### 3. Підсвічування м'язів
- [ ] Вибір вправи змінює кольори м'язів
- [ ] Помаранчевий (#ff7315) - основні
- [ ] Жовтий (#ffc107) - допоміжні
- [ ] Блакитний (#4fc3f7) - стабілізатори
- [ ] Сірий (#666) - не задіяні

### 4. Анімації
- [ ] Кнопка "▶ Старт" запускає анімацію
- [ ] Присідання: опускання тазу
- [ ] Віджимання: рух грудей
- [ ] Підтягування: підйом тіла
- [ ] Станова тяга: нахил тулуба

### 5. Елементи керування
- [ ] Вибір вправи (dropdown)
- [ ] Режими: М'язи / Скелет / Комбінований
- [ ] Швидкість: 0.5x - 2.0x
- [ ] Пауза / Скидання

### 6. Візуальна якість
- [ ] Освітлення реалістичне
- [ ] Тіні відображаються
- [ ] Матеріали PBR
- [ ] Туман і grid на місці

## Скриншоти для приймання

Після запуску зробити:

1. **Вид спереду** - вправа "Присідання" з підсвіченими квадрицепсами
2. **Вид ззаду** - вправа "Станова тяга" з підсвіченими сідницями
3. **Вид збоку** - обертання на 90°
4. **Анімація** - процес виконання вправи
5. **UI панель** - всі елементи керування
6. **Режим скелета** - перемикання виду

## Технічні вимоги браузера

- **Chrome/Edge:** 90+ ✅
- **Firefox:** 88+ ✅
- **Safari:** 14+ ✅
- **WebGL:** Required ✅
- **ES Modules:** Required ✅
- **Internet:** Required (для Three.js CDN)

## Файли проєкту

```
public/
├── anatomy-3d.html       # Основний 3D модуль (25.7 KB)
├── anatomy.html          # Старий CSS варіант (deprecated)
└── serve.ps1            # PowerShell HTTP server

src/web/
├── anatomy.ts           # React компонент (для інтеграції)
└── anatomy.css.ts       # Стилі

IRON_ANATOMY_STATUS.md   # Детальний звіт
LAUNCH_INSTRUCTIONS.md   # Ця інструкція
```

## Наступні кроці

1. ✅ **Створено 3D модель**
2. ⏳ **Запуск та тестування** (потребує дій власника)
3. ⏳ **Скриншоти для приймання**
4. ⏳ **Візуальне приймання**
5. ⏳ **Інтеграція в основний бандл**
6. ⏳ **Локалізація 4 мовами**
7. ⏳ **Deployment**

## Відомі обмеження

- Sandbox блокує запуск серверів
- file:// протокол не підтримує ES modules
- Потрібен HTTP сервер для Three.js CDN
- Скриншоти потребують реального браузера

## Контакт

Гілка: **feature/iron-anatomy**  
Останній коміт: **9f326e5**  
Файл: `public/anatomy-3d.html`  

Модуль готовий до візуального приймання власником.
