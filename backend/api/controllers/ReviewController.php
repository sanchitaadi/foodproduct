<?php
/**
 * FLOOF(TM) BY M/S PRIMOVA FOODS — Authentic Customer Reviews (Zero Fabricated Reviews)
 */
declare(strict_types=1);

namespace Floof\Controllers;

use Floof\Config\Auth;
use Floof\Config\Database;
use Floof\Config\Response;

class ReviewController
{
    public static function approvedGlobal(): void
    {
        $pdo = Database::getConnection();
        $stmt = $pdo->query("
            SELECT r.id, r.product_id, r.author_name, r.author_city, r.rating, r.title, r.comment, r.is_verified_buyer, r.created_at,
                   p.name AS product_name, p.slug AS product_slug
            FROM reviews r
            INNER JOIN products p ON p.id = r.product_id AND p.publish_status = 'published' AND p.deleted_at IS NULL
            WHERE r.status = 'approved'
            ORDER BY r.created_at DESC
            LIMIT 12
        ");
        Response::ok(['reviews' => $stmt->fetchAll()]);
    }

    public static function index(string $slug): void
    {
        $pdo = Database::getConnection();
        $stmt = $pdo->prepare("
            SELECT r.id, r.author_name, r.author_city, r.rating, r.title, r.comment, r.is_verified_buyer, r.created_at
            FROM reviews r
            INNER JOIN products p ON p.id = r.product_id
            WHERE p.slug = :slug AND r.status = 'approved'
            ORDER BY r.created_at DESC
        ");
        $stmt->execute(['slug' => $slug]);
        Response::ok(['reviews' => $stmt->fetchAll()]);
    }

    public static function store(): void
    {
        $pdo = Database::getConnection();
        $user = Auth::requireUser($pdo);
        $input = Response::body();

        $productId = (int)($input['productId'] ?? 0);
        $rating = (int)($input['rating'] ?? 0);
        $title = trim((string)($input['title'] ?? ''));
        $comment = trim((string)($input['comment'] ?? ''));
        $city = trim((string)($input['authorCity'] ?? ''));

        if ($productId <= 0 || $rating < 1 || $rating > 5 || mb_strlen($comment) < 5) {
            Response::error('Valid productId, rating (1-5), and comment are required.', 422);
        }

        // Check if user actually ordered this product to set is_verified_buyer honestly
        $vb = $pdo->prepare("
            SELECT COUNT(*) FROM orders o
            INNER JOIN order_items oi ON oi.order_id = o.id
            WHERE (o.user_id = :uid OR LOWER(o.customer_email) = :email) AND oi.product_id = :pid
        ");
        $vb->execute(['uid' => $user['id'], 'email' => strtolower($user['email']), 'pid' => $productId]);
        $isVerified = ((int)$vb->fetchColumn()) > 0 ? 1 : 0;

        $stmt = $pdo->prepare("
            INSERT INTO reviews (product_id, user_id, author_name, author_city, rating, title, comment, status, is_verified_buyer)
            VALUES (:pid, :uid, :name, :city, :rating, :title, :comment, 'pending', :vb)
        ");
        $stmt->execute([
            'pid' => $productId,
            'uid' => $user['id'],
            'name' => $user['name'],
            'city' => $city !== '' ? $city : null,
            'rating' => $rating,
            'title' => $title !== '' ? $title : null,
            'comment' => $comment,
            'vb' => $isVerified,
        ]);

        Response::created([
            'message' => 'Thank you! Your review has been submitted for moderation.',
        ]);
    }
}
