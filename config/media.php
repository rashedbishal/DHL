<?php

return [

    /*
    |--------------------------------------------------------------------------
    | Media Library
    |--------------------------------------------------------------------------
    |
    | Uploaded files are stored on this disk. It must be publicly reachable
    | (run `php artisan storage:link` for the local "public" disk).
    |
    */

    'disk' => env('MEDIA_DISK', 'public'),

    /*
    | Allowed MIME types (detected from file contents, never from the
    | client-supplied extension) mapped to the extension we store them with.
    | SVG is intentionally excluded because it can carry executable script.
    */

    'types' => [
        'image' => [
            'image/jpeg' => 'jpg',
            'image/png' => 'png',
            'image/webp' => 'webp',
            'image/avif' => 'avif',
            'image/gif' => 'gif',
        ],
        'video' => [
            'video/mp4' => 'mp4',
            'video/webm' => 'webm',
        ],
        'document' => [
            'application/pdf' => 'pdf',
        ],
    ],

    /*
    | Maximum upload size per media type, in kilobytes.
    */

    'max_kilobytes' => [
        'image' => (int) env('MEDIA_MAX_IMAGE_KB', 15360),
        'video' => (int) env('MEDIA_MAX_VIDEO_KB', 102400),
        'document' => (int) env('MEDIA_MAX_DOCUMENT_KB', 20480),
    ],

    /*
    | Images larger than this many pixels are rejected to prevent
    | decompression-bomb style memory exhaustion.
    */

    'max_pixels' => 60_000_000,

    /*
    | Responsive WebP variant widths generated for raster images.
    */

    'variant_widths' => [480, 960, 1440, 1920, 2560],

    'webp_quality' => 80,

];
