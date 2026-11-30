<?php

use App\Support\Markdown;

test('markdown is rendered to html', function () {
    expect(Markdown::toHtml("## Title\n\n**bold** [link](/about)"))
        ->toContain('<h2>Title</h2>')
        ->toContain('<strong>bold</strong>')
        ->toContain('<a href="/about">link</a>');
});

test('raw html and unsafe links are stripped', function () {
    $html = Markdown::toHtml("<script>alert(1)</script>\n<img src=x onerror=alert(1)>\n\n[x](javascript:alert(1)) [y](data:text/html,hi)");

    expect($html)->not->toContain('<script')
        ->not->toContain('onerror')
        ->not->toContain('javascript:')
        ->not->toContain('data:text/html');
});

test('excerpts are plain text', function () {
    expect(Markdown::excerpt('## Heading with **bold** & more', 40))->toBe('Heading with bold & more');
});
