<?php

use App\Rules\SafeUrl;

test('safe urls are accepted', function (string $url) {
    expect(SafeUrl::isSafe($url))->toBeTrue();
})->with(['/properties', '/blog/post-1?x=1', '#contact', 'https://example.com/path', 'http://example.com', 'mailto:hello@example.com', 'tel:+8801700000000']);

test('dangerous or malformed urls are rejected', function (string $url) {
    expect(SafeUrl::isSafe($url))->toBeFalse();
})->with([
    'javascript:alert(1)',
    'JaVaScRiPt:alert(1)',
    'data:text/html;base64,PHNjcmlwdD4=',
    'vbscript:msgbox(1)',
    '//evil.example.com',
    "java\tscript:alert(1)",
    'ftp://example.com/file',
    '',
    'properties',
]);

test('absolute-only mode rejects site paths and mail links', function () {
    expect(SafeUrl::isSafe('/properties', false))->toBeFalse()
        ->and(SafeUrl::isSafe('mailto:a@example.com', false))->toBeFalse()
        ->and(SafeUrl::isSafe('https://example.com', false))->toBeTrue();
});
