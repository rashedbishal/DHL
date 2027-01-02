<?php

namespace App\Services;

use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Process;
use Illuminate\Support\Facades\Storage;

class VideoOptimizer
{
    /**
     * Stores a small MP4 (at most 1280 pixels, ready to stream) on the public disk
     * and returns its file name. The original is kept when FFmpeg is not installed,
     * cannot read the file, or does not make an MP4 smaller.
     */
    public static function store(UploadedFile $file, string $folder): string
    {
        $source = (string) $file->getRealPath();
        $extension = strtolower($file->getClientOriginalExtension());
        $temp = sys_get_temp_dir().'/'.uniqid('opt_video_', true).'.mp4';

        try {
            $converted = self::compress($source, $temp) && is_file($temp) && filesize($temp) > 0
                && ($extension !== 'mp4' || filesize($temp) < filesize($source));
            $name = uniqid().'.'.($converted ? 'mp4' : $extension);

            if (! Storage::disk('public')->putFileAs($folder, $converted ? $temp : $file, $name)) {
                throw new \RuntimeException("Failed to store the video {$folder}/{$name}");
            }

            return $name;
        } finally {
            @unlink($temp);
        }
    }

    private static function compress(string $source, string $target): bool
    {
        try {
            return Process::timeout(120)->run([
                'ffmpeg', '-y', '-loglevel', 'error', '-i', $source,
                '-vf', "scale='min(1280,iw)':'min(1280,ih)':force_original_aspect_ratio=decrease:force_divisible_by=2",
                '-r', '30', '-c:v', 'libx264', '-preset', 'fast', '-crf', '28', '-pix_fmt', 'yuv420p',
                '-c:a', 'aac', '-b:a', '96k', '-movflags', '+faststart', $target,
            ])->successful();
        } catch (\Throwable $e) {
            report($e);

            return false;
        }
    }
}
