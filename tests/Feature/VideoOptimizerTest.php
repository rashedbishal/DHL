<?php

use App\Services\VideoOptimizer;
use Illuminate\Http\UploadedFile;
use Illuminate\Process\PendingProcess;
use Illuminate\Support\Facades\Process;
use Illuminate\Support\Facades\Storage;

beforeEach(fn () => Storage::fake('public'));

/** Pretends to be FFmpeg and writes this many bytes. */
function fakeFfmpeg(int $bytes): void
{
    Process::fake(function (PendingProcess $process) use ($bytes) {
        file_put_contents(last((array) $process->command), str_repeat('x', $bytes));

        return Process::result();
    });
}

test('a video is stored as the smaller mp4', function () {
    fakeFfmpeg(500);
    $name = VideoOptimizer::store(UploadedFile::fake()->create('clip.mov', 100, 'video/quicktime'), 'video');

    expect($name)->toEndWith('.mp4')->and(Storage::disk('public')->size("video/{$name}"))->toBe(500);
});

test('the original is kept when it is already smaller', function () {
    fakeFfmpeg(200 * 1024);
    $name = VideoOptimizer::store(UploadedFile::fake()->createWithContent('clip.mp4', str_repeat('v', 100 * 1024)), 'video');

    expect(Storage::disk('public')->size("video/{$name}"))->toBe(100 * 1024);
});

test('the original is kept without ffmpeg', function () {
    Process::fake(fn () => Process::result(exitCode: 127));
    $name = VideoOptimizer::store(UploadedFile::fake()->create('clip.mov', 100, 'video/quicktime'), 'video');

    expect($name)->toEndWith('.mov');
    Storage::disk('public')->assertExists("video/{$name}");
});
