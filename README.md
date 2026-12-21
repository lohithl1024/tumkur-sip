# Tumkur’s Sip

A responsive neighbourhood coffee shop demo. Vanilla HTML, CSS and JavaScript power the storefront. PHP handles pickup orders, and a password-protected dashboard records status changes in MySQL.

## Local setup

Use PHP 8.1+ with pdo_mysql and mbstring, plus a running MySQL or MariaDB server. From this directory in a macOS or Linux terminal, import the schema and set the environment for PHP.

```sh
mysql -u root -p < schema.sql
export SIP_DSN='mysql:host=127.0.0.1;dbname=tumkur_sip;charset=utf8mb4'
export SIP_USER='root'
read -rs SIP_PASSWORD
export SIP_PASSWORD
export SIP_ADMIN_HASH="$(php -r 'fwrite(STDERR,"Choose a dashboard password and press Enter: "); echo password_hash(trim(fgets(STDIN)),PASSWORD_DEFAULT);')"
php -S 127.0.0.1:8077 -t public
```

After the read command, enter the database password and press Return. Run commands individually. The dashboard password prompt echoes input. The dashboard stays locked without a hash. For XAMPP or MAMP, import schema.sql with phpMyAdmin, set the same environment variables for PHP, and point the web root at public. Adjust the DSN port to your MySQL port if needed.

Open [the café](http://127.0.0.1:8077/) and [pickup orders](http://127.0.0.1:8077/admin.php). Serve over HTTP so JavaScript can fetch the menu. No frontend build or package installation is required.

## Demo walkthrough

1. Filter by Hot Coffee. Add Signature Filter Coffee and increase the quantity to two in the bag. Refresh to see the saved quantity.
2. Continue to pickup and use fictional contact details with a ten-digit mobile number starting with 6–9. Confirm ₹98 and note the order number.
3. Sign in to admin.php, locate the number, change Received to Ready and refresh to verify persistence. Sign out.

The shopping bag stores only item indexes and quantities in local storage. POST orders.php validates the contact details and recalculates prices from public/menu.json before inserting an order snapshot. Maximum quantity is 20 per product. The dashboard uses PHP sessions, CSRF tokens and prepared updates.

## Customisation and deployment

Each menu row contains name, rupee price, category and description. Keep row positions stable because they identify items in saved bags and correspond to zero-based numbered JPEGs in public/assets. Menu content is trusted project data. All products are marked vegetarian for demonstration. Verify ingredients before selling. Images are AI-generated illustrations of the proposed café and products. Local DM fonts include their license files.

This is a demo with pay-at-pickup only. Before accepting real orders, replace sample contact, location and hours in index.html and app.js, verify prices and remove demo wording. Set up HTTPS, a production PHP server with public as its document root, a restricted database account, protected environment secrets, login and order rate limits, and a retention policy for customer details. Do not expose the PHP development server publicly.

## Vercel deployment

Vercel builds a static storefront in dist and rewrites the PHP URLs to Node functions in api/. Production uses a separate private Vercel Blob store with BLOB_READ_WRITE_TOKEN and HTTP Basic authentication for /admin.php (user admin, password from SIP_ADMIN_PASSWORD). Use a private browser window and close it to clear cached credentials. The hosted demo and local MySQL database do not sync. Use fictional contact information only.
