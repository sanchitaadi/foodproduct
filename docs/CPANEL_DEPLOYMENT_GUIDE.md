# FLOOF™ by M/s Primova Foods — cPanel Shared Hosting Deployment Guide

This platform deploys cleanly on standard cPanel shared hosting (Apache or LiteSpeed + PHP 8.2+ + MySQL / MariaDB) with **zero Node.js runtime required in production**.

## Package Architecture
Running `.\package_cpanel.ps1` compiles the Next.js static export (`NEXT_PUBLIC_API_URL=/api/v1`) and generates `dist_cpanel/floof-primova-cpanel-deploy.zip` containing:
- `public_html/`: Static HTML/CSS/JS bundles for all storefront & Admin pages, `/images/floof/**` client product photography, `.htaccess` routing & secret guards, `/api/` PHP 8.2 REST controllers, `cpanel_setup.php`, and empty `storage/uploads/` & `storage/logs/`.
- `database/`: `database.sql` (combined schema + approved catalogue seed), `migrations/001_floof_schema.sql`, and `seeders/001_floof_seed.sql`.

## Step-by-Step cPanel Deployment
1. **Create Database in cPanel**:
   - Open **MySQL® Databases** (or MariaDB) in cPanel.
   - Create a database (e.g. `cpaneluser_floof_primova`) and database user with a strong password, then assign **ALL PRIVILEGES**.
2. **Upload Files**:
   - Open **File Manager → `public_html`** and upload & extract `public_html/` contents from `floof-primova-cpanel-deploy.zip` directly into `public_html/`.
   - Verify `.htaccess` is present inside `public_html/` (enable *Show Hidden Files* in File Manager settings).
   - Ensure `public_html/storage/uploads/` and `public_html/storage/logs/` have `0755` permissions.
3. **Run 1-Click Installer**:
   - Visit `https://yourdomain.com/cpanel_setup.php` over HTTPS.
   - Confirm all PHP 8.2+ checks (`pdo_mysql`, `openssl`, `mbstring`, `fileinfo`, `json`) show `READY`.
   - Enter your cPanel Database Host (`localhost`), Port (`3306`), Database Name, Username, Password, Website URL, and a **new custom Super Admin password (min 10 chars)**.
   - Click **Import Schema, Seed Catalogue & Generate .env**.
4. **Post-Install Security Hardening (MANDATORY)**:
   - Immediately **delete** `public_html/cpanel_setup.php` and `public_html/database/` from cPanel File Manager!
   - Confirm `public_html/.env` has `0600` permissions and contains `APP_ENV=production` plus a unique 64-character `APP_SECRET`.
   - Test opening `https://yourdomain.com/.env` — Apache `.htaccess` must return **403 Forbidden**.
   - Test opening `https://yourdomain.com/api/v1/health` — must return HTTP `200` JSON with `"paymentGateway":"coming_soon"`.
5. **Client Catalogue Sign-off in Admin**:
   - Sign in at `https://yourdomain.com/admin/login` using `admin@primovafoods.com`.
   - Complete pricing (`MRP` and selling price), verify final printed label fields (`Ingredients`, `Nutrition`, `Manufacturer`, `FSSAI`), review `Pending Review` images under `/admin/images`, and publish Legal Policies & Proposed Seasonings only after final approval.

## Payment Gateway Policy
Online payment checkout is intentionally set to **Online Payments Coming Soon**. Do not activate any third-party payment gateway until M/s Primova Foods supplies merchant credentials and activates Phase 2 payment hooks in `CartOrderController.php`.
