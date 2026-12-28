# Setup guide — put Comande online (about 30 minutes)

You need 3 free accounts: **GitHub** (you have it, the code is there), **Supabase** (the database and logins) and **Vercel** (the website).
Do the steps in order. Copy and paste carefully.

---

## Step 1 — Create the database (Supabase)

1. Go to **https://supabase.com** → **Start your project** → **Continue with GitHub**.
2. Click **New project**.
   - **Name:** `comande`
   - **Database password:** click *Generate a password* and **save it** somewhere safe (a password manager or a paper in the office).
   - **Region:** choose **Europe (Frankfurt)** — or another *Europe* region. Important for privacy law (GDPR): the data stays in the EU.
   - Plan: **Free**.
3. Click **Create new project** and wait 1–2 minutes.

## Step 2 — Create the tables (one copy-paste)

1. In GitHub, open the file **`supabase/migrations/20261103000000_init.sql`** of this project and click the **Copy raw file** button (two squares icon).
2. In Supabase, in the left menu, click **SQL Editor** → **New query**.
3. Paste everything and click **Run** (bottom right).
4. You must see **"Success. No rows returned"**. If you see an error, send it to me.

This creates the tables, the security rules, your full menu with the old prices, and the waiters **Mehdi** and **Nikola** with PIN **0000** (you will change the PINs later).

## Step 3 — Create the two logins

In Supabase, left menu: **Authentication** → **Users** → **Add user** → **Create new user**.

Do it **two times**:

| Login | Email (example) | Password | What it is for |
|---|---|---|---|
| Owner | your real email | a strong password, only for you | you see all the history, prices, waiters |
| Staff | `staff@hotelconcordia.it` (it does not need to be a real mailbox) | a "restaurant password" (at least 8 characters) | you type it **one time** on each tablet/phone |

For both: tick **Auto Confirm User**, then **Create user**.

Then close the door to strangers: **Authentication** → **Sign In / Providers** (or **Providers** → **Email**) → turn **off** "Allow new users to sign up" → **Save**.

## Step 4 — Give each login its role

Go back to **SQL Editor** → **New query**, paste this, **change the two emails** to yours, then **Run**:

```sql
select set_user_role('your-real-email@example.com', 'owner');
select set_user_role('staff@hotelconcordia.it', 'staff');
```

You must see "… is now owner" and "… is now staff".

## Step 5 — Copy the 2 keys you need

In Supabase, click **Project Settings** (gear icon, bottom left):

- **Data API** (or the green **Connect** button at the top) → copy the **Project URL** — it looks like `https://abcdefgh.supabase.co`.
- **API Keys** → copy the **Publishable key** (`sb_publishable_…`) — or, on older pages, the **anon public** key (a long text starting with `eyJ…`). Both work.

⚠️ **Never** copy the *secret* / *service_role* key into Vercel or anywhere public. The website only needs the publishable (anon) key — it is safe because the security rules protect the data.

## Step 6 — Put the website online (Vercel)

1. Go to **https://vercel.com** → **Sign Up** → **Continue with GitHub** (choose the free *Hobby* plan).
2. Click **Add New…** → **Project** → find **ordina-** → **Import**.
   - If you don't see it: click *Adjust GitHub App Permissions* and allow Vercel to see the repository.
3. **Framework Preset:** Vite (Vercel finds it by itself). Do not change the build settings.
4. Open **Environment Variables** and add these **3** lines (Name → Value):

   | Name | Value |
   |---|---|
   | `VITE_SUPABASE_URL` | the Project URL from step 5 |
   | `VITE_SUPABASE_ANON_KEY` | the publishable (anon) key from step 5 |
   | `VITE_STAFF_EMAIL` | the staff email from step 3, e.g. `staff@hotelconcordia.it` |

5. Click **Deploy**. Wait about 1 minute. 🎉
6. Vercel shows your link, like **`https://ordina-xxxx.vercel.app`**. This is **your website link**.
   - You can choose a nicer name: **Project → Settings → Domains → Edit** (e.g. `comande-concordia.vercel.app`).
   - The code is on the branch `claude/hotel-restaurant-pwa-uiqvd2`. If Vercel deploys a different branch, set it in **Project → Settings → Git → Production Branch**.

If you change an Environment Variable later, you must **Redeploy** (Deployments → ⋯ → Redeploy).

## Step 7 — First login as owner, change the PINs, import the old history

1. Open your website link on your computer → **Owner** → your email + password.
2. **Waiters** tab → for Mehdi and Nikola write a **new 4-number PIN** → **Save**. Add the other waiters.
3. **Import old history** tab → choose your file **`history-export.json`** → **Import 6 orders**.
   You will see "Done: 6 imported". Click **Dashboard** → 1 and 2 November have the old orders.
   (You can import the same file again: nothing is doubled.)

## Step 8 — Install on the tablet and phones

On each device, open the website link once:

1. Tap **Waiter device**, type the **restaurant password** (step 3) → **Log in**. This is needed only one time per device.
2. Install it like an app:
   - **Android (Chrome):** menu **⋮** → **Install app** (or *Add to Home screen*).
   - **iPad / iPhone (Safari):** **Share** button → **Add to Home Screen**.
3. Now waiters open it from the home screen and only use **name + PIN**.

---

## Step 9 — Reception screen + reception login + guests (one time)

1. **Supabase → SQL Editor → New query**: paste **`supabase/migrations/20261105000000_reception_screen.sql`** → **Run** → "Success" (skip if already done).
2. Again **New query**: paste **`supabase/migrations/20261106000000_reception_login_covers.sql`** → **Run** → "Success".
3. **Authentication → Users → Add user → Create new user**: email for example `reception@hotelconcordia.it`, a password for the reception, tick **Auto Confirm User** → **Create user**.
4. **SQL Editor → New query**, run: `select set_user_role('reception@hotelconcordia.it', 'reception');` → "… is now reception".
5. On the reception PC: follow **GUIDE.md → For the reception**.

## Step 10 — Rooftop tables + movable chairs (one time)

1. **Supabase → SQL Editor → New query**: paste **`supabase/migrations/20261107000000_rooftop_chairs.sql`** → **Run** → "Success".
2. In the app: **Owner → Menu & prices → Rooftop tables & chairs**:
   - for each physical table T1–T10 choose the **app table number** the waiters tap, tick **Active** (or untick = CLOSED) → **Save tables**;
   - check the chairs: the start is 26 on the rooftop + 5 in storage = 31. Correct the numbers if needed → **Save chair count**.

## Step 11 — Reception history (one time)

1. **Supabase → SQL Editor → New query**: paste **`supabase/migrations/20261108000000_reception_history.sql`** → **Run** → "Success".
2. Now the reception screen has **‹ Yesterday / a date / ›** at the top: reception can look at the orders of the **last 60 days** (only look — nothing can be changed). Waiters still see only today.

## Step 12 — Reception can charge on any day + "To charge" list (one time)

1. **Supabase → SQL Editor → New query**: paste **`supabase/migrations/20261109000000_reception_charge_any_day.sql`** → **Run** → "Success". (It already contains step 11: if you skipped step 11, run only this one.)
2. Now reception can tick **Charged ✓** on any day (a room often pays everything at check-out), sees every order **not charged yet** in the tab **To charge** (grouped by room, with **Charge all ✓** and **Print**), and a table with how many orders are charged / to charge. Waiters: unchanged, only today.

## Step 13 — New rooftop bar menu + table service € 2 per person (one time)

1. **Supabase → SQL Editor → New query**: paste **`supabase/migrations/20261110000000_new_menu_table_service.sql`** → **Run** → "Success".
2. The menu changes on every device: new cocktails, Gewürztraminer, Syrah, Prosecco, new wine prices. Old cocktails are only hidden (old orders keep them). Lunch dishes are not touched.
3. **Table service (coperto):** every order gets guests × € 2,00 by itself. The waiter can untick "Servizio al tavolo" for one table. The owner changes the price in **Menu & prices → Table service**.

## Good to know

- **Free plans:** Supabase Free has 500 MB of database — enough for many years of lunch orders. A free Supabase project is **paused after 7 days with no use** (for example when the restaurant is closed for the season). Nothing is lost: open supabase.com and click **Restore project**.
- **Backups:** export to Excel from the Owner dashboard (Month view → Export Excel) once a month and keep the file. That is your own copy.
- **Privacy (GDPR):** client names and room numbers are personal data. They are only visible after login, the data is in the EU, nothing is public, search engines are blocked. History is never deleted automatically: decide how long you want to keep it and write it in your hotel privacy notice. Only the owner can delete an order, and every delete is saved in the **Audit log**.
- **Lost phone/tablet:** change the staff password in Supabase (**Authentication → Users → ⋯ → Reset/Update password**), then log in again on the other devices.
- **For a developer:** see README.md.

## Step 14 — Final menu (one time)
1. Supabase → **SQL Editor** → **New query**.
2. Copy all of `supabase/migrations/20261111000000_final_menu.sql`, paste, **Run** → "Success".
3. Every tablet and phone shows the new menu by itself: new cocktails, the 6 pinse with their prices, final names.
   Dishes not on the new menu are only hidden (old orders keep them). Custom drinks ("… su misura") are not touched.
   Safe to run again.

## Step 15 — A reopened order keeps its day (one time)
1. Supabase → **SQL Editor** → **New query**.
2. Copy all of `supabase/migrations/20261113000000_reopen_keeps_day.sql`, paste, **Run** → "Success".
3. From now on, an order of an earlier day that the owner reopens and sends again is saved on its own day, not today. The waiter sees "Reopened order: it will be saved on …". Safe to run again.

## Step 16 — Bottle stock (one time)
1. First run Step 14 (`20261111000000_final_menu.sql`) if you haven't yet.
2. Supabase → **SQL Editor** → paste `supabase/migrations/20261114000000_bottle_stock.sql` → **Run**.
3. In the waiters' app, **Stock** now has a **Bottles** part (wines, champagne, beers). Every bottle sold takes one away by itself; a glass does not.
   "Nuovo conteggio del giorno" now resets only the dishes: the bottles stay.

## Step 17 — Dishes of the day, one pinsa counter (one time)
1. Supabase → **SQL Editor** → paste `supabase/migrations/20261125000000_daily_dishes_pinsa_stock.sql` → **Run**.
2. Adds Spaghetti cacio e pepe and Melanzane alla parmigiana (Piatto del giorno, € 13), makes every pinsa use ONE stock counter
   ("Pinsa (basi)": set it in Stock), and sets the portions of 25/11.

## Step 18 — Monthly staff schedule managed in the app (one time)
1. Supabase → **SQL Editor** → paste all of `supabase/migrations/20261126000000_staff_schedule.sql` → **Run** → "Success".
2. It creates the schedule tables and copies the months already in the app (November 2026, December 2026, 1 January 2027) exactly as they are.
   A month already saved in the database is never overwritten, so the file is safe to run again.
3. Close and reopen the app. **Owner → Turni / Schedule** now shows the months; the waiters see the whole team in **☰ → Turni del personale**.
   Nothing changes for the reception.
4. Before this step the app keeps using the months written in `src/schedule.js` (as before), so the order does not matter.

## Step 19 — Purchase costs & margins (one time)
1. Supabase → **SQL Editor** → paste all of `supabase/migrations/20261127000000_purchase_costs.sql` → **Run** → "Success".
2. It only ADDS three owner-only tables (`item_costs`, `item_finance`, `finance_settings`) and four owner-only functions.
   Menu prices, orders, order lines, the staff schedule and the QR menu are not touched. Safe to run again.
3. No VAT rate and no cost are filled in: the owner writes them in **Owner → Costs & margins**.
   Until the rates are marked "confirmed by the commercialista", every margin is shown as **PROVISIONAL**.
4. Waiters and reception cannot read any cost (tested). Before this step the tab says "not installed" and the rest of the app works as before.

## Step 20 — Reception sees the staff schedule (one time, read only)
1. Supabase → **SQL Editor** → paste all of `supabase/migrations/20261128000000_reception_reads_schedule.sql` → **Run** → "Success".
2. It only adds two READ rules: the reception login can see the schedule. Only the owner can change it (unchanged). Safe to run again.
3. The reception screen shows **Chi lavora oggi** and the button **📅 Turni del personale** (whole team, this month and next).
   Before this step the box says "No schedule for this month yet" on the reception PC; nothing else changes.

## Step 21 — Guests order to their room from the QR menu (one time)
1. Supabase → **SQL Editor** → **New query** → paste all of `supabase/migrations/20261228000000_room_orders.sql` → **Run** → "Success".
   It only ADDS a table (`room_requests`) and functions. Orders, menu, prices and stock are not changed. Safe to run again.
2. Nothing else on Vercel: at the next upload the QR menu gets the database address and the **public** key by itself
   (file `rooftop/config.js`, written at build time from `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`). Never the secret key: the build stops if it sees one.
   - Only if the QR menu is published on **Cloudflare** (wrangler.jsonc) instead of Vercel: write the same two values in `public/rooftop/config.js`:
     `window.ROOM_CFG = { url: 'https://YOUR-PROJECT.supabase.co', key: 'your-anon-or-publishable-key' };`
3. Hours: **17:00 – 01:00** (Rome time), checked by the database. To change them: SQL Editor →
   `update settings set value = '{"from":"17:00","to":"01:00"}' where key = 'room_hours';`
4. Room service fee: the same as in the app (`room_fee`, now € 10). Table service (coperto) is NOT added to room orders.
5. Dish photos: only **real photos of our dishes**. Put them in `public/rooftop/media/dishes/<dish code>.jpg` and add the code to the `PHOTOS` list at the top of `public/rooftop/room-order.js`. Without a photo the dish is shown as an elegant text line.
6. It is installed **switched OFF**: guests do not see the button. Test first with the secret link
   **`<your app address>/rooftop/?room=101&prova=1`** (works at any hour; the button and the waiters' card show 🧪 TEST).
   Confirmed tests are saved with the note "🧪 PROVA (da cancellare)": delete them in the history afterwards, or press **Decline**.
7. Switch ON for guests: SQL Editor → `update settings set value = 'true' where key = 'room_orders_live';`
   Switch OFF again: the same with `'false'`.

## Step 22 — Room orders: arrival time + tracker, QR menu in 6 languages

Run once in Supabase → SQL Editor (safe to run again; nothing is deleted):
`supabase/migrations/20261229000000_room_tracker.sql`
— or on the phone: `supabase/phone/room-part5.sql`, then `room-part6.sql`.

- Waiter: **Confirm** → choose the time (10 / 15 / 20 / 30 / 45 / 60 min). The guest sees a live tracker with the arrival time.
- QR menu: language menu at the top: Italiano, English, Français, Español, Deutsch, Русский.
  Texts for French, Spanish, German and Russian are in `public/rooftop/i18n.js` (menu page) and `public/rooftop/room-order.js` (ordering).
- Before opening time the "Order to your room" button is locked with "Kitchen opens at 17:00 😊"; it unlocks by itself at 17:00 (from the `room_hours` setting).
