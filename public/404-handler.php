<?php
ini_set('display_errors', '0');
error_reporting(0);

/**
 * 404 & SSR SEO Handler for Sri Shringarr SPA
 * - Serves HTTP 404 + noindex for unknown routes and missing products
 * - Strips the homepage hero shell & banner preloads on all non-home routes
 * - Injects clean canonical, single meta description, OG/Twitter tags,
 *   JSON-LD structured data (Product, Offer, BreadcrumbList, CollectionPage,
 *   Article, Organization), and semantic <main><h1>...</h1></main> HTML
 *   so search crawlers see full product details on the initial crawl.
 */

$SITE_ORIGIN = 'https://srishringarr.com';

// Valid React SPA exact routes vs prefix routes (prevents /shop/U846... spam from returning 200)
$validExactRoutes = [
    '/',
    '/shop',
    '/compare',
    '/about',
    '/contact',
    '/terms',
    '/shipping-policy',
    '/return-policy',
    '/privacy-policy',
    '/faq',
    '/how-it-works',
    '/client-diary',
    '/testimonials',
    '/home-2',
    '/home-v2',
    '/wishlist',
    '/cart',
    '/checkout',
    '/login',
    '/register',
    '/auth',
];

$validPrefixRoutes = [
    '/product',
    '/bridal',
    '/jewellery',
    '/collections',
    '/blogs',
    '/account',
];

$requestUri = parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH);
$requestUri = rtrim((string)$requestUri, '/');
if ($requestUri === '') {
    $requestUri = '/';
}

$rawQuery = (string)($_SERVER['QUERY_STRING'] ?? '');
$isSpamGone = (bool)preg_match('#^/(?:shop/|index\.php(?:/|$)|cate-[0-9]+|contents/event/)#i', $requestUri)
    || (bool)preg_match('/^(?:[a-z]?[0-9]{5,}|shop\/|pg\/|pw\/|cate-|product\/|cart\/)/i', $rawQuery);

$isValidRoute = !$isSpamGone && in_array($requestUri, $validExactRoutes, true);
if (!$isValidRoute && !$isSpamGone) {
    foreach ($validPrefixRoutes as $route) {
        if ($requestUri === $route || strpos($requestUri, $route . '/') === 0) {
            $isValidRoute = true;
            break;
        }
    }
}

if ($isSpamGone) {
    http_response_code(410);
    header('X-Robots-Tag: noindex, nofollow');
    header('Content-Type: text/html; charset=UTF-8');
    echo '<!doctype html><html><head><meta charset="UTF-8"><meta name="robots" content="noindex, nofollow"><title>410 Gone | Sri Shringarr</title></head><body><h1>410 Gone</h1><p>This legacy URL has been permanently removed.</p><p><a href="https://srishringarr.com/">Return to Sri Shringarr</a></p></body></html>';
    exit;
}

if (!$isValidRoute) {
    http_response_code(404);
    header('X-Robots-Tag: noindex');
}

function ss_slugify(string $text): string {
    $s = strtolower($text);
    $s = preg_replace('/[^\w\s-]/', '', $s);
    $s = preg_replace('/[\s_-]+/', '-', $s);
    return trim((string)$s, '-');
}

function ss_format_inr($amount): string {
    $num = (int)round((float)$amount);
    return '₹' . number_format($num);
}

function ss_calc_shipping_inr(float $amount): int {
    if ($amount <= 500) return 50;
    if ($amount <= 1500) return 60;
    if ($amount <= 3000) return 80;
    if ($amount <= 5000) return 90;
    if ($amount <= 10000) return 150;
    return 250;
}

function ss_offer_shipping_schema(float $price): array {
    return [
        '@type' => 'OfferShippingDetails',
        'shippingRate' => [
            '@type' => 'MonetaryAmount',
            'value' => ss_calc_shipping_inr($price),
            'currency' => 'INR',
        ],
        'shippingDestination' => [
            '@type' => 'DefinedRegion',
            'addressCountry' => 'IN',
        ],
        'deliveryTime' => [
            '@type' => 'ShippingDeliveryTime',
            'handlingTime' => [
                '@type' => 'QuantitativeValue',
                'minValue' => 1,
                'maxValue' => 2,
                'unitCode' => 'DAY',
            ],
            'transitTime' => [
                '@type' => 'QuantitativeValue',
                'minValue' => 3,
                'maxValue' => 7,
                'unitCode' => 'DAY',
            ],
        ],
    ];
}

function ss_offer_return_policy_schema(): array {
    return [
        '@type' => 'MerchantReturnPolicy',
        'applicableCountry' => 'IN',
        'returnPolicyCategory' => 'https://schema.org/MerchantReturnFiniteReturnWindow',
        'merchantReturnDays' => 7,
        'returnMethod' => 'https://schema.org/ReturnByMail',
        'returnFees' => 'https://schema.org/FreeReturn',
    ];
}

function ss_clean_text(?string $html, int $maxLen = 0): string {
    $text = html_entity_decode(strip_tags((string)$html), ENT_QUOTES | ENT_HTML5, 'UTF-8');
    $text = (string)preg_replace('/\?(?=\d{2,})/u', '₹', $text);
    $text = trim((string)preg_replace('/\s+/', ' ', $text));
    if ($maxLen > 0 && mb_strlen($text) > $maxLen) {
        return mb_substr($text, 0, $maxLen - 3) . '...';
    }
    return $text;
}

/**
 * Extract readable non-ASCII (Hindi / Marathi / Gujarati) keywords from seo_meta
 * so multilingual search terms appear visibly in semantic HTML (not hidden only in meta keywords).
 */
function ss_extract_multilingual_terms(string $rawKeywords, int $limit = 10): array {
    if ($rawKeywords === '' || !preg_match('/[\x{0900}-\x{097F}\x{0A80}-\x{0AFF}]/u', $rawKeywords)) {
        return [];
    }
    $parts = preg_split('/[,;|]+/u', $rawKeywords) ?: [];
    $out = [];
    foreach ($parts as $p) {
        $p = trim(preg_replace('/\s+/u', ' ', (string)$p));
        if ($p !== '' && preg_match('/[\x{0900}-\x{097F}\x{0A80}-\x{0AFF}]/u', $p)) {
            if (!in_array($p, $out, true)) {
                $out[] = $p;
            }
            if (count($out) >= $limit) {
                break;
            }
        }
    }
    return $out;
}

function ss_render_multilingual_section(string $rawKeywords): string {
    $terms = ss_extract_multilingual_terms($rawKeywords, 10);
    if (empty($terms)) {
        return '';
    }
    $joined = htmlspecialchars(implode(' · ', $terms), ENT_QUOTES, 'UTF-8');
    return '<section style="margin:24px 0 0;padding-top:16px;border-top:1px solid #262626;font-size:13px;color:#BDB4A5;line-height:1.7;">'
        . '<h2 style="font-family:Cinzel,serif;font-size:16px;color:#FAF6F0;margin:0 0 6px;">Popular Regional Searches (हिंदी / मराठी / ગુજરાતી)</h2>'
        . '<p style="margin:0;">Available for rent &amp; buy in Mumbai (Vile Parle East) with pan-India delivery — ' . $joined . '.</p>'
        . '</section>';
}

function ss_trim_title(string $t, int $maxLen = 62): string {
    $t = trim(preg_replace('/\s+/', ' ', $t));
    if (mb_strlen($t) <= $maxLen) {
        return $t;
    }
    // Trim cleanly before word boundary without breaking "| Sri Shringarr" suffix when possible
    if (preg_match('/^(.*?)\s*\|\s*Sri Shringarr$/i', $t, $m)) {
        $base = trim($m[1]);
        $budget = $maxLen - 16; // room for " | Sri Shringarr"
        if ($budget >= 18 && mb_strlen($base) > $budget) {
            $cut = mb_substr($base, 0, $budget);
            $sp = mb_strrpos($cut, ' ');
            if ($sp !== false && $sp >= 12) $cut = mb_substr($cut, 0, $sp);
            $cut = rtrim($cut, " ,-:—–|&");
            $cut = preg_replace('/\s+(?:in|of|for|and|with|at|on|to|by|the|a|an|&)$/i', '', $cut);
            return rtrim((string)$cut, " ,-:—–|&") . ' | Sri Shringarr';
        }
    }
    return $t;
}

function ss_build_similar_products_html($con, string $resolvedType, int $productId, int $groupId, string $nameHint, string $siteOrigin): string {
    if (!$con) return '';
    $kw = '';
    foreach (['lehenga', 'gown', 'kundan', 'polki', 'vilandi', 'diamond', 'bangle', 'earring', 'tikka', 'mathapatti', 'kamarpatta', 'necklace', 'saree', 'choker', 'haar'] as $tok) {
        if (stripos($nameHint, $tok) !== false) {
            $kw = $tok;
            break;
        }
    }
    $items = [];
    if ($resolvedType === 'garments') {
        $whereParts = ["gproduct_id <> {$productId}", "TRIM(IFNULL(gproduct_name,'')) <> ''", "TRIM(IFNULL(gproduct_image,'')) <> ''", "gproduct_image NOT LIKE '%default.jpg%'"];
        if ($groupId > 0) {
            $res = @mysqli_query($con, "SELECT gproduct_id AS id, gproduct_name AS name, gproduct_image AS image, rent_price, sales_price FROM garment_product WHERE " . implode(' AND ', $whereParts) . " AND garment_id = {$groupId} ORDER BY gproduct_id DESC LIMIT 6");
            if ($res) while ($r = mysqli_fetch_assoc($res)) $items[] = $r;
        }
        if (count($items) < 6 && $kw !== '') {
            $kwEsc = mysqli_real_escape_string($con, $kw);
            $res = @mysqli_query($con, "SELECT gproduct_id AS id, gproduct_name AS name, gproduct_image AS image, rent_price, sales_price FROM garment_product WHERE " . implode(' AND ', $whereParts) . " AND LOWER(gproduct_name) LIKE '%{$kwEsc}%' ORDER BY gproduct_id DESC LIMIT 6");
            if ($res) while ($r = mysqli_fetch_assoc($res)) {
                if (count($items) >= 6) break;
                if (!in_array((int)$r['id'], array_map('intval', array_column($items, 'id')), true)) $items[] = $r;
            }
        }
        if (count($items) < 6) {
            $res = @mysqli_query($con, "SELECT gproduct_id AS id, gproduct_name AS name, gproduct_image AS image, rent_price, sales_price FROM garment_product WHERE " . implode(' AND ', $whereParts) . " ORDER BY gproduct_id DESC LIMIT 6");
            if ($res) while ($r = mysqli_fetch_assoc($res)) {
                if (count($items) >= 6) break;
                if (!in_array((int)$r['id'], array_map('intval', array_column($items, 'id')), true)) $items[] = $r;
            }
        }
    } else {
        $whereParts = ["product_id <> {$productId}", "TRIM(IFNULL(product_name,'')) <> ''", "TRIM(IFNULL(product_image,'')) <> ''", "product_image NOT LIKE '%default.jpg%'"];
        if ($groupId > 0) {
            $res = @mysqli_query($con, "SELECT product_id AS id, product_name AS name, product_image AS image, rent_price, sales_price FROM product WHERE " . implode(' AND ', $whereParts) . " AND subcat_id = {$groupId} ORDER BY product_id DESC LIMIT 6");
            if ($res) while ($r = mysqli_fetch_assoc($res)) $items[] = $r;
        }
        if (count($items) < 6 && $kw !== '') {
            $kwEsc = mysqli_real_escape_string($con, $kw);
            $res = @mysqli_query($con, "SELECT product_id AS id, product_name AS name, product_image AS image, rent_price, sales_price FROM product WHERE " . implode(' AND ', $whereParts) . " AND LOWER(product_name) LIKE '%{$kwEsc}%' ORDER BY product_id DESC LIMIT 6");
            if ($res) while ($r = mysqli_fetch_assoc($res)) {
                if (count($items) >= 6) break;
                if (!in_array((int)$r['id'], array_map('intval', array_column($items, 'id')), true)) $items[] = $r;
            }
        }
        if (count($items) < 6) {
            $res = @mysqli_query($con, "SELECT product_id AS id, product_name AS name, product_image AS image, rent_price, sales_price FROM product WHERE " . implode(' AND ', $whereParts) . " ORDER BY product_id DESC LIMIT 6");
            if ($res) while ($r = mysqli_fetch_assoc($res)) {
                if (count($items) >= 6) break;
                if (!in_array((int)$r['id'], array_map('intval', array_column($items, 'id')), true)) $items[] = $r;
            }
        }
    }

    if (empty($items)) return '';
    $cards = '';
    foreach ($items as $it) {
        $id = (int)$it['id'];
        $nm = trim((string)$it['name']);
        $sl = ss_slugify($nm);
        if ($id <= 0 || $sl === '') continue;
        $href = $siteOrigin . '/product/' . $sl . '-' . $id;
        $im = ss_normalize_image_url((string)$it['image'], $siteOrigin);
        $valid = ss_filter_and_sort_images([$im], $siteOrigin);
        $im = $valid[0] ?? $im;
        $rp = (float)($it['rent_price'] ?? 0);
        $sp = (float)($it['sales_price'] ?? 0);
        $pl = implode(' · ', array_filter([
            $rp > 0 ? 'Rent ' . ss_format_inr($rp) : '',
            $sp > 0 ? 'Buy ' . ss_format_inr($sp) : '',
        ]));
        $cards .= '<article style="background:#141414;border:1px solid #262626;border-radius:8px;overflow:hidden;padding:10px;">'
            . '<a href="' . htmlspecialchars($href, ENT_QUOTES, 'UTF-8') . '" style="color:inherit;text-decoration:none;">'
            . '<img src="' . htmlspecialchars($im, ENT_QUOTES, 'UTF-8') . '" alt="' . htmlspecialchars($nm, ENT_QUOTES, 'UTF-8') . '" loading="lazy" width="320" height="400" style="width:100%;height:200px;object-fit:cover;border-radius:4px;" />'
            . '<h3 style="font-size:13px;color:#FAF6F0;margin:8px 0 4px;">' . htmlspecialchars($nm, ENT_QUOTES, 'UTF-8') . '</h3>'
            . ($pl !== '' ? '<p style="font-size:12px;color:#C9A96E;margin:0;">' . htmlspecialchars($pl, ENT_QUOTES, 'UTF-8') . '</p>' : '')
            . '</a></article>';
    }
    return $cards !== ''
        ? '<section style="margin:36px 0 0;padding-top:24px;border-top:1px solid #262626;">'
            . '<h2 style="font-family:Cinzel,serif;font-size:20px;color:#FAF6F0;margin:0 0 16px;">Similar Designs You May Like</h2>'
            . '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:16px;">' . $cards . '</div>'
            . '</section>'
        : '';
}

function ss_normalize_image_url(?string $raw, string $siteOrigin): string {
    $raw = trim((string)$raw);
    if ($raw === '') {
        return $siteOrigin . '/banners/rental-collection.jpg';
    }
    if (preg_match('#^https?://#i', $raw)) {
        return str_replace(' ', '%20', $raw);
    }
    $clean = ltrim(str_replace(['../../yn/uploads', '../yn/uploads', '/yn/uploads', 'yn/uploads/'], ['', '', '', ''], $raw), '/');
    return str_replace(' ', '%20', $siteOrigin . '/yn/uploads/' . $clean);
}

/**
 * On the live server, verify /yn/uploads files exist on disk (drop 404s and
 * tiny <250x250 thumbnails) and place the highest-resolution photo first.
 */
function ss_filter_and_sort_images(array $urls, string $siteOrigin): array {
    $uploadsRoot = realpath(__DIR__ . '/yn/uploads') ?: (realpath(__DIR__ . '/../yn/uploads') ?: '');
    $hasLiveUploads = ($uploadsRoot !== '' && is_dir($uploadsRoot) && count((array)glob($uploadsRoot . '/20*', GLOB_ONLYDIR)) >= 3);
    $urls = array_values(array_unique(array_filter($urls)));
    if (!$hasLiveUploads || $uploadsRoot === '') {
        return $urls;
    }

    $prefix = rtrim($siteOrigin, '/') . '/yn/uploads/';
    $valid = [];
    foreach ($urls as $url) {
        if (strpos($url, $prefix) !== 0) {
            $valid[] = ['url' => $url, 'area' => 250000];
            continue;
        }
        $rel = rawurldecode(substr($url, strlen($prefix)));
        $rel = ltrim(str_replace(['..\\', '../'], '', $rel), '/\\');
        $localPath = $uploadsRoot . DIRECTORY_SEPARATOR . str_replace('/', DIRECTORY_SEPARATOR, $rel);
        if (!is_file($localPath)) {
            continue;
        }
        $sz = @getimagesize($localPath);
        if (!$sz || empty($sz[0]) || empty($sz[1]) || (int)$sz[0] < 250 || (int)$sz[1] < 250) {
            continue;
        }
        $valid[] = ['url' => $url, 'area' => ((int)$sz[0]) * ((int)$sz[1])];
    }

    if (empty($valid)) {
        return $urls;
    }
    usort($valid, static fn($a, $b) => $b['area'] <=> $a['area']);
    return array_column($valid, 'url');
}

function ss_find_api_dir(): ?string {
    $candidates = [
        __DIR__ . '/API',
        __DIR__ . '/../API',
        __DIR__ . '/../../API',
        dirname(__DIR__, 2) . '/API',
    ];
    foreach ($candidates as $dir) {
        if (is_dir($dir) && file_exists($dir . '/config.php')) {
            return $dir;
        }
    }
    return null;
}

function ss_bootstrap_api(?string $apiDir): bool {
    if (!$apiDir) {
        return false;
    }

    // Never insert empty guest rows into `Registration` during SSR HTML renders
    if (session_status() === PHP_SESSION_NONE && !headers_sent()) {
        @session_start();
    }
    if (!isset($_SESSION['gid'])) {
        $_SESSION['gid'] = 0;
    }

    try {
        if (file_exists($apiDir . '/autoload.php')) {
            @require_once $apiDir . '/autoload.php';
        }
        @require_once $apiDir . '/config.php';
        // Restore default PHP handlers so API/config.php's JSON exception handler never hijacks HTML rendering
        @restore_error_handler();
        @restore_exception_handler();
        if (!headers_sent()) {
            header('Content-Type: text/html; charset=UTF-8');
        }
        return isset($GLOBALS['con']) && $GLOBALS['con'];
    } catch (\Throwable $e) {
        @restore_error_handler();
        @restore_exception_handler();
        return false;
    }
}

$orgSchema = [
    '@context' => 'https://schema.org',
    '@type' => ['Organization', 'LocalBusiness', 'ClothingStore', 'JewelryStore'],
    'name' => 'Sri Shringarr Fashion Studio',
    'description' => 'Mumbai luxury Indian Bridal Jewellery & Designer Outfits available to Rent and Buy across India.',
    'url' => $SITE_ORIGIN,
    'logo' => $SITE_ORIGIN . '/logo.png',
    'image' => $SITE_ORIGIN . '/banners/rental-collection.jpg',
    'telephone' => '+91-7400413163',
    'priceRange' => '₹₹-₹₹₹',
    'currenciesAccepted' => 'INR',
    'openingHours' => 'Tu-Su 11:00-20:00',
    'openingHoursSpecification' => [
        [
            '@type' => 'OpeningHoursSpecification',
            'dayOfWeek' => ['Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
            'opens' => '11:00',
            'closes' => '20:00',
        ],
    ],
    'areaServed' => ['Mumbai', 'Maharashtra', 'India'],
    'address' => [
        '@type' => 'PostalAddress',
        'streetAddress' => 'Shyamkamal Building B, Wing B-1, Flat 104, First Floor, Agarwal Market, Vile Parle East',
        'addressLocality' => 'Mumbai',
        'addressRegion' => 'MH',
        'postalCode' => '400057',
        'addressCountry' => 'IN',
    ],
    'sameAs' => [
        'https://www.instagram.com/flyrobe_srishringarr/',
        'https://www.facebook.com/srishringarr/',
        'https://in.pinterest.com/srishringarr/',
    ],
];

// Page metadata state
$title = 'Sri Shringarr | Bridal Lehengas & Jewellery on Rent';
$description = 'Rent or buy bridal lehengas, evening gowns, Kundan, Polki & AD jewellery at Sri Shringarr Mumbai. Custom-fitted luxury rentals delivered across India.';
$keywords = 'bridal jewellery on rent, bridal lehenga on rent Mumbai, Kundan jewellery rental, designer gown on rent, Sri Shringarr';
$imageUrl = $SITE_ORIGIN . '/banners/rental-collection.jpg';
$preloadProductImage = '';
$canonicalUrl = $SITE_ORIGIN . ($requestUri === '/' ? '/' : $requestUri);
$pageType = 'website';
$robotsContent = $isValidRoute ? 'index, follow, max-image-preview:large' : 'noindex, follow';
$hasNoindexQuery = !empty($_GET['days'])
    || !empty($_GET['sku'])
    || !empty($_GET['search'])
    || !empty($_GET['sort'])
    || !empty($_GET['color'])
    || !empty($_GET['filter'])
    || (isset($_GET['page']) && (int)$_GET['page'] > 1);
if ($isValidRoute && $hasNoindexQuery) {
    $robotsContent = 'noindex, follow';
    if (!headers_sent()) {
        header('X-Robots-Tag: noindex, follow');
    }
}
$schemas = [];
$ssrBodyHtml = '';

$categoryMetaMap = [
    '/shop' => [
        'title' => 'Shop, Rent & Buy Bridal Wear & Jewellery | Sri Shringarr',
        'h1' => 'Shop, Rent & Buy Bridal Couture & Heritage Jewellery',
        'desc' => 'Browse over 3,000 designer bridal lehengas, evening gowns, Kundan necklaces, Polki sets, and statement earrings available to rent or buy.',
    ],
    '/bridal' => [
        'title' => 'Bridal Wear on Rent & Buy in Mumbai | Sri Shringarr',
        'h1' => 'Bridal Wear & Designer Outfits on Rent & Buy',
        'desc' => 'Rent handcrafted bridal lehengas, reception evening gowns, trail gowns, and Indo-western outfits custom-fitted by Sri Shringarr in Vile Parle East, Mumbai.',
    ],
    '/bridal/lehenga-choli' => [
        'title' => 'Bridal Lehenga Choli on Rent in Mumbai | Sri Shringarr',
        'h1' => 'Bridal Lehenga Choli Collection',
        'desc' => 'Luxury embroidered bridal and sangeet lehenga cholis available for rent and purchase with custom blouse fitting and dry-cleaning included.',
    ],
    '/bridal/evening-gowns' => [
        'title' => 'Designer Evening & Reception Gowns on Rent | Sri Shringarr',
        'h1' => 'Designer Evening Gowns',
        'desc' => 'Rent cocktail, engagement, and reception designer evening gowns from Sri Shringarr Mumbai with doorstep delivery across India.',
    ],
    '/bridal/indo-western-outfits' => [
        'title' => 'Indo-Western Outfits on Rent & Buy | Sri Shringarr',
        'h1' => 'Indo-Western Outfits',
        'desc' => 'Statement drape sarees, cape sets, and contemporary Indo-western bridal outfits available to rent or buy.',
    ],
    '/bridal/trail-gowns' => [
        'title' => 'Trail & Infinity Gowns on Rent | Sri Shringarr',
        'h1' => 'Trail Gowns & Infinity Gowns',
        'desc' => 'Dramatic flowing trail gowns and infinity maternity/pre-wedding photoshoot gowns available for rent across India.',
    ],
    '/jewellery' => [
        'title' => 'Bridal Jewellery on Rent & Buy Mumbai | Sri Shringarr',
        'h1' => 'Bridal & Heritage Jewellery on Rent & Buy',
        'desc' => 'Explore Kundan, Polki, Temple, Antique, and American Diamond jewellery sets, earrings, mathapattis, and bridal accessories on rent or purchase.',
    ],
    '/jewellery/necklace-sets' => [
        'title' => 'Bridal Necklace Sets on Rent & Buy | Sri Shringarr',
        'h1' => 'Bridal Necklace Sets',
        'desc' => 'Rent heirloom Kundan, Vilandi Polki, Temple, and American Diamond bridal necklace sets for weddings, receptions, and sangeets.',
    ],
    '/jewellery/necklace-sets/kundan' => [
        'title' => 'Kundan Bridal Necklace Sets on Rent | Sri Shringarr',
        'h1' => 'Kundan Necklace Sets',
        'desc' => 'Handcrafted Rajasthani & bridal Kundan choker and rani haar necklace sets available to rent or buy at Sri Shringarr.',
    ],
    '/jewellery/necklace-sets/american-diamond' => [
        'title' => 'American Diamond (AD) Necklace Sets on Rent | Sri Shringarr',
        'h1' => 'American Diamond Necklace Sets',
        'desc' => 'Sparkling cubic zirconia & American Diamond necklace sets for cocktail nights, engagements, and receptions.',
    ],
    '/jewellery/necklace-sets/vilandi-polki' => [
        'title' => 'Vilandi & Polki Necklace Sets on Rent | Sri Shringarr',
        'h1' => 'Vilandi & Polki Necklace Sets',
        'desc' => 'Royal Vilandi and Polki bridal jewellery sets with matching earrings and tikka available on rent.',
    ],
    '/jewellery/necklace-sets/antique' => [
        'title' => 'Antique Gold Jewellery Sets on Rent | Sri Shringarr',
        'h1' => 'Antique Necklace Sets',
        'desc' => 'Traditional antique matte-gold and heritage temple necklaces available to rent or buy across India.',
    ],
    '/jewellery/earrings' => [
        'title' => 'Bridal & Statement Earrings on Rent | Sri Shringarr',
        'h1' => 'Designer Earrings & Jhumkas',
        'desc' => 'Rent Kundan chandbalis, jhumkas, Vilandi drops, and American Diamond earrings curated for bridal and festive looks.',
    ],
    '/jewellery/damini-mathapatti' => [
        'title' => 'Bridal Mathapatti & Damini on Rent | Sri Shringarr',
        'h1' => 'Damini & Mathapatti Collection',
        'desc' => 'Complete your bridal look with handcrafted Kundan, pearl, and antique gold mathapattis and daminis.',
    ],
    '/jewellery/tikka' => [
        'title' => 'Maang Tikka & Passa on Rent | Sri Shringarr',
        'h1' => 'Maang Tikka Collection',
        'desc' => 'Statement Kundan, Polki, and pearl maang tikkas available for rent and purchase.',
    ],
    '/jewellery/bangles' => [
        'title' => 'Bridal Bangles & Kadas on Rent | Sri Shringarr',
        'h1' => 'Bridal Bangles & Kadas',
        'desc' => 'Kundan, Polki, and antique gold bridal bangles and kadas to pair with your wedding lehenga.',
    ],
    '/how-it-works' => [
        'title' => 'How Bridal Rental Works & Delivery | Sri Shringarr',
        'h1' => 'How Bridal Outfit & Jewellery Rental Works',
        'desc' => 'Learn how Sri Shringarr handles 3 to 7-day rentals, custom blouse/lehenga tailoring, refundable security deposits, sanitization, and doorstep return pickup.',
    ],
    '/about' => [
        'title' => 'About Sri Shringarr Fashion Studio — Vile Parle, Mumbai',
        'h1' => 'About Sri Shringarr Fashion Studio',
        'desc' => 'Founded in Mumbai, Sri Shringarr offers luxury designer bridal wear and statement imitation jewellery for rent and purchase.',
    ],
    '/faq' => [
        'title' => 'Rental FAQs — Deposits & Shipping | Sri Shringarr',
        'h1' => 'Frequently Asked Questions',
        'desc' => 'Answers on rental durations, security deposits, custom alterations, hygiene sanitization, and pan-India delivery at Sri Shringarr.',
    ],
    '/contact' => [
        'title' => 'Contact & Visit Our Mumbai Studio | Sri Shringarr',
        'h1' => 'Contact Sri Shringarr — Vile Parle East, Mumbai',
        'desc' => 'Visit Shyamkamal Building B/1, Office 104, Vile Parle East, Mumbai (Tue–Sun, 11 AM–8 PM; Closed Monday) or call +91 74004 13163 for bridal styling & bookings.',
    ],
    '/blogs' => [
        'title' => 'Bridal Fashion & Jewellery Journal | Sri Shringarr',
        'h1' => 'Bridal Fashion & Jewellery Journal',
        'desc' => 'Explore bridal lehenga rental guides, Kundan & Polki jewellery styling tips, and wedding fashion inspiration from Sri Shringarr, Mumbai.',
    ],
    '/client-diary' => [
        'title' => 'Client Diary — Real Brides of Sri Shringarr',
        'h1' => 'Client Diary',
        'desc' => 'See real brides styled in Sri Shringarr designer lehengas, evening gowns, and heritage bridal jewellery.',
    ],
    '/testimonials' => [
        'title' => 'Customer Reviews & Testimonials | Sri Shringarr',
        'h1' => 'Client Reviews & Testimonials',
        'desc' => 'Read verified reviews from brides and families who rented or purchased bridal wear and jewellery from Sri Shringarr.',
    ],
    '/terms' => [
        'title' => 'Terms, Rental Policy & Refunds | Sri Shringarr',
        'h1' => 'Terms & Rental Policy',
        'desc' => 'Rental terms, security deposit refund policy, shipping timelines, and cancellation rules at Sri Shringarr.',
    ],
    '/shipping-policy' => [
        'title' => 'Shipping & Delivery Policy | Sri Shringarr',
        'h1' => 'Shipping & Delivery Policy',
        'desc' => 'Pan-India shipping slabs, 1–2 business days dispatch, 5:00 PM IST order cutoff, and 3–7 business days delivery at Sri Shringarr.',
    ],
    '/return-policy' => [
        'title' => 'Return, Exchange & Refund Policy | Sri Shringarr',
        'h1' => 'Return & Refund Policy',
        'desc' => '7-day returns and exchanges on ready-to-buy items with free return shipping paid by Sri Shringarr.',
    ],
    '/privacy-policy' => [
        'title' => 'Privacy Policy | Sri Shringarr',
        'h1' => 'Privacy Policy',
        'desc' => 'How Sri Shringarr Fashion Studio collects, secures, and protects your customer and payment information.',
    ],
];

function ss_lookup_live_page_seo(string $requestUri): ?array {
    if (!ss_bootstrap_api(ss_find_api_dir()) || empty($GLOBALS['con'])) {
        return null;
    }
    $con = $GLOBALS['con'];
    @mysqli_set_charset($con, 'utf8mb4');
    $norm = '/' . ltrim($requestUri, '/');
    $noSlash = ltrim($norm, '/');
    $alt = ($norm === '/how-it-works') ? 'how-it-works.php' : $noSlash;

    $stmt = @mysqli_prepare($con, "SELECT * FROM seo_meta WHERE page_type IN ('category','page','static') AND url_slug IN (?, ?, ?) ORDER BY CASE WHEN url_slug = ? THEN 0 ELSE 1 END, updated_at DESC LIMIT 1");
    if (!$stmt) return null;
    mysqli_stmt_bind_param($stmt, "ssss", $norm, $noSlash, $alt, $norm);
    @mysqli_stmt_execute($stmt);
    $res = mysqli_stmt_get_result($stmt);
    $row = $res ? mysqli_fetch_assoc($res) : null;
    mysqli_stmt_close($stmt);
    if (!$row) return null;

    $faqs = [];
    if (!empty($row['faqs_json'])) {
        $dec = json_decode((string)$row['faqs_json'], true);
        if (is_array($dec)) {
            foreach ($dec as $f) {
                if (!empty($f['question']) && !empty($f['answer'])) {
                    $faqs[] = ['question' => (string)$f['question'], 'answer' => (string)$f['answer']];
                }
            }
        }
    }
    $row['faqs'] = $faqs;
    return $row;
}

function ss_resolve_category_og_image(string $requestUri, string $siteOrigin): string {
    if (strpos($requestUri, '/bridal/evening-gowns') === 0 || strpos($requestUri, '/bridal/trail-gowns') === 0) {
        return $siteOrigin . '/banners/evening-gown.jpg';
    }
    if (strpos($requestUri, '/bridal/indo-western') === 0) {
        return $siteOrigin . '/banner/banner-indowestern-emerald.jpg';
    }
    if (strpos($requestUri, '/bridal') === 0) {
        return $siteOrigin . '/banners/bridal-lehenga.jpg';
    }
    if (strpos($requestUri, '/jewellery/necklace-sets/american-diamond') === 0) {
        return $siteOrigin . '/banners/american-diamond.jpg';
    }
    if (strpos($requestUri, '/jewellery/necklace-sets/kundan') === 0 || strpos($requestUri, '/jewellery/necklace-sets/vilandi-polki') === 0) {
        return $siteOrigin . '/banners/kundan-jewellery.jpg';
    }
    if (strpos($requestUri, '/jewellery') === 0) {
        return $siteOrigin . '/banners/necklace-sets.jpg';
    }
    return $siteOrigin . '/banners/rental-collection.jpg';
}

function ss_build_category_showcase(string $requestUri, string $siteOrigin): array {
    $isBridal = (strpos($requestUri, '/bridal') === 0);
    $isJewel  = (strpos($requestUri, '/jewellery') === 0);

    // Pick keyword filter from last URL segment when browsing a sub-collection
    $kw = '';
    if (strpos($requestUri, 'lehenga') !== false) $kw = 'lehenga';
    elseif (strpos($requestUri, 'gown') !== false) $kw = 'gown';
    elseif (strpos($requestUri, 'indo-western') !== false) $kw = 'indo';
    elseif (strpos($requestUri, 'kundan') !== false) $kw = 'kundan';
    elseif (strpos($requestUri, 'polki') !== false || strpos($requestUri, 'vilandi') !== false) $kw = 'polki';
    elseif (strpos($requestUri, 'american-diamond') !== false) $kw = 'diamond';
    elseif (strpos($requestUri, 'earring') !== false) $kw = 'earring';
    elseif (strpos($requestUri, 'bangle') !== false) $kw = 'bangle';
    elseif (strpos($requestUri, 'tikka') !== false) $kw = 'tikka';
    elseif (strpos($requestUri, 'mathapatti') !== false || strpos($requestUri, 'damini') !== false) $kw = 'mathapatti';
    elseif (strpos($requestUri, 'antique') !== false || strpos($requestUri, 'south-indian') !== false) $kw = 'antique';
    elseif (strpos($requestUri, 'necklace') !== false) $kw = 'necklace';

    $items = [];
    if (ss_bootstrap_api(ss_find_api_dir()) && !empty($GLOBALS['con'])) {
        $con = $GLOBALS['con'];
        @mysqli_set_charset($con, 'utf8mb4');
        $kwEsc = mysqli_real_escape_string($con, $kw);

        if ($isBridal || !$isJewel) {
            $limG = $isBridal ? 8 : 4;
            $whereG = $kw !== '' ? " AND LOWER(gproduct_name) LIKE '%{$kwEsc}%'" : '';
            $qG = "SELECT gproduct_id AS id, gproduct_name AS name, gproduct_image AS image, sales_price, rent_price FROM garment_product WHERE TRIM(IFNULL(gproduct_name,'')) <> '' AND TRIM(IFNULL(gproduct_image,'')) <> '' AND gproduct_image NOT LIKE '%default.jpg%'{$whereG} ORDER BY gproduct_id DESC LIMIT {$limG}";
            $resG = @mysqli_query($con, $qG);
            if ($resG && mysqli_num_rows($resG) === 0 && $kw !== '') {
                $resG = @mysqli_query($con, "SELECT gproduct_id AS id, gproduct_name AS name, gproduct_image AS image, sales_price, rent_price FROM garment_product WHERE TRIM(IFNULL(gproduct_name,'')) <> '' AND TRIM(IFNULL(gproduct_image,'')) <> '' AND gproduct_image NOT LIKE '%default.jpg%' ORDER BY gproduct_id DESC LIMIT {$limG}");
            }
            if ($resG) {
                while ($r = mysqli_fetch_assoc($resG)) {
                    $items[] = $r;
                }
            }
        }

        if ($isJewel || !$isBridal) {
            $limJ = $isJewel ? 8 : 4;
            $whereJ = ($isJewel && $kw !== '') ? " AND LOWER(product_name) LIKE '%{$kwEsc}%'" : '';
            $qJ = "SELECT product_id AS id, product_name AS name, product_image AS image, sales_price, rent_price FROM product WHERE TRIM(IFNULL(product_name,'')) <> '' AND TRIM(IFNULL(product_image,'')) <> '' AND product_image NOT LIKE '%default.jpg%'{$whereJ} ORDER BY product_id DESC LIMIT {$limJ}";
            $resJ = @mysqli_query($con, $qJ);
            if ($resJ && mysqli_num_rows($resJ) === 0 && $kw !== '') {
                $resJ = @mysqli_query($con, "SELECT product_id AS id, product_name AS name, product_image AS image, sales_price, rent_price FROM product WHERE TRIM(IFNULL(product_name,'')) <> '' AND TRIM(IFNULL(product_image,'')) <> '' AND product_image NOT LIKE '%default.jpg%' ORDER BY product_id DESC LIMIT {$limJ}");
            }
            if ($resJ) {
                while ($r = mysqli_fetch_assoc($resJ)) {
                    $items[] = $r;
                }
            }
        }
    }

    $html = '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:18px;margin:28px 0 36px;">';
    $schemaImages = [];
    $schemaListItems = [];
    $cardIdx = 0;
    foreach ($items as $it) {
        $id = (int)$it['id'];
        $name = trim((string)$it['name']);
        $slug = ss_slugify($name);
        if ($id <= 0 || $slug === '') continue;
        $imgUrl = ss_normalize_image_url((string)$it['image'], $siteOrigin);
        $validImgs = ss_filter_and_sort_images([$imgUrl], $siteOrigin);
        $imgUrl = $validImgs[0] ?? $imgUrl;
        $href = $siteOrigin . '/product/' . $slug . '-' . $id;
        $rentP = (float)($it['rent_price'] ?? 0);
        $saleP = (float)($it['sales_price'] ?? 0);
        $priceParts = [];
        if ($rentP > 0) $priceParts[] = 'Rent ' . ss_format_inr($rentP);
        if ($saleP > 0) $priceParts[] = 'Buy ' . ss_format_inr($saleP);
        $priceLine = implode(' · ', $priceParts);

        $lazyAttr = $cardIdx < 3 ? '' : 'loading="lazy" ';
        $cardIdx++;
        if (count($schemaImages) < 6 && !in_array($imgUrl, $schemaImages, true)) {
            $schemaImages[] = $imgUrl;
        }
        $schemaListItems[] = [
            '@type' => 'ListItem',
            'position' => count($schemaListItems) + 1,
            'url' => $href,
            'name' => $name,
            'image' => $imgUrl,
        ];

        $html .= '<article style="background:#141414;border:1px solid #262626;border-radius:8px;overflow:hidden;padding:12px;">'
            . '<a href="' . htmlspecialchars($href, ENT_QUOTES, 'UTF-8') . '" style="color:inherit;text-decoration:none;">'
            . '<img src="' . htmlspecialchars($imgUrl, ENT_QUOTES, 'UTF-8') . '" alt="' . htmlspecialchars($name, ENT_QUOTES, 'UTF-8') . '" ' . $lazyAttr . 'width="400" height="500" style="width:100%;height:240px;object-fit:cover;border-radius:4px;" />'
            . '<h2 style="font-size:14px;color:#FAF6F0;margin:10px 0 4px;">' . htmlspecialchars($name, ENT_QUOTES, 'UTF-8') . '</h2>'
            . ($priceLine !== '' ? '<p style="font-size:12px;color:#C9A96E;margin:0;">' . htmlspecialchars($priceLine, ENT_QUOTES, 'UTF-8') . '</p>' : '')
            . '</a></article>';
    }

    // Always include curated visual collection tiles so crawler never sees 0 images even without DB
    $banners = $isJewel ? [
        ['/banners/kundan-jewellery.webp', 'Kundan & Polki Bridal Jewellery Sets on Rent & Buy', '/jewellery/necklace-sets/kundan'],
        ['/banners/necklace-sets.webp', 'Temple & Antique Gold Bridal Necklace Sets', '/jewellery/necklace-sets'],
        ['/banners/american-diamond.webp', 'American Diamond CZ Cocktail & Wedding Jewellery', '/jewellery/necklace-sets/american-diamond'],
        ['/banner/banner-maharani-suite.webp', 'Maharani Bridal Jewellery Suite Mumbai', '/jewellery/bridal-jewellery'],
    ] : [
        ['/banners/bridal-lehenga.webp', 'Hand-Embroidered Bridal Lehengas on Rent & Buy in Mumbai', '/bridal/lehenga-choli'],
        ['/banners/evening-gown.webp', 'Designer Evening & Reception Gowns on Rent', '/bridal/evening-gowns'],
        ['/banner/banner-indowestern-emerald.webp', 'Indo-Western Sangeet & Mehendi Outfits on Rent', '/bridal/indo-western-outfits'],
        ['/banner/banner-lehenga-kundan.webp', 'Complete Bridal Look — Lehenga & Kundan Jewellery', '/shop'],
    ];

    foreach ($banners as $b) {
        $html .= '<article style="background:#141414;border:1px solid #262626;border-radius:8px;overflow:hidden;padding:12px;">'
            . '<a href="' . htmlspecialchars($siteOrigin . $b[2], ENT_QUOTES, 'UTF-8') . '" style="color:inherit;text-decoration:none;">'
            . '<img src="' . htmlspecialchars($siteOrigin . $b[0], ENT_QUOTES, 'UTF-8') . '" alt="' . htmlspecialchars($b[1], ENT_QUOTES, 'UTF-8') . '" loading="lazy" width="600" height="360" style="width:100%;height:180px;object-fit:cover;border-radius:4px;" />'
            . '<p style="font-size:13px;color:#FAF6F0;margin:8px 0 0;">' . htmlspecialchars($b[1], ENT_QUOTES, 'UTF-8') . '</p>'
            . '</a></article>';
    }
    $html .= '</div>';

    $html .= '<p style="font-size:13px;color:#BDB4A5;line-height:1.7;margin:0;">'
        . 'Explore: <a href="' . $siteOrigin . '/bridal/lehenga-choli" style="color:#C9A96E;">Bridal Lehengas</a> · '
        . '<a href="' . $siteOrigin . '/bridal/evening-gowns" style="color:#C9A96E;">Evening Gowns</a> · '
        . '<a href="' . $siteOrigin . '/bridal/indo-western-outfits" style="color:#C9A96E;">Indo-Western</a> · '
        . '<a href="' . $siteOrigin . '/jewellery/necklace-sets" style="color:#C9A96E;">Necklace Sets</a> · '
        . '<a href="' . $siteOrigin . '/jewellery/earrings" style="color:#C9A96E;">Earrings</a> · '
        . '<a href="' . $siteOrigin . '/shop" style="color:#C9A96E;">All Products</a>'
        . '</p>';

    return [
        'html' => $html,
        'images' => $schemaImages,
        'list_items' => $schemaListItems,
    ];
}

function ss_render_category_showcase(string $requestUri, string $siteOrigin): string {
    return ss_build_category_showcase($requestUri, $siteOrigin)['html'];
}

// ── 1. PRODUCT ROUTE: /product/<slug>-<id> or /product/<id> ──────────────────
if (preg_match('#^/product/(?:(.*)-)?(\d+)$#', $requestUri, $matches)) {
    $urlSlugPrefix = trim((string)$matches[1], '-');
    $productId = (int)$matches[2];
    $apiDir = ss_find_api_dir();
    $dbConnected = ss_bootstrap_api($apiDir);
    $con = $GLOBALS['con'] ?? null;

    if ($dbConnected && $con && $productId > 0) {
        mysqli_set_charset($con, 'utf8mb4');

        // Look up candidates in both `product` (jewellery) and `garment_product` (garments)
        // so overlapping numeric IDs never pick the wrong catalog item.
        $jRow = null;
        $gRow = null;

        $jr = @mysqli_query($con, "SELECT product_id AS id, product_name AS name, product_code AS code, product_desc AS description, short_desc, meta_title, meta_description, meta_keywords, product_image AS image, sales_price, rent_price, deposit, price_source, availability, brand_name, brand_color, size_avail, subcat_id, categories_id FROM product WHERE product_id = $productId LIMIT 1");
        if ($jr && mysqli_num_rows($jr) > 0) {
            $jRow = mysqli_fetch_assoc($jr);
        }

        $gr = @mysqli_query($con, "SELECT gproduct_id AS id, gproduct_name AS name, gproduct_code AS code, gproduct_desc AS description, short_desc, meta_title, meta_description, meta_keywords, gproduct_image AS image, sales_price, rent_price, deposit, price_source, availability, brand_name, brand_color, size_avail, garment_id FROM garment_product WHERE gproduct_id = $productId LIMIT 1");
        if ($gr && mysqli_num_rows($gr) > 0) {
            $gRow = mysqli_fetch_assoc($gr);
        }

        $resolvedType = null;
        $fallbackRow = null;
        if ($jRow && $gRow) {
            if ($urlSlugPrefix !== '') {
                similar_text($urlSlugPrefix, ss_slugify((string)$jRow['name']), $jSim);
                similar_text($urlSlugPrefix, ss_slugify((string)$gRow['name']), $gSim);
                if ($gSim > $jSim) {
                    $resolvedType = 'garments';
                    $fallbackRow = $gRow;
                } else {
                    $resolvedType = 'jewellery';
                    $fallbackRow = $jRow;
                }
            } else {
                $resolvedType = 'jewellery';
                $fallbackRow = $jRow;
            }
        } elseif ($jRow) {
            $resolvedType = 'jewellery';
            $fallbackRow = $jRow;
        } elseif ($gRow) {
            $resolvedType = 'garments';
            $fallbackRow = $gRow;
        }

        if (!$resolvedType || !$fallbackRow) {
            // Product ID does not exist in DB -> proper 404 (prevents soft-404 in GSC)
            http_response_code(404);
            header('X-Robots-Tag: noindex');
            $robotsContent = 'noindex, follow';
            $title = 'Product Not Found | Sri Shringarr';
            $description = 'The requested bridal outfit or jewellery piece could not be found.';
            $ssrBodyHtml = '<main style="max-width:960px;margin:0 auto;padding:120px 20px 60px;color:#FAF6F0;">'
                . '<h1 style="font-family:Cinzel,serif;font-size:32px;margin:0 0 12px 0;">Product Not Found</h1>'
                . '<p style="color:#E0D8C8;margin:0 0 20px 0;">This piece may have been archived or moved.</p>'
                . '<a href="/shop" style="color:#C9A96E;">Browse all collections</a>'
                . '</main>';
        } else {
            // Prefer full ProductService resolution (includes POS pricing, inventory, DiscountService, seo_meta, gallery)
            $fullProduct = null;
            if (class_exists('\API\Services\ProductService')) {
                try {
                    $svc = new \API\Services\ProductService();
                    $fullProduct = $svc->getProductDetail($productId, $resolvedType);
                    @restore_error_handler();
                    @restore_exception_handler();
                } catch (\Throwable $e) {
                    @restore_error_handler();
                    @restore_exception_handler();
                    $fullProduct = null;
                }
            }

            $productName = trim((string)($fullProduct['name'] ?? $fallbackRow['name']));
            $sku = trim((string)($fullProduct['code'] ?? $fallbackRow['code'])) ?: ('SS-' . $productId);
            $brandName = trim((string)($fullProduct['brand_name'] ?? $fallbackRow['brand_name'] ?? '')) ?: 'Sri Shringarr';
            $availabilityMode = trim((string)($fullProduct['details']['availability'] ?? $fallbackRow['availability'] ?? 'both')) ?: 'both';
            $rentPrice = (float)($fullProduct['details']['rent_price'] ?? $fallbackRow['rent_price'] ?? 0);
            $salePrice = (float)($fullProduct['details']['sale_price'] ?? $fallbackRow['sales_price'] ?? 0);
            $mrp = (float)($fullProduct['details']['mrp'] ?? 0);
            if ($salePrice <= 0 && $mrp > 0) {
                $salePrice = $mrp;
            }
            $inventory = isset($fullProduct['details']['inventory']) ? (int)$fullProduct['details']['inventory'] : 1;
            $inStock = $inventory > 0;
            $stockSchemaUrl = $inStock ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock';

            $rawDesc = (string)($fullProduct['product_desc'] ?? $fallbackRow['description'] ?? '');
            $shortDesc = (string)($fullProduct['short_desc'] ?? $fallbackRow['short_desc'] ?? '');
            $cleanDescFull = ss_clean_text($rawDesc !== '' ? $rawDesc : $shortDesc, 800);
            $cleanDescMeta = ss_clean_text(
                ($fullProduct['meta_description'] ?? $fallbackRow['meta_description'] ?? '') !== ''
                    ? ($fullProduct['meta_description'] ?? $fallbackRow['meta_description'])
                    : ($shortDesc !== '' ? $shortDesc : ($rawDesc !== '' ? $rawDesc : "Rent or buy {$productName} from Sri Shringarr's Mumbai bridal studio.")),
                160
            );

            $images = [];
            if (!empty($fullProduct['images']) && is_array($fullProduct['images'])) {
                foreach ($fullProduct['images'] as $im) {
                    $u = ss_normalize_image_url($im, $SITE_ORIGIN);
                    if (!preg_match('/default\.jpg$/i', $u) && !in_array($u, $images, true)) {
                        $images[] = $u;
                    }
                }
            }
            if (empty($images)) {
                $imgField = ($resolvedType === 'jewellery') ? 'product_id' : 'gproduct_id';
                $imgQ = @mysqli_query($con, "SELECT img_name FROM product_images_new WHERE $imgField = $productId ORDER BY rank ASC, id ASC LIMIT 5");
                if ($imgQ) {
                    while ($imgRow = mysqli_fetch_assoc($imgQ)) {
                        if (!empty($imgRow['img_name'])) {
                            $u = ss_normalize_image_url($imgRow['img_name'], $SITE_ORIGIN);
                            if (!in_array($u, $images, true)) {
                                $images[] = $u;
                            }
                        }
                    }
                }
            }
            if (empty($images) && !empty($fallbackRow['image'])) {
                $images[] = ss_normalize_image_url((string)$fallbackRow['image'], $SITE_ORIGIN);
            }
            $images = ss_filter_and_sort_images($images, $SITE_ORIGIN);
            if (empty($images)) {
                $images[] = $SITE_ORIGIN . '/logo-transparent.png';
            }

            $imageUrl = $images[0];
            if (!preg_match('/logo-transparent\.png$/i', $imageUrl)) {
                $preloadProductImage = $imageUrl;
            }

            $categoryLabel = ($resolvedType === 'garments') ? 'Bridal Wear' : 'Jewellery';
            $categoryPath = ($resolvedType === 'garments') ? '/bridal' : '/jewellery';
            $canonicalSlug = ss_slugify($productName);
            $canonicalPath = $canonicalSlug !== ''
                ? ('/product/' . $canonicalSlug . '-' . $productId)
                : ('/product/' . $productId);
            $canonicalUrl = $SITE_ORIGIN . $canonicalPath;

            // Redirect ALL outdated/mismatched product slugs (e.g. /product/kamar-patta-kp203-13250,
            // /product/-11237, or /product/11237) to the single canonical URL via 301
            if ($canonicalSlug !== '' && $canonicalPath !== $requestUri) {
                header('Location: ' . $canonicalUrl, true, 301);
                exit;
            }
            $pageType = 'product';

            $metaTitleOverride = ss_clean_text((string)($fullProduct['meta_title'] ?? $fallbackRow['meta_title'] ?? ''));
            $title = ss_trim_title($metaTitleOverride !== ''
                ? $metaTitleOverride
                : "{$productName} — Rent & Buy {$categoryLabel} | Sri Shringarr", 62);
            $description = $cleanDescMeta;
            $metaKeywordsVal = trim((string)($fullProduct['meta_keywords'] ?? $fallbackRow['meta_keywords'] ?? ''));
            if ($metaKeywordsVal !== '') {
                $keywords = $metaKeywordsVal;
            } else {
                $keywords = implode(', ', array_filter([$productName, $categoryLabel, $sku, 'rent in Mumbai', 'Sri Shringarr']));
            }

            // Build Offer(s): put Buy Offer first for Merchant Center structured data,
            // omit Offer.name so crawlers never mistake "Buy Price" for Product.name,
            // and never emit a fake 0 INR Offer for unavailable/unpriced items.
            $offers = [];
            $returnPolicySchema = ss_offer_return_policy_schema();
            if ($salePrice > 0 && $availabilityMode !== 'rent') {
                $offers[] = [
                    '@type' => 'Offer',
                    'description' => 'Buy Price',
                    'url' => $canonicalUrl,
                    'price' => round($salePrice, 2),
                    'priceCurrency' => 'INR',
                    'itemCondition' => 'https://schema.org/NewCondition',
                    'availability' => $stockSchemaUrl,
                    'shippingDetails' => ss_offer_shipping_schema($salePrice),
                    'hasMerchantReturnPolicy' => $returnPolicySchema,
                    'seller' => ['@type' => 'Organization', 'name' => 'Sri Shringarr'],
                ];
            }
            if ($rentPrice > 0 && $availabilityMode !== 'sell') {
                $offers[] = [
                    '@type' => 'Offer',
                    'description' => '3-Day Rental',
                    'url' => $canonicalUrl,
                    'price' => round($rentPrice, 2),
                    'priceCurrency' => 'INR',
                    'availability' => $stockSchemaUrl,
                    'shippingDetails' => ss_offer_shipping_schema($rentPrice),
                    'hasMerchantReturnPolicy' => $returnPolicySchema,
                    'seller' => ['@type' => 'Organization', 'name' => 'Sri Shringarr'],
                ];
            }

            $gmcProductId = ($resolvedType === 'garments' ? 'SS-G-' : 'SS-J-') . $productId;
            $productSchemaData = [
                '@context' => 'https://schema.org',
                '@type' => 'Product',
                'productID' => $gmcProductId,
                'name' => $productName,
                'url' => $canonicalUrl,
                'description' => $cleanDescFull !== '' ? $cleanDescFull : $cleanDescMeta,
                'image' => count($images) > 1 ? $images : $images[0],
                'sku' => $sku !== '' ? $sku : $gmcProductId,
                'mpn' => $sku !== '' ? $sku : $gmcProductId,
                'category' => $categoryLabel,
                'brand' => ['@type' => 'Brand', 'name' => $brandName],
            ];
            if (!empty($offers)) {
                $productSchemaData['offers'] = count($offers) > 1 ? $offers : $offers[0];
            }

            $breadcrumbSchemaData = [
                '@context' => 'https://schema.org',
                '@type' => 'BreadcrumbList',
                'itemListElement' => [
                    ['@type' => 'ListItem', 'position' => 1, 'name' => 'Home', 'item' => $SITE_ORIGIN . '/'],
                    ['@type' => 'ListItem', 'position' => 2, 'name' => $categoryLabel, 'item' => $SITE_ORIGIN . $categoryPath],
                    ['@type' => 'ListItem', 'position' => 3, 'name' => $productName, 'item' => $canonicalUrl],
                ],
            ];

            $schemas[] = $productSchemaData;
            $schemas[] = $breadcrumbSchemaData;
            $schemas[] = $orgSchema;

            // Build clean SSR HTML body inside #root so Googlebot sees the actual product immediately
            $escName = htmlspecialchars($productName, ENT_QUOTES, 'UTF-8');
            $escImg = htmlspecialchars($imageUrl, ENT_QUOTES, 'UTF-8');
            $escSku = htmlspecialchars($sku, ENT_QUOTES, 'UTF-8');
            $escBrand = htmlspecialchars($brandName, ENT_QUOTES, 'UTF-8');
            $escCat = htmlspecialchars($categoryLabel, ENT_QUOTES, 'UTF-8');
            $escDescHtml = htmlspecialchars($cleanDescFull !== '' ? $cleanDescFull : $cleanDescMeta, ENT_QUOTES, 'UTF-8');

            $priceLines = '';
            if ($rentPrice > 0 && $availabilityMode !== 'sell') {
                $priceLines .= '<p style="margin:0 0 8px 0;font-size:20px;color:#C9A96E;"><strong>Rent: ' . ss_format_inr($rentPrice) . '</strong> <span style="font-size:13px;color:#E0D8C8;">/ 3 days rental</span></p>';
            }
            if ($salePrice > 0 && $availabilityMode !== 'rent') {
                $priceLines .= '<p style="margin:0 0 8px 0;font-size:16px;color:#FAF6F0;">Buy: ' . ss_format_inr($salePrice) . '</p>';
            }
            if ($mrp > 0) {
                $priceLines .= '<p style="margin:0 0 12px 0;font-size:13px;color:#A8A095;">MRP: ' . ss_format_inr($mrp) . '</p>';
            }

            $stockLabel = $inStock ? 'In Stock — Ready for Mumbai Trial &amp; Pan-India Delivery' : 'Currently Out of Stock';
            $depositVal = (float)($fullProduct['details']['deposit'] ?? $fallbackRow['deposit'] ?? 0);
            $rawColor = trim((string)($fullProduct['brand_color'] ?? $fallbackRow['brand_color'] ?? ''));
            $colorArr = json_decode($rawColor, true);
            $colorText = is_array($colorArr) ? implode(', ', array_filter(array_map('strval', $colorArr))) : trim($rawColor, " []\"'");
            $sizeText = trim((string)($fullProduct['size_avail'] ?? $fallbackRow['size_avail'] ?? ''));
            $availText = $availabilityMode === 'rent' ? 'Rent Only (3–7 Days)' : ($availabilityMode === 'sell' ? 'Buy Only' : 'Available to Rent (3–7 Days) or Buy');

            // Gallery HTML (up to 6 images so Googlebot indexes all product angles)
            $galleryImgs = array_slice($images, 0, 6);
            $galleryHtml = '<img src="' . $escImg . '" alt="' . $escName . ' — ' . $escCat . ' at Sri Shringarr" fetchpriority="high" width="520" height="680" style="width:100%;max-width:520px;border-radius:12px;object-fit:cover;background:#141414;" />';
            if (count($galleryImgs) > 1) {
                $galleryHtml .= '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(90px,1fr));gap:10px;margin-top:12px;max-width:520px;">';
                foreach (array_slice($galleryImgs, 1) as $gIdx => $gUrl) {
                    $galleryHtml .= '<img src="' . htmlspecialchars($gUrl, ENT_QUOTES, 'UTF-8') . '" alt="' . $escName . ' — Angle ' . ($gIdx + 2) . ' | Sri Shringarr" loading="lazy" width="160" height="200" style="width:100%;height:120px;object-fit:cover;border-radius:6px;background:#141414;" />';
                }
                $galleryHtml .= '</div>';
            }

            // Product Specifications grid
            $specRows = [
                'SKU' => $sku,
                'Category' => $categoryLabel,
                'Brand' => $brandName,
                'Availability' => $availText,
            ];
            if ($depositVal > 0 && $availabilityMode !== 'sell') $specRows['Refundable Deposit'] = ss_format_inr($depositVal);
            if ($colorText !== '') $specRows['Color'] = $colorText;
            if ($sizeText !== '') $specRows['Size / Fit'] = $sizeText;
            $specRows['Dispatch & Delivery'] = '1–2 business days dispatch · 3–7 days pan-India delivery';
            $specRows['Studio Trial'] = 'Shyamkamal Building B/1, Office 104, Agarwal Market, Vile Parle East, Mumbai (Tue–Sun, 11 AM–8 PM; Closed Mondays) · +91 74004 13163';

            $specsHtml = '<dl style="display:grid;grid-template-columns:minmax(130px,auto) 1fr;gap:8px 16px;margin:20px 0 0;padding:16px;background:#141414;border:1px solid #262626;border-radius:8px;font-size:13px;">';
            foreach ($specRows as $sKey => $sVal) {
                $specsHtml .= '<dt style="color:#A8A095;font-weight:600;">' . htmlspecialchars($sKey, ENT_QUOTES, 'UTF-8') . '</dt>'
                    . '<dd style="color:#FAF6F0;margin:0;">' . htmlspecialchars($sVal, ENT_QUOTES, 'UTF-8') . '</dd>';
            }
            $specsHtml .= '</dl>';

            // Concise product-level Rent vs Buy & Delivery FAQ + FAQPage JSON-LD
            $productFaqs = [
                [
                    'question' => "How does renting {$productName} work at Sri Shringarr?",
                    'answer' => "Standard rental duration is 3 days (flexible 3–7 day plans available) with custom fitting and steam sanitization before handover. A refundable security deposit is returned after the item is returned safely.",
                ],
                [
                    'question' => "Can I try {$productName} in Mumbai or order from outside Mumbai?",
                    'answer' => "Yes! Visit our Vile Parle East showroom (Shyamkamal Building B/1, Office 104, Agarwal Market) Tuesday–Sunday from 11 AM to 8 PM (Closed Mondays), or WhatsApp +91 74004 13163 for video call styling and pan-India courier delivery.",
                ],
                [
                    'question' => "What is your return and shipping policy?",
                    'answer' => "Orders are dispatched in 1–2 business days with 3–7 days pan-India delivery. Ready-to-buy pieces include a 7-day return window with free return shipping.",
                ],
            ];
            $schemas[] = [
                '@context' => 'https://schema.org',
                '@type' => 'FAQPage',
                'mainEntity' => array_map(static fn($fq) => [
                    '@type' => 'Question',
                    'name' => $fq['question'],
                    'acceptedAnswer' => ['@type' => 'Answer', 'text' => $fq['answer']],
                ], $productFaqs),
            ];
            $faqHtml = '<section style="margin:32px 0 0;padding-top:20px;border-top:1px solid #262626;"><h2 style="font-family:Cinzel,serif;font-size:19px;color:#FAF6F0;margin:0 0 12px;">Rental, Sizing &amp; Delivery FAQs</h2>';
            foreach ($productFaqs as $fq) {
                $faqHtml .= '<div style="margin-bottom:12px;"><h3 style="font-size:14px;color:#FAF6F0;margin:0 0 4px;">' . htmlspecialchars($fq['question'], ENT_QUOTES, 'UTF-8') . '</h3><p style="font-size:13px;line-height:1.65;color:#BDB4A5;margin:0;">' . htmlspecialchars($fq['answer'], ENT_QUOTES, 'UTF-8') . '</p></div>';
            }
            $faqHtml .= '</section>';

            // Internal cross-links to 6 similar pieces from the same catalog table
            $groupId = ($resolvedType === 'garments') ? (int)($fallbackRow['garment_id'] ?? 0) : (int)($fallbackRow['subcat_id'] ?? 0);
            $similarHtml = ss_build_similar_products_html($con, $resolvedType, $productId, $groupId, $productName, $SITE_ORIGIN);

            // Discreet visible multilingual regional summary if seo_meta/meta_keywords contains Devanagari/Gujarati
            $multilingualHtml = ss_render_multilingual_section($keywords);

            $ssrBodyHtml = '<main style="max-width:1120px;margin:0 auto;padding:112px 20px 64px;color:#FAF6F0;background:#0A0A0A;">'
                . '<nav aria-label="Breadcrumb" style="font-size:12px;color:#A8A095;margin-bottom:20px;">'
                . '<a href="/" style="color:#A8A095;text-decoration:none;">Home</a> &rsaquo; '
                . '<a href="' . $categoryPath . '" style="color:#A8A095;text-decoration:none;">' . $escCat . '</a> &rsaquo; '
                . '<span style="color:#C9A96E;">' . $escName . '</span>'
                . '</nav>'
                . '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:32px;align-items:start;">'
                . '<div>' . $galleryHtml . '</div>'
                . '<div>'
                . '<p style="font-size:11px;letter-spacing:0.18em;text-transform:uppercase;color:#C9A96E;margin:0 0 10px 0;">' . $escCat . ' &middot; SKU ' . $escSku . ' &middot; ' . $escBrand . '</p>'
                . '<h1 style="font-family:Cinzel,serif;font-size:clamp(24px,3.2vw,36px);line-height:1.2;margin:0 0 16px 0;color:#FAF6F0;">' . $escName . '</h1>'
                . $priceLines
                . '<p style="font-size:13px;color:#E0D8C8;margin:0 0 16px 0;">' . $stockLabel . '</p>'
                . '<h2 style="font-family:Cinzel,serif;font-size:18px;margin:20px 0 8px 0;color:#FAF6F0;">About this piece</h2>'
                . '<p style="font-size:14px;line-height:1.7;color:#E0D8C8;margin:0;">' . $escDescHtml . '</p>'
                . $specsHtml
                . '</div></div>'
                . $faqHtml
                . $multilingualHtml
                . $similarHtml
                . '</main>';
        }
    }
}
// ── 2. BLOG POST ROUTE: /blogs/<slug> ────────────────────────────────────────
elseif (preg_match('#^/blogs/(.+)$#', $requestUri, $bMatches)) {
    $rawBlogSlug = trim($bMatches[1], '/');
    $blogId = preg_match('/-(\d+)$/', $rawBlogSlug, $idM) ? (int)$idM[1] : 0;
    $apiDir = ss_find_api_dir();
    $dbConnected = ss_bootstrap_api($apiDir);
    $con = $GLOBALS['con'] ?? null;

    if ($dbConnected && $con) {
        mysqli_set_charset($con, 'utf8mb4');
        $blogRow = null;
        if ($blogId > 0) {
            $br = @mysqli_query($con, "SELECT id, title, content, image, link, created_at FROM blogs WHERE id = $blogId AND isPublished = 1 AND status = 1 LIMIT 1");
            if ($br && mysqli_num_rows($br) > 0) {
                $blogRow = mysqli_fetch_assoc($br);
            }
        } elseif ($rawBlogSlug !== '') {
            $escSlug = mysqli_real_escape_string($con, $rawBlogSlug);
            $br = @mysqli_query($con, "SELECT id, title, content, image, link, created_at FROM blogs WHERE link = '$escSlug' AND isPublished = 1 AND status = 1 LIMIT 1");
            if ($br && mysqli_num_rows($br) > 0) {
                $blogRow = mysqli_fetch_assoc($br);
            }
        }

        if ($blogRow) {
            $bTitle = trim((string)$blogRow['title']);
            $bContent = (string)$blogRow['content'];
            if (strpos($bContent, '&lt;') !== false) {
                $bContent = html_entity_decode($bContent, ENT_QUOTES | ENT_HTML5, 'UTF-8');
            }
            $bPlain = ss_clean_text($bContent, 1600);
            $bDesc = ss_clean_text($bContent, 160);
            $bImg = trim((string)($blogRow['image'] ?? ''));
            if ($bImg === '' && preg_match('/<img[^>]+src=["\']([^"\']+)["\']/i', $bContent, $imgM)) {
                $bImg = trim($imgM[1]);
            }
            $imageUrl = $bImg !== '' ? ss_normalize_image_url($bImg, $SITE_ORIGIN) : ($SITE_ORIGIN . '/logo-transparent.png');

            $linkSlug = mysqli_real_escape_string($con, trim((string)($blogRow['link'] ?? ''), '/'));
            if ($linkSlug !== '') {
                $mr = @mysqli_query($con, "SELECT meta_title, meta_description FROM seo_meta WHERE page_type = 'blog' AND url_slug = '$linkSlug' LIMIT 1");
                if ($mr && ($mRow = mysqli_fetch_assoc($mr))) {
                    if (!empty($mRow['meta_title'])) $bTitle = $mRow['meta_title'];
                    if (!empty($mRow['meta_description'])) $bDesc = $mRow['meta_description'];
                }
            }

            $title = $bTitle . ' | Sri Shringarr';
            $description = $bDesc;
            $pageType = 'article';
            $canonicalUrl = $SITE_ORIGIN . '/blogs/' . $rawBlogSlug;
            $schemas[] = [
                '@context' => 'https://schema.org',
                '@type' => 'Article',
                'headline' => $bTitle,
                'description' => $bDesc,
                'image' => $imageUrl,
                'mainEntityOfPage' => $canonicalUrl,
                'publisher' => ['@type' => 'Organization', 'name' => 'Sri Shringarr'],
            ];
            $schemas[] = [
                '@context' => 'https://schema.org',
                '@type' => 'BreadcrumbList',
                'itemListElement' => [
                    ['@type' => 'ListItem', 'position' => 1, 'name' => 'Home', 'item' => $SITE_ORIGIN . '/'],
                    ['@type' => 'ListItem', 'position' => 2, 'name' => 'Bridal Journal', 'item' => $SITE_ORIGIN . '/blogs'],
                    ['@type' => 'ListItem', 'position' => 3, 'name' => $bTitle, 'item' => $canonicalUrl],
                ],
            ];
            $schemas[] = $orgSchema;
            $ssrBodyHtml = '<main style="max-width:860px;margin:0 auto;padding:112px 20px 64px;color:#FAF6F0;background:#0A0A0A;">'
                . '<h1 style="font-family:Cinzel,serif;font-size:clamp(24px,3.2vw,38px);margin:0 0 16px 0;">' . htmlspecialchars($bTitle, ENT_QUOTES, 'UTF-8') . '</h1>'
                . '<p style="font-size:15px;line-height:1.8;color:#E0D8C8;">' . htmlspecialchars($bPlain, ENT_QUOTES, 'UTF-8') . '</p>'
                . '</main>';
        }
    }
}
// ── 3. CATEGORY, SHOP, & STATIC ROUTES ───────────────────────────────────────
elseif ($requestUri !== '/') {
    $matched = $categoryMetaMap[$requestUri] ?? null;

    if (!$matched && (strpos($requestUri, '/bridal/') === 0 || strpos($requestUri, '/jewellery/') === 0 || strpos($requestUri, '/collections/') === 0)) {
        $segments = array_values(array_filter(explode('/', $requestUri)));
        $lastSeg = end($segments) ?: 'Collection';
        $label = ucwords(str_replace('-', ' ', $lastSeg));
        $sectionLabel = ($segments[0] === 'bridal') ? 'Bridal Wear' : 'Jewellery';
        $matched = [
            'title' => "{$label} — {$sectionLabel} on Rent & Buy | Sri Shringarr",
            'h1' => $label,
            'desc' => "Explore {$label} in our {$sectionLabel} collection — handcrafted luxury pieces available to rent or purchase at Sri Shringarr, Mumbai.",
        ];
    }

    $liveSeo = $isValidRoute ? ss_lookup_live_page_seo($requestUri) : null;
    if ($liveSeo) {
        if (!$matched) {
            $matched = [
                'title' => (string)($liveSeo['meta_title'] ?: 'Sri Shringarr'),
                'h1' => (string)($liveSeo['h1'] ?: 'Sri Shringarr'),
                'desc' => (string)($liveSeo['meta_description'] ?: $description),
            ];
        } else {
            if (!empty(trim((string)($liveSeo['meta_title'] ?? '')))) {
                $matched['title'] = trim((string)$liveSeo['meta_title']);
            }
            if (!empty(trim((string)($liveSeo['h1'] ?? '')))) {
                $matched['h1'] = trim((string)$liveSeo['h1']);
            }
            if (!empty(trim((string)($liveSeo['meta_description'] ?? '')))) {
                $matched['desc'] = trim((string)$liveSeo['meta_description']);
            }
        }
        if (!empty(trim((string)($liveSeo['meta_keywords'] ?? '')))) {
            $keywords = trim((string)$liveSeo['meta_keywords']);
        }
    }

    if ($matched) {
        $title = ss_trim_title($matched['title'], 62);
        $description = $matched['desc'];
        $imageUrl = ss_resolve_category_og_image($requestUri, $SITE_ORIGIN);

        $isCollectionRoute = ($requestUri === '/shop'
            || strpos($requestUri, '/bridal') === 0
            || strpos($requestUri, '/jewellery') === 0
            || strpos($requestUri, '/collections') === 0);

        $showcaseHtml = '';
        if ($requestUri === '/contact') {
            $schemas[] = [
                '@context' => 'https://schema.org',
                '@type' => 'ContactPage',
                'name' => $matched['h1'],
                'description' => $matched['desc'],
                'url' => $canonicalUrl,
                'mainEntity' => ['@id' => $SITE_ORIGIN . '/#business'],
            ];
            $showcaseHtml = '<section style="margin:24px 0 32px;padding:20px;background:#141414;border:1px solid #262626;border-radius:10px;font-size:14px;line-height:1.8;color:#E0D8C8;">'
                . '<h2 style="font-family:Cinzel,serif;font-size:20px;color:#FAF6F0;margin:0 0 10px;">Vile Parle East Showroom Details</h2>'
                . '<p style="margin:0 0 6px;"><strong>Address:</strong> Shyamkamal Building B/1, Office No. 104, 1st Floor, Agarwal Market, Vile Parle East, Mumbai 400057</p>'
                . '<p style="margin:0 0 6px;"><strong>Hours:</strong> Tuesday – Sunday: 11:00 AM – 8:00 PM IST · Closed Mondays</p>'
                . '<p style="margin:0;"><strong>Call / WhatsApp:</strong> <a href="tel:+917400413163" style="color:#C9A96E;">+91 74004 13163</a> · <a href="https://wa.me/917400413163" style="color:#C9A96E;">Chat on WhatsApp</a> · Email: support@srishringarr.com</p>'
                . '</section>';
        } elseif ($requestUri === '/blogs') {
            $blogPostsSchema = [];
            $blogCardsHtml = '';
            if (ss_bootstrap_api(ss_find_api_dir()) && !empty($GLOBALS['con'])) {
                $conB = $GLOBALS['con'];
                @mysqli_set_charset($conB, 'utf8mb4');
                $bRes = @mysqli_query($conB, "SELECT id, title, content, image, link, created_at FROM blogs WHERE isPublished = 1 AND status = 1 ORDER BY id DESC LIMIT 12");
                if ($bRes) {
                    while ($br = mysqli_fetch_assoc($bRes)) {
                        $bid = (int)$br['id'];
                        $bTit = trim((string)($br['title'] ?? ''));
                        $bLink = trim((string)($br['link'] ?? ''));
                        $bBase = ($bLink !== '' && strpos($bLink, 'http') !== 0) ? trim($bLink, '/') : ss_slugify($bTit);
                        if ($bBase === '') $bBase = 'article';
                        $bUrl = $SITE_ORIGIN . '/blogs/' . $bBase . '-' . $bid;
                        $bPlain = ss_clean_text((string)($br['content'] ?? ''), 150);
                        $bImgRaw = trim((string)($br['image'] ?? ''));
                        $bImgUrl = $bImgRaw !== '' ? ss_normalize_image_url($bImgRaw, $SITE_ORIGIN) : ($SITE_ORIGIN . '/banners/rental-collection.jpg');
                        $blogPostsSchema[] = [
                            '@type' => 'BlogPosting',
                            'headline' => $bTit,
                            'url' => $bUrl,
                            'image' => $bImgUrl,
                            'description' => $bPlain,
                        ];
                        $blogCardsHtml .= '<article style="background:#141414;border:1px solid #262626;border-radius:8px;overflow:hidden;padding:12px;">'
                            . '<a href="' . htmlspecialchars($bUrl, ENT_QUOTES, 'UTF-8') . '" style="color:inherit;text-decoration:none;">'
                            . '<img src="' . htmlspecialchars($bImgUrl, ENT_QUOTES, 'UTF-8') . '" alt="' . htmlspecialchars($bTit, ENT_QUOTES, 'UTF-8') . '" loading="lazy" width="400" height="240" style="width:100%;height:170px;object-fit:cover;border-radius:4px;" />'
                            . '<h2 style="font-size:15px;color:#FAF6F0;margin:10px 0 6px;">' . htmlspecialchars($bTit, ENT_QUOTES, 'UTF-8') . '</h2>'
                            . '<p style="font-size:12px;color:#BDB4A5;margin:0;line-height:1.5;">' . htmlspecialchars($bPlain, ENT_QUOTES, 'UTF-8') . '</p>'
                            . '</a></article>';
                    }
                }
            }
            $blogSchema = [
                '@context' => 'https://schema.org',
                '@type' => 'Blog',
                'name' => $matched['h1'],
                'description' => $matched['desc'],
                'url' => $canonicalUrl,
                'publisher' => ['@type' => 'Organization', 'name' => 'Sri Shringarr'],
            ];
            if (!empty($blogPostsSchema)) {
                $blogSchema['blogPost'] = $blogPostsSchema;
            }
            $schemas[] = $blogSchema;
            if ($blogCardsHtml !== '') {
                $showcaseHtml = '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:18px;margin:28px 0 24px;">' . $blogCardsHtml . '</div>';
            }
        } elseif ($requestUri === '/about') {
            $schemas[] = [
                '@context' => 'https://schema.org',
                '@type' => 'AboutPage',
                'name' => $matched['h1'],
                'description' => $matched['desc'],
                'url' => $canonicalUrl,
                'mainEntity' => ['@id' => $SITE_ORIGIN . '/#business'],
            ];
        } elseif (!$isCollectionRoute) {
            $schemas[] = [
                '@context' => 'https://schema.org',
                '@type' => 'WebPage',
                'name' => $matched['h1'],
                'description' => $matched['desc'],
                'url' => $canonicalUrl,
            ];
            if ($requestUri === '/testimonials') {
                $showcaseHtml = '<section style="margin:24px 0;padding:20px;background:#141414;border:1px solid #262626;border-radius:10px;color:#E0D8C8;">'
                    . '<p style="font-size:15px;color:#C9A96E;margin:0 0 8px;"><strong>Rated 4.7 ★ on Google · 328 Verified Client Reviews</strong></p>'
                    . '<p style="font-size:14px;line-height:1.7;margin:0;">Read real feedback from Mumbai and pan-India brides who rented or purchased bridal lehengas, reception gowns, and Kundan, Polki &amp; American Diamond jewellery from Flyrobe | Sri Shringarr Fashion Studio.</p>'
                    . '</section>';
            }
        } else {
            $showcaseData = ss_build_category_showcase($requestUri, $SITE_ORIGIN);
            $showcaseHtml = $showcaseData['html'] ?? '';
            $collectionImages = $showcaseData['images'] ?? [];
            if (!in_array($imageUrl, $collectionImages, true)) {
                array_unshift($collectionImages, $imageUrl);
            }

            $collectionSchema = [
                '@context' => 'https://schema.org',
                '@type' => 'CollectionPage',
                'name' => $matched['h1'],
                'description' => $matched['desc'],
                'url' => $canonicalUrl,
                'image' => array_slice($collectionImages, 0, 5),
                'primaryImageOfPage' => [
                    '@type' => 'ImageObject',
                    'url' => $collectionImages[0] ?? $imageUrl,
                ],
            ];
            if (!empty($showcaseData['list_items'])) {
                $collectionSchema['mainEntity'] = [
                    '@type' => 'ItemList',
                    'numberOfItems' => count($showcaseData['list_items']),
                    'itemListElement' => $showcaseData['list_items'],
                ];
            }
            $schemas[] = $collectionSchema;
        }
        $schemas[] = $orgSchema;

        $liveCopySection = '';
        if ($liveSeo && !empty(trim((string)($liveSeo['intro_copy_html'] ?? '')))) {
            $safeCopy = strip_tags((string)$liveSeo['intro_copy_html'], '<p><h2><h3><ul><ol><li><strong><em><a><br>');
            $liveCopySection .= '<section style="margin:32px 0;padding-top:24px;border-top:1px solid #262626;font-size:14px;line-height:1.75;color:#D6CEC0;">' . $safeCopy . '</section>';
        }
        if ($liveSeo && !empty($liveSeo['faqs'])) {
            $faqEntities = [];
            $faqItemsHtml = '';
            foreach ($liveSeo['faqs'] as $fq) {
                $faqEntities[] = [
                    '@type' => 'Question',
                    'name' => $fq['question'],
                    'acceptedAnswer' => ['@type' => 'Answer', 'text' => $fq['answer']],
                ];
                $faqItemsHtml .= '<div style="margin-bottom:14px;"><h3 style="font-size:15px;color:#FAF6F0;margin:0 0 4px;">' . htmlspecialchars($fq['question'], ENT_QUOTES, 'UTF-8') . '</h3><p style="font-size:13px;color:#BDB4A5;margin:0;">' . htmlspecialchars($fq['answer'], ENT_QUOTES, 'UTF-8') . '</p></div>';
            }
            $schemas[] = [
                '@context' => 'https://schema.org',
                '@type' => 'FAQPage',
                'mainEntity' => $faqEntities,
            ];
            $liveCopySection .= '<section style="margin:24px 0 0;padding-top:20px;border-top:1px solid #262626;"><h2 style="font-family:Cinzel,serif;font-size:20px;color:#FAF6F0;margin:0 0 14px;">Frequently Asked Questions</h2>' . $faqItemsHtml . '</section>';
        }

        // Default FAQ schema on /faq when DB has no custom FAQs yet
        if ($requestUri === '/faq' && (!$liveSeo || empty($liveSeo['faqs']))) {
            $defaultFaqs = [
                ['question' => 'What are Sri Shringarr studio timings? Are you open on Mondays?', 'answer' => 'Our Vile Parle East, Mumbai showroom is open Tuesday to Sunday from 11:00 AM to 8:00 PM IST. We are closed every Monday.'],
                ['question' => 'How does bridal outfit & jewellery rental work?', 'answer' => 'Standard rental is 3 days (3, 4, 5, 6, or 7-day options available) with custom fitting alterations, steam sanitization, and a refundable security deposit.'],
                ['question' => 'Can I buy outfits and jewellery instead of renting?', 'answer' => 'Yes! Many bridal lehengas, evening gowns, and Kundan, Polki & American Diamond jewellery pieces are available to both Rent and Buy.'],
                ['question' => 'Do you deliver outside Mumbai?', 'answer' => 'Yes. Outstation brides can book video call styling via WhatsApp (+91 74004 13163) and receive pan-India courier delivery in 2–3 business days after dispatch.'],
            ];
            $schemas[] = [
                '@context' => 'https://schema.org',
                '@type' => 'FAQPage',
                'mainEntity' => array_map(static fn($fq) => [
                    '@type' => 'Question',
                    'name' => $fq['question'],
                    'acceptedAnswer' => ['@type' => 'Answer', 'text' => $fq['answer']],
                ], $defaultFaqs),
            ];
            $faqHtmlDefault = '<section style="margin:24px 0 0;padding-top:20px;border-top:1px solid #262626;">';
            foreach ($defaultFaqs as $fq) {
                $faqHtmlDefault .= '<div style="margin-bottom:14px;"><h2 style="font-size:16px;color:#FAF6F0;margin:0 0 4px;">' . htmlspecialchars($fq['question'], ENT_QUOTES, 'UTF-8') . '</h2><p style="font-size:14px;color:#BDB4A5;margin:0;">' . htmlspecialchars($fq['answer'], ENT_QUOTES, 'UTF-8') . '</p></div>';
            }
            $faqHtmlDefault .= '</section>';
            $liveCopySection .= $faqHtmlDefault;
        }

        // Expose multilingual Hindi/Marathi/Gujarati seo_meta keywords visibly (never keyword stuffing)
        $liveCopySection .= ss_render_multilingual_section($keywords);

        $ssrBodyHtml = '<main style="max-width:1120px;margin:0 auto;padding:112px 20px 64px;color:#FAF6F0;background:#0A0A0A;">'
            . '<h1 style="font-family:Cinzel,serif;font-size:clamp(26px,3.5vw,40px);margin:0 0 14px 0;">' . htmlspecialchars($matched['h1'], ENT_QUOTES, 'UTF-8') . '</h1>'
            . '<p style="font-size:15px;line-height:1.7;color:#E0D8C8;max-width:720px;">' . htmlspecialchars($matched['desc'], ENT_QUOTES, 'UTF-8') . '</p>'
            . $showcaseHtml
            . $liveCopySection
            . '</main>';
    } elseif (!$isValidRoute) {
        $title = 'Page Not Found | Sri Shringarr';
        $description = 'The page you are looking for does not exist on Sri Shringarr.';
        $ssrBodyHtml = '<main style="max-width:960px;margin:0 auto;padding:120px 20px 60px;color:#FAF6F0;">'
            . '<h1 style="font-family:Cinzel,serif;font-size:32px;margin:0 0 12px 0;">Page Not Found</h1>'
            . '<p style="color:#E0D8C8;margin:0 0 20px 0;">Explore our bridal lehengas and jewellery collections.</p>'
            . '<a href="/shop" style="color:#C9A96E;">Go to Shop</a>'
            . '</main>';
    } else {
        $schemas[] = $orgSchema;
        $ssrBodyHtml = '<main style="max-width:1120px;margin:0 auto;padding:112px 20px 64px;color:#FAF6F0;background:#0A0A0A;">'
            . '<h1 style="font-family:Cinzel,serif;font-size:30px;margin:0;">Sri Shringarr</h1>'
            . '</main>';
    }
} elseif ($requestUri === '/') {
    $schemas[] = $orgSchema;
    $schemas[] = [
        '@context' => 'https://schema.org',
        '@type' => 'WebSite',
        '@id' => $SITE_ORIGIN . '/#website',
        'url' => $SITE_ORIGIN . '/',
        'name' => 'Sri Shringarr',
        'potentialAction' => [
            '@type' => 'SearchAction',
            'target' => $SITE_ORIGIN . '/shop?search={search_term_string}',
            'query-input' => 'required name=search_term_string',
        ],
    ];
}

// ── 4. SERVE BUILT index.html WITH CLEAN SEO INJECTION ───────────────────────
$indexPath = __DIR__ . '/index.html';
if (!file_exists($indexPath) || !is_readable($indexPath)) {
    http_response_code(500);
    echo 'Error: index.html missing or unreadable.';
    exit;
}

$html = file_get_contents($indexPath);
if ($html === false) {
    http_response_code(500);
    echo 'Error reading index.html';
    exit;
}

// For all non-home routes, strip homepage banner preloads & homepage hero shell
if ($requestUri !== '/') {
    $html = preg_replace('/<!--\s*Responsive LCP Image Preload:.*?-->\s*/s', '', $html);
    $html = preg_replace('/<link\s+rel="preload"\s+as="image"\s+href="\/banners\/rental-collection-[^"]+"\s*[^>]*>\s*/i', '', $html);

    if ($ssrBodyHtml !== '') {
        if (strpos($html, '<!-- HERO_SHELL_START -->') !== false && strpos($html, '<!-- HERO_SHELL_END -->') !== false) {
            $html = preg_replace(
                '/<!-- HERO_SHELL_START -->.*?<!-- HERO_SHELL_END -->/s',
                $ssrBodyHtml,
                $html,
                1
            );
        } else {
            // Fallback for older index.html without markers
            $html = preg_replace(
                '/<div id="root">.*?<\/div>\s*(?=<script\b)/s',
                '<div id="root">' . $ssrBodyHtml . "</div>\n    ",
                $html,
                1
            );
        }
    }
}

// Remove static homepage <meta name="description" ...> so we never emit duplicates
$html = preg_replace('/<meta\s+name="description"\s+content="[^"]*"\s*\/?>\s*/i', '', $html);

$escTitle = htmlspecialchars($title, ENT_QUOTES, 'UTF-8');
$escDesc = htmlspecialchars($description, ENT_QUOTES, 'UTF-8');
$escKeywords = htmlspecialchars($keywords, ENT_QUOTES, 'UTF-8');
$escImage = htmlspecialchars($imageUrl, ENT_QUOTES, 'UTF-8');
$escCanonical = htmlspecialchars($canonicalUrl, ENT_QUOTES, 'UTF-8');
$escPageType = htmlspecialchars($pageType, ENT_QUOTES, 'UTF-8');
$escRobots = htmlspecialchars($robotsContent, ENT_QUOTES, 'UTF-8');

$headBlock = "\n    <!-- Dynamic SEO & Structured Data -->\n";
if ($preloadProductImage !== '') {
    $headBlock .= "    <link rel=\"preload\" as=\"image\" href=\"" . htmlspecialchars($preloadProductImage, ENT_QUOTES, 'UTF-8') . "\" fetchpriority=\"high\" />\n";
}
$headBlock .= "    <title>{$escTitle}</title>\n"
    . "    <meta name=\"description\" content=\"{$escDesc}\" data-static-seo=\"true\" />\n"
    . "    <meta name=\"keywords\" content=\"{$escKeywords}\" data-static-seo=\"true\" />\n"
    . "    <meta name=\"robots\" content=\"{$escRobots}\" data-static-seo=\"true\" />\n"
    . "    <link rel=\"canonical\" href=\"{$escCanonical}\" data-static-seo=\"true\" />\n"
    . "    <meta property=\"og:title\" content=\"{$escTitle}\" data-static-seo=\"true\" />\n"
    . "    <meta property=\"og:description\" content=\"{$escDesc}\" data-static-seo=\"true\" />\n"
    . "    <meta property=\"og:image\" content=\"{$escImage}\" data-static-seo=\"true\" />\n"
    . "    <meta property=\"og:url\" content=\"{$escCanonical}\" data-static-seo=\"true\" />\n"
    . "    <meta property=\"og:type\" content=\"{$escPageType}\" data-static-seo=\"true\" />\n"
    . "    <meta property=\"og:site_name\" content=\"Sri Shringarr\" data-static-seo=\"true\" />\n"
    . "    <meta name=\"twitter:card\" content=\"summary_large_image\" data-static-seo=\"true\" />\n"
    . "    <meta name=\"twitter:title\" content=\"{$escTitle}\" data-static-seo=\"true\" />\n"
    . "    <meta name=\"twitter:description\" content=\"{$escDesc}\" data-static-seo=\"true\" />\n"
    . "    <meta name=\"twitter:image\" content=\"{$escImage}\" data-static-seo=\"true\" />\n";

foreach ($schemas as $schemaObj) {
    $json = json_encode($schemaObj, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
    if ($json !== false) {
        $headBlock .= "    <script type=\"application/ld+json\" data-static-seo=\"true\">{$json}</script>\n";
    }
}

if (strpos($html, '<!-- HOME_SEO_START -->') !== false && strpos($html, '<!-- HOME_SEO_END -->') !== false) {
    $html = preg_replace('/<!-- HOME_SEO_START -->.*?<!-- HOME_SEO_END -->/s', $headBlock, $html, 1);
} else {
    $html = preg_replace('/<title>.*?<\/title>/s', $headBlock, $html, 1);
}

if (!headers_sent()) {
    header('Content-Type: text/html; charset=UTF-8');
    header('Cache-Control: no-cache, no-store, must-revalidate');
    header('Pragma: no-cache');
    header('Expires: 0');
}

echo $html;
