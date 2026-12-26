<?php
/**
 * Dynamic Blogs Sitemap Generator (UTF-8 + Google Image Sitemap)
 */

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

$res = @mysqli_query($con, "SELECT id, title, content, image, link, created_at FROM blogs WHERE isPublished = 1 AND status = 1 ORDER BY id DESC");
if ($res) {
    while ($row = mysqli_fetch_assoc($res)) {
        $id = (int)$row['id'];
        $title = trim((string)($row['title'] ?? ''));
        $link = trim((string)($row['link'] ?? ''));
        $base = ($link !== '' && strpos($link, 'http') !== 0)
            ? trim($link, '/')
            : strtolower(trim((string)preg_replace('/[^a-z0-9]+/i', '-', $title), '-'));
        if ($base === '') $base = 'article';
        $url = $SITE_ORIGIN . '/blogs/' . $base . '-' . $id;

        $lm = !empty($row['created_at']) && strtotime((string)$row['created_at']) > 946684800
            ? date('Y-m-d', strtotime((string)$row['created_at']))
            : $lastmodDefault;

        $img = trim((string)($row['image'] ?? ''));
        if ($img === '' && !empty($row['content']) && preg_match('/<img[^>]+src=["\']([^"\']+)["\']/i', (string)$row['content'], $m)) {
            $img = trim($m[1]);
        }
        $imgUrl = '';
        if ($img !== '') {
            if (preg_match('#^https?://#i', $img)) {
                $imgUrl = $img;
            } else {
                $clean = ltrim($img, '/');
                if (strpos($clean, 'yn/') === 0) $clean = substr($clean, 3);
                $imgUrl = strpos($clean, 'uploads/') === 0
                    ? ($SITE_ORIGIN . '/yn/' . $clean)
                    : ($SITE_ORIGIN . '/yn/uploads/' . $clean);
            }
            $imgUrl = str_replace(' ', '%20', $imgUrl);
        }

        echo "  <url>\n";
        echo "    <loc>" . htmlspecialchars($url, ENT_XML1, 'UTF-8') . "</loc>\n";
        echo "    <lastmod>{$lm}</lastmod>\n";
        echo "    <changefreq>monthly</changefreq>\n";
        echo "    <priority>0.7</priority>\n";
        if ($imgUrl !== '') {
            echo "    <image:image>\n";
            echo "      <image:loc>" . htmlspecialchars($imgUrl, ENT_XML1, 'UTF-8') . "</image:loc>\n";
            echo "      <image:title>" . htmlspecialchars($title, ENT_XML1, 'UTF-8') . "</image:title>\n";
            echo "    </image:image>\n";
        }
        echo "  </url>\n";
    }
}

echo '</urlset>';
mysqli_close($con);
