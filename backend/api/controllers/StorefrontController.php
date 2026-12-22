<?php
/**
 * FLOOF(TM) BY M/S PRIMOVA FOODS — Storefront CMS, Contact Enquiries & Newsletter
 */
declare(strict_types=1);

namespace Floof\Controllers;

use Floof\Config\Database;
use Floof\Config\Env;
use Floof\Config\Response;
use PDO;

class StorefrontController
{
    public const ENQUIRY_TYPES = [
        'Order Support',
        'Product Question',
        'Feedback',
        'Retail or Distribution',
        'Café/Restaurant/Bar',
        'Corporate Gifting or Bulk Order',
        'Collaboration or Media',
        'Careers',
        'Other',
    ];

    public static function bootstrap(): void
    {
        $pdo = Database::getConnection();

        $banners = $pdo->query("SELECT * FROM homepage_banners WHERE is_active = 1 ORDER BY display_order ASC, id ASC")->fetchAll();
        $sectionsRaw = $pdo->query("SELECT * FROM homepage_sections WHERE is_active = 1 ORDER BY display_order ASC, id ASC")->fetchAll();
        $sections = [];
        $sectionsOrdered = [];
        foreach ($sectionsRaw as $s) {
            $item = [
                'sectionKey' => $s['section_key'],
                'heading' => $s['heading'],
                'subheading' => $s['subheading'],
                'bodyText' => $s['body_text'],
                'ctaLabel' => $s['cta_label'],
                'ctaLink' => $s['cta_link'],
                'config' => $s['config_json'] ? json_decode((string)$s['config_json'], true) : null,
                'displayOrder' => (int)$s['display_order'],
                'isActive' => (bool)$s['is_active'],
            ];
            $sections[$s['section_key']] = $item;
            $sectionsOrdered[] = $item;
        }

        $cats = $pdo->query("
            SELECT c.*, COUNT(p.id) AS product_count
            FROM categories c
            LEFT JOIN products p ON p.category_id = c.id AND p.publish_status = 'published' AND p.deleted_at IS NULL
            WHERE c.is_active = 1 AND c.deleted_at IS NULL
            GROUP BY c.id
            ORDER BY c.display_order ASC
        ")->fetchAll();

        $gallery = $pdo->query("
            SELECT g.*, p.slug AS product_slug, p.name AS product_name
            FROM gallery_images g
            LEFT JOIN products p ON p.id = g.product_id
            WHERE g.is_active = 1
            ORDER BY g.display_order ASC, g.id ASC
        ")->fetchAll();

        $settingsRows = $pdo->query("SELECT setting_key, setting_value FROM site_settings")->fetchAll();
        $settings = [];
        foreach ($settingsRows as $r) {
            $settings[$r['setting_key']] = $r['setting_value'];
        }

        $prodRows = $pdo->query("
            SELECT p.*, c.name AS category_name, c.slug AS category_slug, b.name AS brand_name, b.legal_entity AS brand_legal_entity
            FROM products p
            INNER JOIN categories c ON c.id = p.category_id
            INNER JOIN brands b ON b.id = p.brand_id
            WHERE p.publish_status = 'published' AND p.deleted_at IS NULL
            ORDER BY p.display_order ASC, p.id ASC
        ")->fetchAll();
        $products = CatalogController::hydrateProducts($pdo, $prodRows);

        $approvedReviews = $pdo->query("
            SELECT r.id, r.product_id, r.author_name, r.author_city, r.rating, r.title, r.comment, r.is_verified_buyer, r.created_at,
                   p.name AS product_name, p.slug AS product_slug
            FROM reviews r
            INNER JOIN products p ON p.id = r.product_id AND p.publish_status = 'published' AND p.deleted_at IS NULL
            WHERE r.status = 'approved'
            ORDER BY r.created_at DESC
            LIMIT 12
        ")->fetchAll();

        Response::ok([
            'banners' => $banners,
            'sections' => $sections,
            'sectionsOrdered' => $sectionsOrdered,
            'categories' => array_map(static fn($c) => [
                'id' => (int)$c['id'],
                'name' => $c['name'],
                'slug' => $c['slug'],
                'tagline' => $c['tagline'],
                'description' => $c['description'],
                'heroImage' => $c['hero_image'],
                'promoTitle' => $c['promo_title'],
                'promoCopy' => $c['promo_copy'],
                'productCount' => (int)$c['product_count'],
            ], $cats),
            'products' => $products,
            'gallery' => $gallery,
            'approvedReviews' => $approvedReviews,
            'settings' => $settings,
        ]);
    }

    public static function page(string $slug): void
    {
        $pdo = Database::getConnection();
        $stmt = $pdo->prepare("SELECT * FROM content_pages WHERE slug = :slug LIMIT 1");
        $stmt->execute(['slug' => $slug]);
        $row = $stmt->fetch();
        if (!$row) {
            Response::error('Content page not found.', 404);
        }

        $settingsRows = $pdo->query("SELECT setting_key, setting_value FROM site_settings")->fetchAll();
        $settings = [];
        foreach ($settingsRows as $r) {
            $settings[$r['setting_key']] = $r['setting_value'];
        }

        Response::ok([
            'page' => [
                'slug' => $row['slug'],
                'title' => $row['title'],
                'subtitle' => $row['subtitle'],
                'sections' => json_decode((string)$row['sections_json'], true) ?: [],
                'status' => $row['status'],
                'clientApprovalNote' => $row['client_approval_note'],
                'updatedAt' => $row['updated_at'],
            ],
            'settings' => $settings,
        ]);
    }

    public static function submitEnquiry(): void
    {
        $pdo = Database::getConnection();
        $input = Response::body();

        // Honeypot spam protection
        if (!empty($input['website'])) {
            Response::error('Spam check failed.', 422);
        }

        $fullName = trim((string)($input['fullName'] ?? $input['name'] ?? ''));
        $email = strtolower(trim((string)($input['email'] ?? '')));
        $phone = trim((string)($input['phone'] ?? ''));
        $city = trim((string)($input['city'] ?? ''));
        $enquiryType = trim((string)($input['enquiryType'] ?? ''));
        $orderIdRef = trim((string)($input['orderId'] ?? ''));
        $message = trim((string)($input['message'] ?? ''));

        $errors = [];
        if (mb_strlen($fullName) < 2) {
            $errors['fullName'] = 'Full Name is required.';
        }
        if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
            $errors['email'] = 'Please enter a valid Email Address.';
        }
        if (mb_strlen(preg_replace('/\D+/', '', $phone)) < 8) {
            $errors['phone'] = 'Please enter a valid Phone Number.';
        }
        if (mb_strlen($city) < 2) {
            $errors['city'] = 'City is required.';
        }
        if (!in_array($enquiryType, self::ENQUIRY_TYPES, true)) {
            $errors['enquiryType'] = 'Please choose a valid Enquiry Type.';
        }
        if ($enquiryType === 'Order Support' && $orderIdRef === '') {
            $errors['orderId'] = 'Order ID is required for Order Support enquiries.';
        }
        if (mb_strlen($message) < 5) {
            $errors['message'] = 'Please enter Your Message.';
        }
        if (!empty($errors)) {
            Response::error('Please fix the highlighted form fields.', 422, ['errors' => $errors]);
        }

        $ip = (string)($_SERVER['REMOTE_ADDR'] ?? '');
        if ($ip !== '') {
            $rl = $pdo->prepare("SELECT COUNT(*) FROM contact_enquiries WHERE ip_address = :ip AND created_at >= DATE_SUB(NOW(), INTERVAL 10 MINUTE)");
            $rl->execute(['ip' => $ip]);
            if ((int)$rl->fetchColumn() >= 8) {
                Response::error('Too many enquiry submissions. Please try again in a few minutes.', 429);
            }
        }

        $ticket = 'FLF-ENQ-' . strtoupper(bin2hex(random_bytes(3)));
        $recipient = Env::get('MAIL_TO_ENQUIRIES', 'primovafoods@gmail.com');

        $mailBody = "New PRIMOVA Foods Website Contact Enquiry ({$ticket})\n\n"
            . "Full Name: {$fullName}\n"
            . "Email Address: {$email}\n"
            . "Phone Number: {$phone}\n"
            . "City: {$city}\n"
            . "Enquiry Type: {$enquiryType}\n"
            . "Order ID: " . ($orderIdRef !== '' ? $orderIdRef : 'N/A') . "\n\n"
            . "Message:\n{$message}\n";

        $dispatched = Response::dispatchMail($recipient, "[PRIMOVA Foods Enquiry {$ticket}] {$enquiryType} - {$fullName}", $mailBody);

        $stmt = $pdo->prepare("
            INSERT INTO contact_enquiries (ticket_number, full_name, email, phone, city, enquiry_type, order_id_ref, message, status, email_dispatched, ip_address)
            VALUES (:tkt, :name, :email, :phone, :city, :etype, :oid, :msg, 'new', :dispatched, :ip)
        ");
        $stmt->execute([
            'tkt' => $ticket,
            'name' => $fullName,
            'email' => $email,
            'phone' => $phone,
            'city' => $city,
            'etype' => $enquiryType,
            'oid' => $orderIdRef !== '' ? $orderIdRef : null,
            'msg' => $message,
            'dispatched' => $dispatched ? 1 : 0,
            'ip' => $ip !== '' ? $ip : null,
        ]);

        $notif = $pdo->prepare("INSERT INTO notifications (title, message, category, link) VALUES (:t, :m, 'enquiry', '/admin/enquiries')");
        $notif->execute([
            't' => "New {$enquiryType} ({$ticket})",
            'm' => "{$fullName} ({$city}) sent an enquiry: " . mb_substr($message, 0, 120),
        ]);

        Response::created([
            'ticketNumber' => $ticket,
            'recipientEmail' => $recipient,
            'message' => "Thank you {$fullName}. Your enquiry has been recorded under ticket {$ticket} and forwarded to {$recipient}.",
        ]);
    }

    public static function subscribeNewsletter(): void
    {
        $pdo = Database::getConnection();
        $input = Response::body();
        $email = strtolower(trim((string)($input['email'] ?? '')));

        if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
            Response::error('Please enter a valid email address.', 422);
        }

        $stmt = $pdo->prepare("
            INSERT INTO newsletter_subscribers (email, status)
            VALUES (:email, 'subscribed')
            ON DUPLICATE KEY UPDATE status = 'subscribed', subscribed_at = NOW()
        ");
        $stmt->execute(['email' => $email]);

        Response::ok(['message' => 'Subscribed to PRIMOVA Foods updates!']);
    }

    public static function checkShipping(): void
    {
        $pdo = Database::getConnection();
        $state = trim((string)($_GET['state'] ?? ''));
        $pincode = trim((string)($_GET['pincode'] ?? ''));
        $subtotalPaise = max(0, (int)($_GET['subtotal_paise'] ?? 0));

        $zone = null;
        if ($pincode !== '' && strlen($pincode) >= 3) {
            $stmt = $pdo->prepare("SELECT * FROM shipping_zones WHERE pincode_prefix = :pref AND is_serviceable = 1 LIMIT 1");
            $stmt->execute(['pref' => substr($pincode, 0, 3)]);
            $zone = $stmt->fetch();
        }
        if (!$zone && $state !== '') {
            $stmt = $pdo->prepare("SELECT * FROM shipping_zones WHERE LOWER(state_name) = :st AND is_serviceable = 1 LIMIT 1");
            $stmt->execute(['st' => strtolower($state)]);
            $zone = $stmt->fetch();
        }
        if (!$zone) {
            $zone = $pdo->query("SELECT * FROM shipping_zones WHERE state_name = 'All India' AND is_serviceable = 1 LIMIT 1")->fetch();
        }

        $rate = $zone ? (int)$zone['standard_shipping_paise'] : 0;
        $threshold = $zone ? (int)$zone['free_shipping_threshold_paise'] : 0;
        $shippingPaise = ($threshold > 0 && $subtotalPaise >= $threshold) ? 0 : $rate;

        Response::ok([
            'serviceable' => (bool)($zone ? $zone['is_serviceable'] : true),
            'zoneName' => $zone['zone_name'] ?? 'Pan-India Delivery',
            'shippingPaise' => $shippingPaise,
            'freeShippingThresholdPaise' => $threshold,
            'estimatedDaysLabel' => $zone['estimated_days_label'] ?? 'Pan-India delivery',
        ]);
    }
}
