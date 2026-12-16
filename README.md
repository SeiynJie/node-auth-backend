# Node Auth Backend (Register & Login) — Node.js + XAMPP (Apache + MySQL)

A small REST API that lets users **register** and **log in**. User data is stored in a MySQL database
run by XAMPP. Passwords are stored as secure hashes (bcrypt), never as plain text. Logging in returns a
token (JWT) that proves who you are.

**User fields stored:** `username`, `password`, `firstname`, `lastname`, `address`, `createdat`, `updatedat`
(`createdat` and `updatedat` are filled in automatically by MySQL).

---

## Table of contents
1. [What you need to install](#1-what-you-need-to-install)
2. [Start Apache and MySQL (XAMPP)](#2-start-apache-and-mysql-xampp)
3. [Create the database](#3-create-the-database)
4. [Get the project and configure it](#4-get-the-project-and-configure-it)
5. [Run the server](#5-run-the-server)
6. [Test the API (demo)](#6-test-the-api-demo)
7. [API reference](#7-api-reference)
8. [Troubleshooting](#8-troubleshooting)
9. [Presentation script](#9-presentation-script)
10. [Project files](#10-project-files)

---

## 1. What you need to install

Do this once per computer.

| Software | Where to get it | Notes |
|---|---|---|
| **XAMPP** | https://www.apachefriends.org/ | Gives you Apache + MySQL (MariaDB) + phpMyAdmin. Install with default options to `C:\xampp`. |
| **Node.js (LTS)** | https://nodejs.org/ | Pick the **LTS** button. Keep defaults (this also installs `npm`). |
| **Postman** (optional) | https://www.postman.com/downloads/ | Easiest way to show the API visually. You can also use PowerShell (shown below). |

Check Node installed correctly — open **PowerShell** and run:

```powershell
node -v
npm -v
```

Both should print a version number. If you get "not recognized", restart your computer and try again.

---

## 2. Start Apache and MySQL (XAMPP)

1. Open **XAMPP Control Panel** (Start menu → type `XAMPP`).
2. Click **Start** next to **Apache**.
3. Click **Start** next to **MySQL**.
4. Both rows should turn **green**. MySQL shows port **3306**, Apache shows **80, 443**.

> Leave the XAMPP Control Panel open the whole time. If MySQL is stopped, the API cannot save or find users.

---

## 3. Create the database

You only do this once per computer.

1. Open a browser and go to **http://localhost/phpmyadmin**
   (this page is served by Apache — that is why Apache must be running).
2. Click the **Import** tab at the top.
3. Click **Choose File** and select `database.sql` from this project folder.
4. Scroll down and click **Import** (or **Go**).
5. You should see a green "Import has been successfully finished" message.
6. On the left side you will now see a database called **`node_auth`** with a table **`users`**.

Alternative: click the **SQL** tab, paste the contents of `database.sql`, click **Go**.

---

## 4. Get the project and configure it

1. Put the project folder somewhere easy, e.g. `C:\Users\<you>\Desktop\node-auth-backend`
   (copy the folder, or clone it — needs Git from https://git-scm.com/):

```powershell
git clone https://github.com/SeiynJie/node-auth-backend.git
cd node-auth-backend
```

2. Open **PowerShell** inside the project folder.
   Easy way: open the folder in File Explorer, click the address bar, type `powershell`, press Enter.
3. Install the dependencies (downloads the `node_modules` folder):

```powershell
npm install
```

4. Create your settings file by copying the example:

```powershell
Copy-Item .env.example .env
```

5. Open `.env` in Notepad. The defaults already match a fresh XAMPP install:

```
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=
DB_NAME=node_auth
JWT_SECRET=change-me-to-a-long-random-string
PORT=3000
```

- Leave `DB_PASSWORD=` empty unless you set a MySQL root password in XAMPP.
- Change `JWT_SECRET` to any long random text (optional for a demo, required for real use).

---

## 5. Run the server

```powershell
npm start
```

You should see:

```
Server running at http://localhost:3000
Connected to MySQL database: node_auth
```

If you see `Could NOT connect to MySQL`, go to [Troubleshooting](#8-troubleshooting).

Keep this PowerShell window open while presenting. To stop the server press **Ctrl + C**.

Quick check: open **http://localhost:3000** in a browser — it shows `{"message":"Node auth API is running"}`.

---

## 6. Test the API (demo)

Open a **second** PowerShell window (the first one is running the server).

### 6.1 Register a user

```powershell
Invoke-RestMethod -Method Post -Uri http://localhost:3000/api/register -ContentType "application/json" -Body '{"username":"juan","password":"secret123","firstname":"Juan","lastname":"Dela Cruz","address":"123 Rizal St, Manila"}'
```

Expected: `message: Registered successfully` plus the user (id, names, address, createdat, updatedat — **no password**).

### 6.2 Log in

```powershell
$login = Invoke-RestMethod -Method Post -Uri http://localhost:3000/api/login -ContentType "application/json" -Body '{"username":"juan","password":"secret123"}'
$login
```

Expected: `message: Login successful`, a long `token`, and the user details.

### 6.3 Use the token to get "my profile"

```powershell
Invoke-RestMethod -Uri http://localhost:3000/api/me -Headers @{ Authorization = "Bearer $($login.token)" }
```

Expected: the logged-in user's details.

### 6.4 Show the error handling

Wrong password → **401 Invalid username or password**:

```powershell
Invoke-RestMethod -Method Post -Uri http://localhost:3000/api/login -ContentType "application/json" -Body '{"username":"juan","password":"wrong"}'
```

Same username again → **409 Username already taken** (run the command from 6.1 a second time).

Missing fields → **400 Missing fields: ...**:

```powershell
Invoke-RestMethod -Method Post -Uri http://localhost:3000/api/register -ContentType "application/json" -Body '{"username":"maria"}'
```

### 6.5 Show the data in the database

Go to **http://localhost/phpmyadmin** → `node_auth` → `users` → **Browse**.
Point out that the `password` column holds a hash like `$2a$10$...`, not the real password,
and that `createdat` / `updatedat` were filled automatically.

### Using Postman instead
1. New request → method **POST** → URL `http://localhost:3000/api/register`.
2. **Body** tab → **raw** → choose **JSON** → paste:
   `{"username":"juan","password":"secret123","firstname":"Juan","lastname":"Dela Cruz","address":"123 Rizal St, Manila"}`
3. Click **Send**.
4. For login, same steps with URL `http://localhost:3000/api/login` and body `{"username":"juan","password":"secret123"}`. Copy the `token` from the response.
5. For `/api/me`: method **GET**, URL `http://localhost:3000/api/me`, **Authorization** tab → type **Bearer Token** → paste the token → **Send**.

### 6.6 Automated Postman test run (proof that everything works)

`postman_collection.json` contains 8 requests with 17 automatic checks: register, duplicate username,
missing fields, login, wrong password, profile with token and profile without token.
The server must be running (`npm start`).

**In the Postman app:**
1. Open Postman → **Import** (top left) → choose `postman_collection.json` from the project folder.
2. In the left sidebar, hover over **Node Auth Backend** → click **⋯** → **Run collection**.
3. Keep the default order and click **Run Node Auth Backend**.
4. Every check should show green **PASS** (17 passed, 0 failed). Click a request to see its response.
   The collection makes a new username on every run, so you can run it again as often as you like.

**From the terminal (also creates an HTML report):**

```powershell
npx -y -p newman -p newman-reporter-htmlextra newman run postman_collection.json -r "cli,htmlextra" --reporter-htmlextra-export test-report.html
```

Then open `test-report.html` in a browser. It is a dashboard showing every request, response and check.

---

## 7. API reference

Base URL: `http://localhost:3000`

| Method | Endpoint | Body (JSON) | Success | Errors |
|---|---|---|---|---|
| GET | `/` | — | 200 status message | — |
| POST | `/api/register` | `username`, `password` (min 6 chars), `firstname`, `lastname`, `address` — all required | 201 `{ message, user }` | 400 missing/invalid fields, 409 username taken |
| POST | `/api/login` | `username`, `password` | 200 `{ message, token, user }` | 400 missing fields, 401 wrong credentials |
| GET | `/api/me` | — (header `Authorization: Bearer <token>`) | 200 `{ user }` | 401 bad/missing/expired token |

Tokens expire after **1 hour** — just log in again.

---

## 8. Troubleshooting

| Problem | Cause | Fix |
|---|---|---|
| `Could NOT connect to MySQL: ECONNREFUSED` | MySQL is not running | XAMPP Control Panel → **Start** MySQL |
| Postman/API returns **500 Server error** (register/login fail, "Server is running" passes) | MySQL stopped (e.g. after a PC restart) | XAMPP Control Panel → **Start** MySQL, then rerun. No need to restart Node |
| `ER_BAD_DB_ERROR` | Database not created | Do [step 3](#3-create-the-database) |
| `ER_ACCESS_DENIED_ERROR` | Wrong MySQL user/password | Fix `DB_USER` / `DB_PASSWORD` in `.env` |
| `ER_NO_SUCH_TABLE` | Table missing | Re-import `database.sql` |
| MySQL won't start in XAMPP (port 3306 busy) | Another MySQL is installed/running | Stop the other MySQL service (Services app → MySQL → Stop), or change the port in XAMPP **Config → my.ini** and set the same `DB_PORT` in `.env` |
| Apache won't start (port 80 busy) | Skype/IIS/other web server uses port 80 | Close that program, or XAMPP **Config → httpd.conf** change `Listen 80` to `Listen 8080`, then open phpMyAdmin at `http://localhost:8080/phpmyadmin` |
| `EADDRINUSE: address already in use :::3000` | Server already running in another window | Close the other window, or change `PORT` in `.env` |
| `'node' is not recognized` | Node not installed / PATH not refreshed | Install Node LTS, restart PC |
| `Cannot find module 'express'` | Dependencies not installed | Run `npm install` in the project folder |
| PowerShell shows a red error for 4xx responses | Normal — `Invoke-RestMethod` shows API errors in red | The message inside is the API's answer |

---

## 9. Presentation script

1. "This is a Node.js + Express backend using a MySQL database running on XAMPP (Apache + MySQL)."
2. Show XAMPP Control Panel with Apache and MySQL green.
3. Show phpMyAdmin → `node_auth.users` table structure (the 7 fields + id).
4. Run `npm start` → show "Connected to MySQL database".
5. Register a user (6.1) → show the response.
6. Log in (6.2) → show the token.
7. Call `/api/me` with the token (6.3) → "the token proves the user is logged in".
8. Show errors: wrong password, duplicate username, missing fields (6.4).
9. Show the `users` table in phpMyAdmin — hashed password, automatic `createdat`/`updatedat` (6.5).
10. Security points: passwords hashed with bcrypt, SQL injection prevented with parameterized queries, password never returned by the API.

---

## 10. Project files

| File | Purpose |
|---|---|
| `server.js` | The whole API: database connection, register, login, `/api/me` |
| `database.sql` | Creates the `node_auth` database and `users` table |
| `.env.example` | Settings template — copy to `.env` |
| `package.json` | Project info and dependencies (`express`, `mysql2`, `bcryptjs`, `jsonwebtoken`, `dotenv`) |
| `.gitignore` | Keeps `node_modules` and `.env` out of git |
