<?php

use App\Services\RichTextSanitizer;

test('only safe colour and font size styles survive', function () {
    $clean = RichTextSanitizer::clean('<p><span style="color: #FF0000; font-size: 24px; position: fixed">a</span><span style="font-size: 200px">b</span></p>');

    expect($clean)->toContain('color: #ff0000; font-size: 24px')
        ->not->toContain('position')
        ->not->toContain('200px');
});

test('scripts, handlers and unsafe links are removed', function () {
    $clean = RichTextSanitizer::clean('<p onclick="x()">Hi <a href="javascript:alert(1)">there</a></p><script>alert(1)</script>');

    expect($clean)->not->toContain('onclick')->not->toContain('javascript')->not->toContain('script');
});

test('markup without visible text counts as blank', function () {
    expect(RichTextSanitizer::isBlank('<p>&nbsp;</p><br>'))->toBeTrue()
        ->and(RichTextSanitizer::isBlank('<p>x</p>'))->toBeFalse();
});
