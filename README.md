# Nightloom
A Laravel 12 streetwear storefront with a 66-piece collection across six categories. Eight editorial looks link to their individual garments in Shop the Fit. Choose a size, add items to the bag and place an order, then choose Cash on Delivery, ABA Pay, ACLEDA or KHQR on a separate payment step. Prices are US dollars. Sample orders and their selected payment methods are recorded locally in SQLite.

## Windows / WampServer
Extract the Nightloom-Christmas folder to C:\wamp64\www and open PowerShell. Use PHP 8.2+ with PDO SQLite enabled and Composer installed.
```powershell
cd C:\wamp64\www\Nightloom-Christmas
Copy-Item .env.example .env
composer install
php artisan key:generate
php artisan migrate
php artisan serve
```
Open http://127.0.0.1:8000. Run the setup commands once. On subsequent visits run just php artisan serve from the same folder. The bundled database/database.sqlite starts empty. The project uses plain CSS and JavaScript, with no Node build step.

## Browser preview
Open OPEN-PREVIEW.html to browse, search, sort, and test the bag without installing dependencies. Use the Laravel server to place an order.

## Customize
Edit config/products.json to change products, descriptions and prices (in cents). Images are in public/images. The storefront is in resources/views/store.blade.php. Checkout validates prices and product sizes on the server. Order records are in the orders table. Payment-method selection is implemented, but this sample does not connect to ABA Pay, ACLEDA or a KHQR payment gateway and does not automatically collect online payments. For those methods, the store must provide official payment instructions and verify payment manually. Cash on Delivery is recorded as a pending order payment. The project does not arrange delivery.

## Quick setup (added)
Run `.\setup.ps1` in PowerShell from this folder. It creates the missing storage folders and the empty SQLite file, copies `.env`, runs `composer install` and `key:generate`, asks for the admin email and password (storing a bcrypt hash in `.env`), and runs the migrations. Then run `php artisan serve`. A `public/.htaccess` is included for Apache/WampServer.
