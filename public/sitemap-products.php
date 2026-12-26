<?php
/**
 * Dynamic Products & Image Sitemap Generator (UTF-8 + Google Image Sitemap)
 *
 * Emits all active jewellery & garment products with non-empty names and
 * verified image tags (<image:image>) for Google Images discovery.
 */

// Find API/config.php across local & deployed layouts
$configPaths = [
    __DIR__ . '/API/config.php',
    __DIR__ . '/../API/config.php',
    __DIR__ . '/../../API/config.php',
    dirname(__DIR__, 2) . '/API/config.php',
];

$configLoaded = false;
foreach ($configPaths as $configPath) {
    if (file_exists($configPath)) {
        require_once $configPath;
        $configLoaded = true;
        break;
    }
}

if (!$configLoaded || empty($con)) {
    header('HTTP/1.1 500 Internal Server Error');
    echo 'Configuration not found';
    exit;
}

@mysqli_set_charset($con, 'utf8mb4');
header('Content-Type: application/xml; charset=utf-8');
header('Cache-Control: public, max-age=3600');

echo '<?xml version="1.0" encoding="UTF-8"?>' . "\n";
echo '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">' . "\n";

$SITE_ORIGIN = 'https://srishringarr.com';
$lastmodDefault = date('Y-m-d');

function sm_slug(string $name): string {
    $s = strtolower($name);
    $s = preg_replace('/[^\w\s-]/', '', $s);
    $s = preg_replace('/[\s_-]+/', '-', $s);
    return trim((string)$s, '-');
}

function sm_norm_img(?string $raw, string $siteOrigin): string {
    $raw = trim((string)$raw);
    if ($raw === '' || stripos($raw, 'default.jpg') !== false) {
        return '';
    }
    if (preg_match('#^https?://#i', $raw)) {
        return str_replace(' ', '%20', $raw);
    }
    $clean = ltrim(str_replace(['../../yn/uploads', '../yn/uploads', '/yn/uploads', 'yn/uploads/'], ['', '', '', ''], $raw), '/');
    return str_replace(' ', '%20', $siteOrigin . '/yn/uploads/' . $clean);
}

// Preload gallery images (up to 4 per product) in single batched query for fast generation
$jImgs = [];
$gImgs = [];
$imgRes = @mysqli_query($con, "SELECT product_id, gproduct_id, img_name FROM product_images_new WHERE TRIM(IFNULL(img_name,'')) <> '' AND img_name NOT LIKE '%default.jpg%' ORDER BY rank ASC, id ASC");
if ($imgRes) {
    while ($ir = mysqli_fetch_assoc($imgRes)) {
        $u = sm_norm_img((string)$ir['img_name'], $SITE_ORIGIN);
        if ($u === '') continue;
        $pid = (int)$ir['product_id'];
        $gid = (int)$ir['gproduct_id'];
        if ($pid > 0 && count($jImgs[$pid] ?? []) < 4 && !in_array($u, $jImgs[$pid] ?? [], true)) {
            $jImgs[$pid][] = $u;
        }
        if ($gid > 0 && count($gImgs[$gid] ?? []) < 4 && !in_array($u, $gImgs[$gid] ?? [], true)) {
            $gImgs[$gid][] = $u;
        }
    }
}

// 1. All active jewellery products (include date_added if available for accurate lastmod)
$jewelResult = @mysqli_query($con, "SELECT product_id AS id, product_name AS name, product_image AS main_img, date_added FROM product WHERE TRIM(IFNULL(product_name, '')) <> '' ORDER BY product_id DESC");
if ($jewelResult) {
    while ($p = mysqli_fetch_assoc($jewelResult)) {
        $id = (int)$p['id'];
        $name = trim((string)$p['name']);
        $slug = sm_slug($name);
        if ($id <= 0 || $slug === '') continue;

        $imgs = $jImgs[$id] ?? [];
        $mainU = sm_norm_img((string)($p['main_img'] ?? ''), $SITE_ORIGIN);
        if ($mainU !== '' && !in_array($mainU, $imgs, true)) {
            array_unshift($imgs, $mainU);
        }
        $imgs = array_slice(array_values(array_unique($imgs)), 0, 4);

        $lm = !empty($p['date_added']) && strtotime((string)$p['date_added']) > 946684800
            ? date('Y-m-d', strtotime((string)$p['date_added']))
            : $lastmodDefault;
        $url = $SITE_ORIGIN . '/product/' . $slug . '-' . $id;

        echo "  <url>\n";
        echo "    <loc>" . htmlspecialchars($url, ENT_XML1, 'UTF-8') . "</loc>\n";
        echo "    <lastmod>{$lm}</lastmod>\n";
        echo "    <changefreq>weekly</changefreq>\n";
        echo "    <priority>0.8</priority>\n";
        foreach ($imgs as $imUrl) {
            echo "    <image:image>\n";
            echo "      <image:loc>" . htmlspecialchars($imUrl, ENT_XML1, 'UTF-8') . "</image:loc>\n";
            echo "      <image:title>" . htmlspecialchars($name, ENT_XML1, 'UTF-8') . "</image:title>\n";
            echo "    </image:image>\n";
        }
        echo "  </url>\n";
    }
}

// 2. All active garment products
$garmentResult = @mysqli_query($con, "SELECT gproduct_id AS id, gproduct_name AS name, gproduct_image AS main_img, date_added FROM garment_product WHERE TRIM(IFNULL(gproduct_name, '')) <> '' ORDER BY gproduct_id DESC");
if ($garmentResult) {
    while ($p = mysqli_fetch_assoc($garmentResult)) {
        $id = (int)$p['id'];
        $name = trim((string)$p['name']);
        $slug = sm_slug($name);
        if ($id <= 0 || $slug === '') continue;

        $imgs = $gImgs[$id] ?? [];
        $mainU = sm_norm_img((string)($p['main_img'] ?? ''), $SITE_ORIGIN);
        if ($mainU !== '' && !in_array($mainU, $imgs, true)) {
            array_unshift($imgs, $mainU);
        }
        $imgs = array_slice(array_values(array_unique($imgs)), 0, 4);

        $lm = !empty($p['date_added']) && strtotime((string)$p['date_added']) > 946684800
            ? date('Y-m-d', strtotime((string)$p['date_added']))
            : $lastmodDefault;
        $url = $SITE_ORIGIN . '/product/' . $slug . '-' . $id;

        echo "  <url>\n";
        echo "    <loc>" . htmlspecialchars($url, ENT_XML1, 'UTF-8') . "</loc>\n";
        echo "    <lastmod>{$lm}</lastmod>\n";
        echo "    <changefreq>weekly</changefreq>\n";
        echo "    <priority>0.8</priority>\n";
        foreach ($imgs as $imUrl) {
            echo "    <image:image>\n";
            echo "      <image:loc>" . htmlspecialchars($imUrl, ENT_XML1, 'UTF-8') . "</image:loc>\n";
            echo "      <image:title>" . htmlspecialchars($name, ENT_XML1, 'UTF-8') . "</image:title>\n";
            echo "    </image:image>\n";
        }
        echo "  </url>\n";
    }
}

echo '</urlset>';
mysqli_close($con);
