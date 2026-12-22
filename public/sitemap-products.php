<?php
/**
 * Dynamic Products Sitemap Generator
 * 
 * Generates sitemap with all product URLs from the database
 */

// Find config.php
$configPaths = [
    __DIR__ . '/../../API/config.php',
    __DIR__ . '/../API/config.php',
    dirname(dirname(__DIR__)) . '/API/config.php',
];

$configLoaded = false;
foreach ($configPaths as $configPath) {
    if (file_exists($configPath)) {
        require_once $configPath;
        $configLoaded = true;
        break;
    }
}

if (!$configLoaded) {
    header('HTTP/1.1 500 Internal Server Error');
    die('Configuration not found');
}

// Set XML header
header('Content-Type: application/xml; charset=utf-8');

// Start XML output
echo '<?xml version="1.0" encoding="UTF-8"?>' . "\n";
echo '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' . "\n";

/**
 * Generate product URL slug
 */
function generateSlug($name) {
    $s = strtolower((string)$name);
    $s = preg_replace('/[^\w\s-]/', '', $s);
    $s = preg_replace('/[\s_-]+/', '-', $s);
    return trim((string)$s, '-');
}

$lastmod = date('Y-m-d');

// Fetch all jewellery products with non-empty names
$jewelQuery = "SELECT product_id as id, product_name as name FROM product WHERE TRIM(IFNULL(product_name, '')) <> '' ORDER BY id DESC";
$jewelResult = mysqli_query($con, $jewelQuery);

if ($jewelResult) {
    while ($product = mysqli_fetch_assoc($jewelResult)) {
        $slug = generateSlug($product['name']);
        if ($slug === '') continue;
        $url = "https://srishringarr.com/product/$slug-{$product['id']}";

        echo "  <url>\n";
        echo "    <loc>" . htmlspecialchars($url, ENT_XML1, 'UTF-8') . "</loc>\n";
        echo "    <lastmod>$lastmod</lastmod>\n";
        echo "    <changefreq>weekly</changefreq>\n";
        echo "    <priority>0.8</priority>\n";
        echo "  </url>\n";
    }
}

// Fetch all garment products with non-empty names
$garmentQuery = "SELECT gproduct_id as id, gproduct_name as name FROM garment_product WHERE TRIM(IFNULL(gproduct_name, '')) <> '' ORDER BY id DESC";
$garmentResult = mysqli_query($con, $garmentQuery);

if ($garmentResult) {
    while ($product = mysqli_fetch_assoc($garmentResult)) {
        $slug = generateSlug($product['name']);
        if ($slug === '') continue;
        $url = "https://srishringarr.com/product/$slug-{$product['id']}";

        echo "  <url>\n";
        echo "    <loc>" . htmlspecialchars($url, ENT_XML1, 'UTF-8') . "</loc>\n";
        echo "    <lastmod>$lastmod</lastmod>\n";
        echo "    <changefreq>weekly</changefreq>\n";
        echo "    <priority>0.8</priority>\n";
        echo "  </url>\n";
    }
}

echo '</urlset>';

mysqli_close($con);
?>
