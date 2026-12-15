# Авторизація Reading Club

Статус: затверджено концепцію, інтеграцію ще не налаштовано.

## Рішення
- Окремий проєкт Supabase, не база Академії.
- Єдиний спосіб входу першої версії: Telegram через OIDC (custom:telegram).
- GitHub Pages: https://siren-se.github.io/reading-club/ (запланована адреса, публікація ще не підтверджена).
- Профіль прив'язаний до UUID Supabase Auth, а не до змінюваного імені Telegram.
- Не запитуємо телефон, email або дозвіл на повідомлення для входу.

## Налаштування
1. Створити окремого бота через @BotFather.
2. Створити окремий проєкт Supabase після підтвердження організації та вартості.
3. У Supabase Auth Providers створити OIDC provider: custom:telegram; issuer https://oauth.telegram.org; scopes openid profile; email optional.
4. У BotFather Login Widget (OIDC) дозволити точний callback URL, показаний Supabase.
5. Ввести Telegram Client ID та Client Secret безпосередньо у Supabase Dashboard.
6. Налаштувати Site URL і точні redirect URLs; реалізувати PKCE, обробку помилок та вихід.
7. Перевірити перший вхід, повторний вхід і відновлення сесії на мобільному.

## Захист
- Bot token, OIDC client secret та Supabase secret/service_role key ніколи не публікуються у GitHub або клієнтському JS.
- Клієнт використовує лише publishable key.
- RLS на всіх відкритих таблицях; власник приватних записів визначається auth.uid().
- Перевірити доступ двох різних облікових записів до прогресу, нотаток та капсули часу.
- Не використовувати user_metadata для ролей або авторизації.
- Публічні дані сезону не містять EPUB або приватних даних читачів.

## Документація
- https://core.telegram.org/bots/telegram-login
- https://supabase.com/docs/guides/auth/custom-oauth-providers
