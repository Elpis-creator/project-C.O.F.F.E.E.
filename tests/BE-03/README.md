# Перевірки BE-03

Запускайте з кореня fork у PowerShell. Потрібні Git, .NET SDK 10, dotnet-ef 10, Node.js 24+ з npm і Docker Compose v2. Для Docker Engine потрібен окремий дозвіл. Використовуйте тільки локальний coffee-v2 з тестовим товаром і доступними портами. [Безпечний запуск](../../docs/PROJECT_CONTEXT.md).

## Перевірки без зміни бази

```powershell
dotnet build Backend/project-coffee.csproj
dotnet ef migrations has-pending-model-changes --project Backend/project-coffee.csproj
dotnet list Backend/project-coffee.csproj package --vulnerable --include-transitive
npm.cmd --prefix Frontend ci --ignore-scripts --no-audit
npm.cmd --prefix Frontend audit
npm.cmd --prefix Frontend run build
npm.cmd --prefix Frontend run lint
node tests/BE-03/config.mjs
node tests/BE-03/history.mjs
node tests/BE-03/startup.mjs
node tests/BE-03/schemas.mjs
node tests/BE-03/services.mjs
git diff --check
git diff --cached --check
```

- config перевіряє індекс, робочі файли й наявність .env.local. Старий .env не потрібен. Не відновлюйте секрети з історії.
- history аналізує додані рядки текстових змін локальних посилань. Виводить лише тип, шлях і SHA. Переглядайте можливі хибні збіги. Виявлення в історії залишаться після видалення з індексу.
- startup запускає окремі процеси з тестовими ключами на локальному порту. Слабкий пароль перевіряється в Development і Production до підключення до БД. Перевірки строку дії та підпису виконуються в Production. Журнал подій вимкнений тільки для тестових процесів.
- schemas перевіряє позитивні й негативні сценарії входу та реєстрації після оновлення Zod.
- services потребує запущеного coffee-v2. Перевіряє синтаксис Compose, HTTP, CORS, Redis, міграцію, CHECK і відсутність тимчасових користувачів.

## Тести з тимчасовими даними

Переконайтеся, що порт 8081 обслуговує саме Backend з БД coffee-v2. Не використовуйте виробниче середовище.

```powershell
node tests/BE-03/auth.mjs
node tests/BE-03/regression.mjs
node tests/BE-03/services.mjs
```

Auth реєструє унікального користувача BE03, перевіряє вхід, cookie, доступ і refresh. Видаляє свій запис за ID та адресою. Сценарій регресії викликає [BE-02](../BE-02/README.md), копіює результати у report-evidence/BE-03 та відновлює попередні таблиці BE-02. Без адміністратора два сценарії SKIP. Тільки за окремим дозволом на конкретний запуск використовуйте `node tests/BE-03/regression.mjs --temporary-admin` замість звичайної команди. Наприкінці перевірте очищення. Не видаляйте користувачів за одним лише префіксом.

Код виходу 1 або FAIL потребує перевірки. У таблицях регресії групи C, O, X, D, S містять відповідно кількість PASS, FAIL, SKIP. Не зберігайте відповіді авторизації, журнали з секретами або розгорнуту конфігурацію Compose.
