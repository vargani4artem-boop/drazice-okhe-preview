<?php
/**
 * Drazice OKHE ONE/E (Bogemia) — Direct Lead Handler
 * Handles JSON POST from assets/js/app.js (Order modal, Callback modal, 6-step Quiz).
 * 1) Validates & saves every lead to protected leads_log/leads.jsonl (zero data loss).
 * 2) Sends instant UTF-8 email notification via Hosting Ukraine mail() (SPF-aligned).
 * 3) Ready for Bitrix24 CRM: paste incoming webhook URL into $BITRIX24_WEBHOOK_URL below.
 */
declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    echo json_encode(['success' => true]);
    exit;
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['success' => false, 'error' => 'Method Not Allowed']);
    exit;
}

// ==================== CONFIGURATION ====================
$SITE_DOMAIN = $_SERVER['HTTP_HOST'] ?? 'drazice-okhe.com.ua';
$RECIPIENT_EMAILS = ['xmavar@gmail.com']; // Додати пошти відділу продажів Bogemia при запуску
$FROM_EMAIL = 'noreply@' . preg_replace('/^www\./i', '', $SITE_DOMAIN);
$BITRIX24_WEBHOOK_URL = ''; // Підключити вебхук Bitrix24 при перенесенні на бойовий домен
// =======================================================

$raw = file_get_contents('php://input');
$data = json_decode($raw ?: '', true);
if (!is_array($data)) {
    $data = $_POST;
}

$clean = static function ($v, int $maxLen = 2000): string {
    $s = trim((string)($v ?? ''));
    $s = preg_replace('/[\x00-\x08\x0B\x0C\x0E-\x1F]/u', '', $s) ?? $s;
    return mb_substr($s, 0, $maxLen, 'UTF-8');
};

$name     = $clean($data['name'] ?? ($data['client_name'] ?? ''), 120);
$phone    = $clean($data['phone'] ?? ($data['client_phone'] ?? ''), 40);
$subject  = $clean($data['subject'] ?? ($data['form_subject'] ?? 'Заявка з сайту Drazice OKHE ONE/E'), 200);
$channel  = $clean($data['channel'] ?? 'Телефонний дзвінок', 60);
$offer    = $clean($data['offer'] ?? '', 200);
$delivery = $clean($data['delivery'] ?? '', 250);
$message  = $clean($data['message'] ?? '', 3000);
$utm      = is_array($data['utm'] ?? null) ? $data['utm'] : [];

$digits = preg_replace('/\D+/', '', $phone) ?? '';
if (mb_strlen($name, 'UTF-8') < 2 || strlen($digits) < 9 || strlen($digits) > 15) {
    http_response_code(400);
    echo json_encode(['success' => false, 'error' => 'Invalid name or phone']);
    exit;
}

$record = [
    'timestamp' => date('Y-m-d H:i:s T'),
    'ip'        => $_SERVER['HTTP_X_FORWARDED_FOR'] ?? ($_SERVER['REMOTE_ADDR'] ?? ''),
    'subject'   => $subject,
    'name'      => $name,
    'phone'     => $phone,
    'channel'   => $channel,
    'offer'     => $offer,
    'delivery'  => $delivery,
    'message'   => $message,
    'utm'       => $utm,
];

// 1) Persistent protected backup log (leads_log/.htaccess denies direct web access)
$logDir = __DIR__ . '/leads_log';
if (!is_dir($logDir)) {
    @mkdir($logDir, 0750, true);
}
@file_put_contents(
    $logDir . '/leads.jsonl',
    json_encode($record, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES) . PHP_EOL,
    FILE_APPEND | LOCK_EX
);

// 2) Instant UTF-8 email delivery
$lines = [
    "Нова заявка з сайту Drazice OKHE ONE/E (" . $SITE_DOMAIN . ")",
    "Дата/час: " . $record['timestamp'],
    "Тема: " . $subject,
    "Ім'я: " . $name,
    "Телефон: " . $phone,
    "Спосіб зв'язку: " . $channel,
];
if ($offer !== '') {
    $lines[] = "Оплата / опція: " . $offer;
}
if ($delivery !== '') {
    $lines[] = "Доставка: " . $delivery;
}
if ($message !== '') {
    $lines[] = "";
    $lines[] = "Деталі звернення:";
    $lines[] = $message;
}
$bodyText = implode("\r\n", $lines);

$encodedSubject = '=?UTF-8?B?' . base64_encode('[' . $SITE_DOMAIN . '] ' . $subject) . '?=';
$headers = implode("\r\n", [
    'MIME-Version: 1.0',
    'Content-Type: text/plain; charset=UTF-8',
    'From: Drazice OKHE ONE/E <' . $FROM_EMAIL . '>',
    'Reply-To: ' . $FROM_EMAIL,
]);

$mailOk = false;
foreach ($RECIPIENT_EMAILS as $to) {
    if (filter_var($to, FILTER_VALIDATE_EMAIL)) {
        if (@mail($to, $encodedSubject, $bodyText, $headers, '-f' . $FROM_EMAIL)) {
            $mailOk = true;
        }
    }
}

// 3) Optional direct Bitrix24 CRM integration (crm.lead.add)
$bitrixOk = null;
if ($BITRIX24_WEBHOOK_URL !== '') {
    $bxFields = [
        'TITLE'         => '[' . $SITE_DOMAIN . '] ' . $subject . ' — ' . $name,
        'NAME'          => $name,
        'PHONE'         => [['VALUE' => $phone, 'VALUE_TYPE' => 'WORK']],
        'SOURCE_ID'     => 'WEB',
        'COMMENTS'      => $bodyText,
        'UTM_SOURCE'    => $clean($utm['utm_source'] ?? '', 120),
        'UTM_MEDIUM'    => $clean($utm['utm_medium'] ?? '', 120),
        'UTM_CAMPAIGN'  => $clean($utm['utm_campaign'] ?? '', 120),
        'UTM_CONTENT'   => $clean($utm['utm_content'] ?? '', 120),
        'UTM_TERM'      => $clean($utm['utm_term'] ?? '', 120),
    ];
    $ch = curl_init($BITRIX24_WEBHOOK_URL);
    if ($ch !== false) {
        curl_setopt_array($ch, [
            CURLOPT_POST           => true,
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_TIMEOUT        => 8,
            CURLOPT_HTTPHEADER     => ['Content-Type: application/json'],
            CURLOPT_POSTFIELDS     => json_encode(['fields' => $bxFields], JSON_UNESCAPED_UNICODE),
        ]);
        $bxResp = curl_exec($ch);
        $bxCode = (int)curl_getinfo($ch, CURLINFO_HTTP_CODE);
        curl_close($ch);
        $bitrixOk = ($bxResp !== false && $bxCode >= 200 && $bxCode < 300);
    }
}

http_response_code(200);
echo json_encode([
    'success' => true,
    'mail'    => $mailOk,
    'bitrix'  => $bitrixOk,
]);
