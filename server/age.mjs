// Єдина серверна вікова політика IRON FORCE.
// Джерело правди — account_birth_dates (повна дата, лише захищений запис власника).
// ai_profiles.birth_year — лише legacy-fallback для акаунтів, створених до 0033,
// і ніколи не перевизначає задану дату народження.
const datePattern = /^\d{4}-\d{2}-\d{2}$/;

function validDate(value) {
  return typeof value === "string" && datePattern.test(value) && Number.isFinite(Date.parse(value)) &&
    new Date(value).toISOString().slice(0, 10) === value;
}

export function ageOnDate(birthDate, now) {
  if (!validDate(birthDate)) return null;
  const today = new Date(now).toISOString().slice(0, 10);
  if (birthDate > today) return null;
  const age = Number(today.slice(0, 4)) - Number(birthDate.slice(0, 4)) - Number(today.slice(5) < birthDate.slice(5));
  return age <= 130 ? age : null;
}

export function ageCategoryOf(age) {
  if (age === null || age === undefined) return "unknown";
  if (age < 12) return "child";
  if (age < 18) return "teen";
  return "adult";
}

// SQL-фрагмент «користувач потенційно неповнолітній» для спискових запитів
// (пошук, рейтинги): об'єднання обох джерел — fail-closed в обидва боки.
// Надання привілеїв (accountAge) натомість визначає лише account_birth_dates.
export const minorSql = (userExpr) => `(
  EXISTS(SELECT 1 FROM account_birth_dates b WHERE b.user_id=${userExpr} AND b.birth_date > date('now','-18 years'))
  OR EXISTS(SELECT 1 FROM ai_profiles ap WHERE ap.user_id=${userExpr} AND ap.birth_year IS NOT NULL AND (CAST(strftime('%Y','now') AS INTEGER)-ap.birth_year) <= 18)
)`;

export async function accountAge(db, userId, now = Date.now()) {
  const [bd, legacy] = await Promise.all([
    db.prepare("SELECT birth_date FROM account_birth_dates WHERE user_id=?").bind(userId).first().catch(() => null),
    db.prepare("SELECT birth_year FROM ai_profiles WHERE user_id=?").bind(userId).first().catch(() => null),
  ]);
  const bdAge = bd?.birth_date ? ageOnDate(bd.birth_date, now) : null;
  const yearAge = legacy?.birth_year ? new Date(now).getUTCFullYear() - legacy.birth_year : null;
  // Fail-closed в обидва боки: неповнолітнім вважаємо, якщо будь-яке джерело каже «<18».
  // Зміна ai_profiles.birth_year не може «зробити» неповнолітнього повнолітнім,
  // бо account_birth_dates лишається чинним; дорослий може повернути birth_year
  // у відповідність до своєї дати, і тоді гейти відкриються.
  const byMinor = yearAge !== null && yearAge <= 18;
  const isMinor = (bdAge !== null && bdAge < 18) || byMinor;
  if (bdAge !== null) {
    return { birthDate: bd.birth_date, birthYear: Number(bd.birth_date.slice(0, 4)), age: bdAge, category: isMinor ? ageCategoryOf(Math.min(bdAge, yearAge ?? bdAge)) : "adult", isMinor, ageUnknown: false, source: "account" };
  }
  if (yearAge !== null) {
    if (yearAge >= 19) return { birthDate: null, birthYear: legacy.birth_year, age: yearAge, category: "adult", isMinor: false, ageUnknown: false, source: "legacy" };
    return { birthDate: null, birthYear: legacy.birth_year, age: yearAge <= 17 ? yearAge : null, category: yearAge <= 17 ? ageCategoryOf(yearAge) : "unknown", isMinor: true, ageUnknown: true, source: "legacy" };
  }
  return { birthDate: null, birthYear: null, age: null, category: "unknown", isMinor: false, ageUnknown: true, source: "none" };
}
