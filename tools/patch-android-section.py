"""FINAL patches for the #android landing section in the preserved bundle.

The original main App source is not in this repository (see
reference/assets.json); the minified bundle in public/assets is the shipped
artifact. module-pages.ts (compiled separately) renders the section; this
script, run after every web build, replaces the stale "under development /
mockups" dictionary entries with the final 1.0.0 release texts (all four
locales) and appends the section CSS. Idempotent: refuses to patch twice.
"""
import glob
from pathlib import Path

root = Path(__file__).resolve().parents[1]
bundle_path = sorted((root / "public/assets").glob("index-*.js"))[0]
source = bundle_path.read_text(encoding="utf-8")

INSTALL = [
    "Встановлення: завантажте APK, відкрийте файл і дозвольте встановлення з цього джерела, коли Android запитає. Перед встановленням звірте SHA-256 нижче з хешем завантаженого файлу.",
    "Install: download the APK, open the file and allow installation from this source when Android asks. Before installing, compare the SHA-256 below with the hash of your downloaded file.",
    "Установка: скачайте APK, откройте файл и разрешите установку из этого источника, если Android спросит. Перед установкой сверьте SHA-256 ниже с хешем скачанного файла.",
    "安裝：下載 APK 後開啟檔案，並在 Android 詢問時允許從此來源安裝。安裝前請將下方 SHA-256 與下載檔案的雜湊值比對。",
]
ENTRIES = {
    "androidReady": ["Доступно для Android", "Available for Android", "Доступно для Android", "Android 版已推出"],
    "androidDetail": [
        "IRON FORCE 1.0.0 для Android — ваші тренування, IRON AI, тренер і кімнати завжди під рукою, у тій самій екосистемі, що й на сайті.",
        "IRON FORCE 1.0.0 for Android — your workouts, IRON AI, coach and rooms always at hand, in the same ecosystem as the website.",
        "IRON FORCE 1.0.0 для Android — ваши тренировки, IRON AI, тренер и комнаты всегда под рукой, в той же экосистеме, что и на сайте.",
        "IRON FORCE 1.0.0 Android 版 — 您的訓練、IRON AI、教練與房間隨身相伴，與網站共用同一生態系統。",
    ],
    "androidMeta": [
        "Версія 1.0.0 · 116 146 039 байт · Android 9.0 або новіша · Реліз 13.12.2026",
        "Version 1.0.0 · 116,146,039 bytes · Android 9.0 or newer · Released 13.12.2026",
        "Версия 1.0.0 · 116 146 039 байт · Android 9.0 или новее · Релиз 13.12.2026",
        "版本 1.0.0 · 116146039 位元組 · Android 9.0 以上 · 發行於 2026年12月13日",
    ],
    "androidDownload": ["Завантажити IRON FORCE APK", "Download IRON FORCE APK", "Скачать IRON FORCE APK", "下載 IRON FORCE APK"],
    "androidInstall": INSTALL,
    "androidSync": [
        "Один акаунт для сайту й застосунку: увійдіть у застосунку тим самим email і паролем, що й на broadsai.pp.ua. Тренування, програми та профіль синхронізуються в обидва боки, а завершені тренування без мережі потраплять на сервер після підключення.",
        "One account for the website and the app: sign in with the same email and password as on broadsai.pp.ua. Workouts, programs and your profile sync both ways, and workouts finished offline reach the server after you reconnect.",
        "Один аккаунт для сайта и приложения: войдите с тем же email и паролем, что на broadsai.pp.ua. Тренировки, программы и профиль синхронизируются в обе стороны, а завершённые без сети тренировки дойдут до сервера после подключения.",
        "網站與應用程式共用同一帳戶：請使用與 broadsai.pp.ua 相同的電子郵件與密碼登入。訓練、計畫與個人資料雙向同步，離線完成的訓練會在重新連線後上傳至伺服器。",
    ],
    "androidUpdate": [
        "Перевірка оновлень: нові версії та їхній SHA-256 публікуються на цій сторінці та в релізах GitHub. Порівняйте версію встановленого застосунку з вказаною вище — якщо вийшла новіша, завантажте її та встановіть поверх (дані збережуться).",
        "Checking for updates: new versions and their SHA-256 are published on this page and in GitHub releases. Compare your installed app version with the one above — if a newer one is out, download it and install over the old one (your data is preserved).",
        "Проверка обновлений: новые версии и их SHA-256 публикуются на этой странице и в релизах GitHub. Сравните версию установленного приложения с указанной выше — если вышла новее, скачайте её и установите поверх (данные сохранятся).",
        "檢查更新：新版本及其 SHA-256 會發布於此頁面與 GitHub 發行版。請將已安裝應用程式的版本與上方比對；如有新版，請下載並覆蓋安裝（資料會保留）。",
    ],
    "androidConcept": INSTALL,
    "androidAlt": [
        "Справжній скріншот застосунку IRON FORCE для Android: головний екран зі статистикою тренувань.",
        "Real screenshot of the IRON FORCE Android app: home screen with training statistics.",
        "Настоящий скриншот приложения IRON FORCE для Android: главный экран со статистикой тренировок.",
        "IRON FORCE Android 應用程式的真實螢幕截圖：含訓練統計的主畫面。",
    ],
    "androidAiAlt": [
        "Скріншот сторінки IRON AI у застосунку Android.",
        "Screenshot of the IRON AI page in the Android app.",
        "Скриншот страницы IRON AI в приложении Android.",
        "Android 應用程式中 IRON AI 頁面的螢幕截圖。",
    ],
    "androidCoachAlt": [
        "Скріншот кабінету тренера у застосунку Android.",
        "Screenshot of the Coach Center in the Android app.",
        "Скриншот кабинета тренера в приложении Android.",
        "Android 應用程式中教練中心的螢幕截圖。",
    ],
    "androidRoomAlt": [
        "Скріншот IRON ROOM у застосунку Android.",
        "Screenshot of IRON ROOM in the Android app.",
        "Скриншот IRON ROOM в приложении Android.",
        "Android 應用程式中 IRON ROOM 的螢幕截圖。",
    ],
}

SHORT_OLD = "android:[`Android-застосунок розробляється окремо.`,`The Android app is being developed separately.`,`Android-приложение разрабатывается отдельно.`,`Android 應用程式正在獨立開發。`]"
SHORT_NEW = "android:[`Застосунок IRON FORCE 1.0.0 для Android уже доступний.`,`The IRON FORCE 1.0.0 Android app is now available.`,`Приложение IRON FORCE 1.0.0 для Android уже доступно.`,`IRON FORCE 1.0.0 Android 應用程式現已推出。`]"
short_changed = False
if SHORT_OLD in source:
    source = source.replace(SHORT_OLD, SHORT_NEW)
    short_changed = True
    print("patched: android short card text")
elif SHORT_NEW not in source:
    raise SystemExit("android short entry not found in expected old or new form")

if "androidReady" in source:
    if short_changed:
        bundle_path.write_text(source, encoding="utf-8")
        print(f"bundle patched: {bundle_path.name} (android short text)")
    else:
        print("bundle already patched (androidReady present)")
    css_path = sorted((root / "public/assets").glob("index-*.css"))[0]
    css = css_path.read_text(encoding="utf-8")
    if ".android-shots" not in css:
        rule = (
            ".android-final .android-meta{font-weight:600}"
            ".android-download{display:inline-block;margin:8px 0}"
            ".android-sha{display:block;word-break:break-all;font-family:ui-monospace,Consolas,monospace;font-size:.78em;opacity:.85;margin:6px 0 14px}"
            ".android-shots{display:grid;grid-template-columns:1fr 1fr;gap:12px;align-content:start}"
            ".android-shots img{width:100%;height:auto;border-radius:var(--radius,12px)}"
            "@media (max-width:640px){.android-shots{grid-template-columns:1fr}}"
        )
        css_path.write_text(css + "\n" + rule + "\n", encoding="utf-8")
        print(f"css patched: {css_path.name}")
    raise SystemExit(0)

start_marker = "androidDetail:["
end_marker = ",trainingLinks:["
start = source.find(start_marker)
end = source.find(end_marker)
if start < 0 or end < 0 or not start < end:
    raise SystemExit(f"android dictionary slice not found (start={start}, end={end})")
old_slice = source[start:end]
for stale in ("розробляється окремо", "being developed separately", "Макети інтерфейсу", "interface mockups", "концептами спортивного"):
    if stale not in old_slice:
        raise SystemExit(f"expected stale android text missing from slice: {stale}")

def entry(key, values):
    body = ",".join("`" + v.replace("`", "") + "`" for v in values)
    return f"{key}:[{body}]"

block = ",".join(entry(k, v) for k, v in ENTRIES.items())
source = source[:start] + block + source[end:]
bundle_path.write_text(source, encoding="utf-8")
print(f"bundle patched: {bundle_path.name} (android dictionary slice {end - start} -> {len(block)} chars)")

css_path = sorted((root / "public/assets").glob("index-*.css"))[0]
css = css_path.read_text(encoding="utf-8")
rule = (
    ".android-final .android-meta{font-weight:600}"
    ".android-download{display:inline-block;margin:8px 0}"
    ".android-sha{display:block;word-break:break-all;font-family:ui-monospace,Consolas,monospace;font-size:.78em;opacity:.85;margin:6px 0 14px}"
    ".android-shots{display:grid;grid-template-columns:1fr 1fr;gap:12px;align-content:start}"
    ".android-shots img{width:100%;height:auto;border-radius:var(--radius,12px)}"
    "@media (max-width:640px){.android-shots{grid-template-columns:1fr}}"
)
if ".android-shots" not in css:
    css_path.write_text(css + "\n" + rule + "\n", encoding="utf-8")
    print(f"css patched: {css_path.name}")
else:
    print("css already contains .android-shots")
