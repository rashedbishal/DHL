<?php

use App\Services\ImageOptimizer;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;

beforeEach(fn () => Storage::fake('public'));

test('png and jpeg uploads are stored as resized webp', function (string $name) {
    $file = UploadedFile::fake()->image($name, 3000, 2000);
    expect(ImageOptimizer::extension($file))->toBe('webp')
        ->and(ImageOptimizer::optimizeAndStore($file, 'test', 'out.webp', 'public', 1920))->toBeTrue();

    $path = Storage::disk('public')->path('test/out.webp');
    expect(mime_content_type($path))->toBe('image/webp')
        ->and(array_slice(getimagesize($path), 0, 2))->toBe([1920, 1280]);
})->with(['photo.png', 'photo.jpg']);

test('quality is lowered until the stored file fits the limit', function () {
    // Random noise is the hardest picture to compress.
    $image = imagecreatetruecolor(500, 500);
    mt_srand(1);
    for ($x = 0; $x < 500; $x++) {
        for ($y = 0; $y < 500; $y++) {
            imagesetpixel($image, $x, $y, mt_rand(0, 0xFFFFFF));
        }
    }
    $path = tempnam(sys_get_temp_dir(), 'noise').'.png';
    imagepng($image, $path);
    $store = function (string $name, int $maxKb) use ($path): int {
        ImageOptimizer::optimizeAndStore(new UploadedFile($path, 'noise.png', 'image/png', null, true), 'test', $name, maxKb: $maxKb);

        return Storage::disk('public')->size("test/{$name}");
    };
    $free = $store('free.webp', 100000);
    $limit = (int) ceil($free / 1024 * 0.8);

    expect($store('limited.webp', $limit))->toBeLessThanOrEqual($limit * 1024);
    unlink($path);
});

test('formats that cannot be re-encoded keep their extension', function () {
    expect(ImageOptimizer::extension(UploadedFile::fake()->create('anim.gif', 10, 'image/gif')))->toBe('gif');
});

test('a phone photo is turned upright using its EXIF orientation', function () {
    // 200x100 JPEG, red left half and blue right half, tagged "rotate 90° clockwise".
    $image = imagecreatetruecolor(200, 100);
    imagefilledrectangle($image, 0, 0, 99, 99, imagecolorallocate($image, 255, 0, 0));
    imagefilledrectangle($image, 100, 0, 199, 99, imagecolorallocate($image, 0, 0, 255));
    ob_start();
    imagejpeg($image, null, 95);
    $jpeg = ob_get_clean();
    $tiff = "II*\0".pack('V', 8).pack('v', 1).pack('vvVvv', 0x0112, 3, 1, 6, 0).pack('V', 0);
    $app1 = "\xFF\xE1".pack('n', strlen($tiff) + 8)."Exif\0\0".$tiff;
    $path = tempnam(sys_get_temp_dir(), 'exif').'.jpg';
    file_put_contents($path, substr($jpeg, 0, 2).$app1.substr($jpeg, 2));

    ImageOptimizer::optimizeAndStore(new UploadedFile($path, 'phone.jpg', 'image/jpeg', null, true), 'test', 'phone.webp');
    $out = imagecreatefromwebp(Storage::disk('public')->path('test/phone.webp'));
    unlink($path);

    expect([imagesx($out), imagesy($out)])->toBe([100, 200])
        ->and(imagecolorsforindex($out, imagecolorat($out, 50, 20))['red'])->toBeGreaterThan(200)
        ->and(imagecolorsforindex($out, imagecolorat($out, 50, 180))['blue'])->toBeGreaterThan(200);
})->skip(! function_exists('exif_read_data'), 'EXIF support required.');
