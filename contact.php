<?php
// Sends the contact form to your inbox.
// Messages go to the address on the next line.
const SEND_TO = 'mujmumin@gmail.com';

function answer(int $status, string $message): never
{
    http_response_code($status);
    header('Content-Type: application/json');
    echo json_encode(['message' => $message]);
    exit;
}

function field(string $name, int $limit): string
{
    $value = $_POST[$name] ?? '';
    return is_string($value) ? mb_substr(trim($value), 0, $limit) : '';
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    answer(405, 'Use the form to send a message.');
}

// People never see this field, so only bots fill it in
if (field('website', 200) !== '') {
    answer(200, 'Sent');
}

$name = preg_replace('/[\r\n]+/', ' ', field('name', 100));
$email = filter_var(field('email', 200), FILTER_VALIDATE_EMAIL);
$message = field('message', 5000);
$help = array_filter((array) ($_POST['help'] ?? []), 'is_string');
$help = mb_substr(implode(', ', $help), 0, 200);

if ($name === '' || !$email || $message === '') {
    answer(422, 'Fill in your name, email and message.');
}

if (SEND_TO === '') {
    answer(500, 'No address is set in contact.php.');
}

// No From line: Hostinger refuses made-up senders and fills in its own.
// Reply-To means your replies go straight to the visitor.
$headers = [
    'Reply-To' => $email,
    'Content-Type' => 'text/plain; charset=UTF-8',
];
$subject = mb_encode_mimeheader("Portfolio message from $name", 'UTF-8');
$body = "Name: $name\nEmail: $email\nNeeds help with: $help\n\n$message\n";

mail(SEND_TO, $subject, $body, $headers)
    ? answer(200, 'Sent')
    : answer(500, 'The message could not be sent.');
