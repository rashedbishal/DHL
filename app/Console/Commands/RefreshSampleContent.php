<?php

namespace App\Console\Commands;

use App\Models\Career\CareerSetting;
use App\Models\Config\Director;
use App\Models\Config\LegalPage;
use App\Models\Config\PageContent;
use App\Models\Config\SiteSetting;
use App\Models\Properties\Project;
use App\Models\Visual\Carousel;
use App\Models\Visual\Testimonial;
use Database\Seeders\PlaceholderImage;
use Database\Seeders\SampleContent;
use Illuminate\Console\Attributes\Description;
use Illuminate\Console\Attributes\Signature;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

#[Signature('app:refresh-sample-content')]
#[Description('Replace leftover placeholder text and flat placeholder images with the sample content. Anything already edited in the admin is left alone.')]
class RefreshSampleContent extends Command
{
    private int $changed = 0;

    public function handle(): int
    {
        $this->settings();
        $this->career();
        $this->carousel();
        $this->pageContents();
        $this->legalPages();
        $this->directors();
        $this->testimonials();
        $this->projects();
        $this->images();

        $this->components->info("Updated {$this->changed} record(s).");

        return self::SUCCESS;
    }

    private function isPlaceholder(mixed $value): bool
    {
        return is_string($value) && str_contains($value, SampleContent::MARKER);
    }

    private function settings(): void
    {
        $settings = SiteSetting::query()->first();

        foreach (SampleContent::settings() as $field => $text) {
            if ($settings && $this->isPlaceholder($settings->getAttribute($field))) {
                $settings->forceFill([$field => $text]);
            }
        }

        if ($settings?->isDirty()) {
            $settings->save();
            $this->changed++;
        }
    }

    private function career(): void
    {
        $career = CareerSetting::query()->first();

        if ($career && $this->isPlaceholder($career->getAttribute('subtitle'))) {
            $career->forceFill(['subtitle' => SampleContent::careerSubtitle()])->save();
            $this->changed++;
        }
    }

    private function carousel(): void
    {
        foreach (SampleContent::carousel() as $index => $slide) {
            $record = Carousel::query()->find($index + 1);

            if ($record && Str::startsWith((string) $record->getAttribute('property_name'), 'Placeholder headline')) {
                $record->forceFill(['property_name' => $slide['name'], 'description' => $slide['description']])->save();
                $this->changed++;
            }
        }
    }

    /**
     * Walks the stored content next to the sample and swaps only the values
     * that are still placeholders: marker text, "Service 3"-style titles and
     * the untouched "0" statistics.
     */
    private function refresh(mixed $existing, mixed $sample): mixed
    {
        if (is_array($existing)) {
            foreach ($existing as $key => $value) {
                if (is_array($sample) && array_key_exists($key, $sample)) {
                    $existing[$key] = $this->refresh($value, $sample[$key]);
                }
            }

            return $existing;
        }

        if (! is_string($sample) || ! is_string($existing)) {
            return $existing;
        }

        $stale = $this->isPlaceholder($existing)
            || $existing === '0'
            || $existing === "First feature\nSecond feature"
            || preg_match('/^(Main service|Service|Reason|Step) \d+$/', $existing) === 1;

        return $stale ? $sample : $existing;
    }

    private function pageContents(): void
    {
        foreach (SampleContent::pageContents() as $key => $sample) {
            $page = PageContent::query()->where('key', $key)->first();

            if (! $page) {
                continue;
            }

            $content = $this->refresh($page->getAttribute('content'), $sample);

            // Photos are only filled in where none has been uploaded.
            if ($key === 'about_page') {
                foreach (['hero_image', 'story_image'] as $field) {
                    if (empty($content[$field])) {
                        $content[$field] = $sample[$field];
                    }
                }
            }

            if ($content !== $page->getAttribute('content')) {
                $page->forceFill(['content' => $content])->save();
                $this->changed++;
            }
        }
    }

    private function legalPages(): void
    {
        foreach (SampleContent::legalPages() as $slug => $html) {
            $page = LegalPage::query()->where('slug', $slug)->first();

            if ($page && $this->isPlaceholder($page->getAttribute('content'))) {
                $page->forceFill(['content' => $html])->save();
                $this->changed++;
            }
        }
    }

    private function directors(): void
    {
        $directors = Director::query()->orderBy('sort_order')->orderBy('id')->get();

        foreach (SampleContent::directors() as $index => $sample) {
            $director = $directors[$index] ?? null;

            if ($director && Str::startsWith((string) $director->getAttribute('name'), 'Placeholder director')) {
                $director->forceFill($sample)->save();
                $this->changed++;
            }
        }
    }

    private function testimonials(): void
    {
        $testimonials = Testimonial::query()->orderBy('id')->get();

        foreach (SampleContent::testimonials() as $index => $sample) {
            $testimonial = $testimonials[$index] ?? null;

            if ($testimonial && Str::startsWith((string) $testimonial->getAttribute('name'), 'Placeholder client')) {
                $testimonial->forceFill($sample)->save();
                $this->changed++;
            }
        }
    }

    private function projects(): void
    {
        foreach (SampleContent::projects() as $index => $sample) {
            $project = Project::query()->where('project_id', 'DEMO-'.($index + 1))->first();

            if ($project && Str::startsWith((string) $project->getAttribute('name'), 'Demo Project')) {
                $project->forceFill($sample)->save();
                $this->changed++;
            }
        }
    }

    /** A photo is far larger than the solid-colour file the old seeder wrote. */
    private function isFlat(string $path): bool
    {
        $disk = Storage::disk('public');

        return $disk->exists($path) && $disk->size($path) < 20000;
    }

    private function replaceFlat(string $path, int $width, int $height, int $shade): void
    {
        if ($this->isFlat($path)) {
            PlaceholderImage::store($path, $width, $height, $shade, force: true);
            $this->changed++;
        } else {
            PlaceholderImage::store($path, $width, $height, $shade);
        }
    }

    /** Replaces the seeded flat placeholder files (same paths) with photo crops. */
    private function images(): void
    {
        foreach (range(1, 5) as $slot) {
            $this->replaceFlat("home/carousel/carousel-placeholder-{$slot}.webp", 1920, 1080, $slot * 6);
        }

        PlaceholderImage::store('about/hero-sample.webp', 1920, 820);
        PlaceholderImage::store('about/story-sample.webp', 1500, 1250);

        foreach (range(1, 6) as $number) {
            $code = strtolower('DEMO-'.$number);
            $project = Project::query()->where('project_id', 'DEMO-'.$number)->first();

            if (! $project) {
                continue;
            }

            $this->replaceFlat("properties/propertyThumbs/{$code}-thumbnail.webp", 1000, 700, $number * 5);
            $this->replaceFlat($project->projectType->storageFolder()."/{$code}-gallery.webp", 1600, 1000, $number * 8);
        }
    }
}
