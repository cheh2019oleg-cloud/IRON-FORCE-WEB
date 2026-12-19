"""FINAL ACCEPTANCE patches for the preserved main-app bundle.

The original main App source is not in this repository (see
reference/assets.json: staging bytes preserved in commit 59fa27f); the
minified bundle in public/assets is the shipped artifact. These surgical,
assert-checked replacements implement:
  * OWNER (server-confirmed isOwner flag) -> /admin after email/Google login
  * header button "ADMIN CENTER" instead of the athlete cabinet for OWNER
  * account-settings danger zone: permanent-delete wording, localized
    confirmation words (DELETE/ВИДАЛИТИ/УДАЛИТЬ/刪除), final confirm dialog,
    cancel button, red danger styling hooks
Run after every web build. Idempotent: refuses to patch twice.
"""
import glob
from pathlib import Path

root = Path(__file__).resolve().parents[1]
bundle_path = sorted((root / "public/assets").glob("index-*.js"))[0]
source = bundle_path.read_text(encoding="utf-8")

replacements = [
    (
        "login done -> owner redirect",
        "done:e=>{a(e),l(!1),f(null),ne(v)}",
        "done:e=>{a(e),l(!1),f(null),e?.isOwner?mpGo('/admin'):ne(v)}",
    ),
    (
        "header ADMIN CENTER button for owner",
        "className:`button primary header-join`,onClick:()=>ne(),children:[x(`account`)",
        "className:`button primary header-join`,onClick:()=>i?.isOwner?mpGo('/admin'):ne(),children:[i?.isOwner?'ADMIN CENTER':x(`account`)",
    ),
    (
        "delete label permanent",
        "deleteAccount:[`Видалити акаунт`,`Delete account`,`Удалить аккаунт`,`刪除帳號`]",
        "deleteAccount:[`Видалити акаунт назавжди`,`Delete account permanently`,`Удалить аккаунт навсегда`,`永久刪除帳號`]",
    ),
    (
        "delete hint + new keys",
        "deleteAccountHint:[`Ця дія видалить ваш акаунт і пов’язані дані. Для підтвердження введіть пароль і DELETE.`,`This removes your account and related data. Enter your password and DELETE to confirm.`,`Действие удалит аккаунт и связанные данные. Для подтверждения введите пароль и DELETE.`,`此操作會刪除帳號及相關資料。輸入密碼和 DELETE 以確認。`],deleteConfirmation:",
        "deleteAccountHint:[`Ви збираєтеся назавжди видалити свій обліковий запис IRON FORCE. Ваші персональні дані, тренувальна історія, програми та інші особисті матеріали будуть видалені. Цю дію неможливо скасувати. Для підтвердження введіть пароль і слово ВИДАЛИТИ.`,`You are about to permanently delete your IRON FORCE account. Your personal data, training history, programs and other personal materials will be deleted. This action cannot be undone. To confirm, enter your password and the word DELETE.`,`Вы собираетесь навсегда удалить свою учётную запись IRON FORCE. Ваши персональные данные, тренировочная история, программы и другие личные материалы будут удалены. Это действие невозможно отменить. Для подтверждения введите пароль и слово УДАЛИТЬ.`,`你即將永久刪除 IRON FORCE 帳戶。你的個人資料、訓練歷史、計畫及其他個人資料將被刪除。此操作無法復原。請輸入密碼並輸入「刪除」以確認。`],dangerZone:[`Небезпечна зона`,`Danger zone`,`Опасная зона`,`危險區域`],deleteFinalConfirm:[`Остаточно видалити обліковий запис?`,`Permanently delete the account?`,`Окончательно удалить учётную запись?`,`確定要永久刪除帳戶嗎？`],deleteConfirmation:",
    ),
    (
        "danger zone section",
        "(0,O.jsxs)(`div`,{className:`functional-actions`,children:[(0,O.jsx)(`a`,{className:`button secondary`,href:`/api/v1/account/export`,children:t(`exportData`)}),(0,O.jsx)(`button`,{className:`button secondary`,onClick:()=>u(e=>!e),children:t(`deleteAccount`)})]})",
        "(0,O.jsxs)(`div`,{className:`danger-zone`,children:[(0,O.jsx)(`h3`,{children:t(`dangerZone`)}),(0,O.jsxs)(`div`,{className:`functional-actions`,children:[(0,O.jsx)(`a`,{className:`button secondary`,href:`/api/v1/account/export`,children:t(`exportData`)}),(0,O.jsx)(`button`,{className:`button danger`,onClick:()=>u(e=>!e),children:t(`deleteAccount`)})]})]})",
    ),
    (
        "final confirm dialog (ev param: t is the event there, translator is t)",
        "onSubmit:t=>{t.preventDefault();let r=Object.fromEntries(new FormData(t.currentTarget));c.run(async()=>{await e(`account/delete`,`POST`,r),n()})}",
        "onSubmit:ev=>{ev.preventDefault();let r=Object.fromEntries(new FormData(ev.currentTarget));window.confirm(t(`deleteFinalConfirm`))&&c.run(async()=>{await e(`account/delete`,`POST`,r),n()})}",
    ),
    (
        "localized confirmation word pattern",
        "pattern:`DELETE`",
        "pattern:`(DELETE|ВИДАЛИТИ|УДАЛИТЬ|刪除)`",
    ),
    (
        "danger submit + cancel button",
        "(0,O.jsx)(`button`,{className:`button secondary`,disabled:c.busy,children:t(`deleteAccount`)})]}),(0,O.jsx)(A,",
        "(0,O.jsx)(`button`,{className:`button danger`,disabled:c.busy,children:t(`deleteAccount`)}),(0,O.jsx)(`button`,{className:`button secondary`,type:`button`,disabled:c.busy,onClick:()=>u(!1),children:t(`cancel`)})]}),(0,O.jsx)(A,",
    ),
]

for label, old, new in replacements:
    count = source.count(old)
    if count != 1:
        raise SystemExit(f"patch '{label}' expected exactly 1 occurrence, found {count}")
    source = source.replace(old, new)
    print(f"patched: {label}")

bundle_path.write_text(source, encoding="utf-8")
print(f"bundle patched: {bundle_path.name}")

css_path = sorted((root / "public/assets").glob("index-*.css"))[0]
css = css_path.read_text(encoding="utf-8")
rule = ".danger-zone{border:1px solid var(--destructive,#c81e1e);border-radius:var(--radius,12px);padding:16px;margin-top:20px}.danger-zone>h3{color:var(--destructive,#c81e1e);margin-top:0}"
if ".danger-zone" not in css:
    css_path.write_text(css + "\n" + rule + "\n", encoding="utf-8")
    print(f"css patched: {css_path.name}")
else:
    print("css already contains .danger-zone")
