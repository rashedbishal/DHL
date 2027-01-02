<?php

namespace App\Http\Controllers\Site;

use App\Http\Controllers\Admin\DirectorController;
use App\Http\Controllers\Admin\ServicesPageController;
use App\Http\Controllers\Controller;
use App\Models\Config\Director;
use App\Models\Config\LegalPage;
use App\Models\Config\Location;
use App\Models\Config\PageContent;
use App\Models\Config\ProjectType;
use App\Models\Config\SiteSetting;
use App\Models\Properties\Project;
use App\Models\Releases\MediaCoverage;
use App\Models\Visual\Carousel;
use App\Models\Visual\Gallery;
use App\Models\Visual\Testimonial;
use App\Support\Media;
use App\Support\ProjectCards;
use App\Support\Seo;
use App\Support\ServiceIcons;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;

/** The public pages. */
class PageController extends Controller
{
    public function home(): Response
    {
        $about = PageContent::get('home_about');
        $stats = PageContent::get('company_stats');

        return Inertia::render('public/home', [
            'headline' => $about['hero_headline'] ?? '',
            'slides' => $this->slides(),
            'search' => [
                // Only districts that have at least one project.
                'locations' => Location::query()->has('projects')->orderBy('name')->get()
                    ->map(fn (Location $location): array => ['id' => $location->id, 'name' => $location->getAttribute('name')]),
                'types' => ProjectType::query()->orderBy('id')->get()
                    ->map(fn (ProjectType $type): array => ['key' => ProjectCards::typeKey($type->getAttribute('name')), 'name' => $type->getAttribute('name')]),
                'stats' => $stats['search_stats'] ?? [],
            ],
            'featured' => ProjectCards::make(Project::query()->with(ProjectCards::WITH)->where('isFeatured', true)->latest()->orderByDesc('id')->get()),
            'about' => $about,
            'stats' => $stats['stats'] ?? [],
            'testimonials' => Testimonial::query()->orderBy('id')->get()->map(fn (Testimonial $testimonial): array => [
                'id' => $testimonial->id,
                'quote' => $testimonial->getAttribute('quote'),
                'author_name' => $testimonial->getAttribute('name'),
                'author_title' => collect([$testimonial->getAttribute('role'), $testimonial->getAttribute('company')])->filter()->implode(', ') ?: null,
                'photo' => Media::image($testimonial->getAttribute('image'), (string) $testimonial->getAttribute('name')),
            ]),
            'seo' => Seo::page('home'),
            'page' => ['overlay_header' => true],
        ]);
    }

    public function about(): Response
    {
        $content = PageContent::get('about_page');

        foreach (PageContent::ABOUT_IMAGES as $field => $prefix) {
            $content[$field] = $this->aboutImage($content[$field] ?? null, $content['hero_title'] ?? '');
        }

        $content['values'] = ServiceIcons::forValues($content['values'] ?? []);

        return Inertia::render('public/about', [
            'content' => $content,
            'stats' => PageContent::get('company_stats')['stats'] ?? [],
            'seo' => Seo::page('about'),
            // The banner picture reaches up behind the menu.
            'page' => ['overlay_header' => $content['hero_image'] !== null],
        ]);
    }

    public function services(): Response
    {
        $content = PageContent::get(ServicesPageController::KEY);

        foreach ($content['main_services'] ?? [] as $index => $service) {
            $content['main_services'][$index]['features'] = $this->lines($service['features'] ?? null);
        }

        return Inertia::render('public/services', [
            'content' => $content,
            'seo' => Seo::page('services'),
        ]);
    }

    public function directors(): Response
    {
        $content = PageContent::get(DirectorController::PAGE_KEY);

        return Inertia::render('public/directors/index', [
            'headline' => $content['headline'] ?? 'Our directors',
            'intro' => $content['intro'] ?? null,
            'directors' => Director::query()->orderBy('sort_order')->orderBy('id')->get()->map(fn (Director $director): array => $this->directorCard($director)),
            'seo' => Seo::page('directors'),
        ]);
    }

    public function director(int $id): Response
    {
        $director = Director::query()->findOrFail($id);

        return Inertia::render('public/directors/show', [
            'director' => [
                ...$this->directorCard($director),
                'full_bio' => $director->getAttribute('full_bio'),
                'education' => $this->lines($director->getAttribute('education')),
                'experience' => $this->lines($director->getAttribute('experience')),
                'achievements' => $this->lines($director->getAttribute('achievements')),
            ],
            'seo' => Seo::page('directors', [
                'title' => $director->name,
                'description' => $director->getAttribute('bio'),
                'image' => $director->imageUrl(),
            ]),
        ]);
    }

    public function managingDirector(): Response
    {
        $content = PageContent::get('about_page');
        $photo = $this->aboutImage($content['md_image'] ?? null, $content['md_name'] ?? '');

        return Inertia::render('public/managing-director', [
            'md' => [
                'name' => $content['md_name'] ?? '',
                'title' => $content['md_title'] ?? 'Managing Director',
                'photo' => $photo,
                'heading' => $content['md_message_heading'] ?? '',
                'greeting' => $content['md_message_greeting'] ?? '',
                'body' => $content['md_message_body'] ?? '',
                'signoff' => $content['md_message_signoff'] ?? '',
            ],
            'seo' => Seo::page('managing_director', ['image' => $photo['url'] ?? null]),
        ]);
    }

    public function media(): Response
    {
        return Inertia::render('public/media', [
            'articles' => MediaCoverage::query()->with('image')->latest()->orderByDesc('id')->get()->map(fn (MediaCoverage $item): array => [
                'id' => $item->id,
                'title' => $item->getAttribute('media_title'),
                'type' => $item->getAttribute('media_type'),
                'url' => $item->getAttribute('news_hyperlink'),
                'featured' => (bool) $item->getAttribute('isFeatured'),
                'date' => $item->created_at?->format('j M Y'),
                'image' => Media::image($item->image?->getAttribute('path'), (string) $item->getAttribute('media_title')),
            ]),
            'seo' => Seo::page('media'),
        ]);
    }

    public function gallery(): Response
    {
        return Inertia::render('public/gallery', [
            'galleries' => Gallery::query()->with(['images', 'videos'])->orderBy('id')->get()->map(fn (Gallery $gallery): array => [
                'id' => $gallery->id,
                'name' => $gallery->getAttribute('type'),
                'images' => $gallery->images->map(fn ($image): ?array => Media::image(
                    $image->getAttribute('path'),
                    (string) ($image->getAttribute('title') ?: $gallery->getAttribute('type')),
                    $image->getKey(),
                )),
                'videos' => $gallery->videos->map(fn ($video): array => [
                    'id' => $video->getKey(),
                    'url' => $video->getAttribute('path'),
                    'title' => $video->getAttribute('title') ?: $gallery->getAttribute('type'),
                ]),
            ]),
            'seo' => Seo::page('gallery'),
        ]);
    }

    public function contact(): Response
    {
        $address = SiteSetting::query()->find(1)?->getAttribute('office_address');

        return Inertia::render('public/contact', [
            // No map until a real address replaces the placeholder.
            'map' => $address && ! Str::contains($address, '[Placeholder]')
                ? 'https://www.google.com/maps?q='.rawurlencode($address).'&output=embed'
                : null,
            'seo' => Seo::page('contact'),
        ]);
    }

    public function legal(string $slug): Response
    {
        $page = LegalPage::query()->where('slug', $slug)->firstOrFail();

        return Inertia::render('public/legal', [
            'title' => $page->getAttribute('title'),
            'content' => $page->getAttribute('content'),
            'updated' => $page->updated_at?->format('j F Y'),
            'seo' => Seo::page($slug, ['title' => $page->getAttribute('title'), 'description' => $page->getAttribute('content')]),
        ]);
    }

    /**
     * The five home banners. A banner links to its chosen project, or else to a
     * project with the same name.
     *
     * @return array<int, array<string, mixed>>
     */
    private function slides(): array
    {
        $byName = Project::query()->with('projectImages')->get(['id', 'name', 'slug', 'project_id'])
            ->keyBy(fn (Project $project): string => Str::lower(trim((string) $project->getAttribute('name'))));

        return Carousel::query()->with('project.projectImages')->orderBy('id')->get()->map(function (Carousel $slide) use ($byName): array {
            $project = $slide->project ?? $byName->get(Str::lower(trim((string) $slide->getAttribute('property_name'))));

            return [
                'id' => $slide->id,
                'title' => $slide->getAttribute('property_name'),
                'description' => $slide->getAttribute('description'),
                'image' => Media::image($this->bannerImage($slide, $project), (string) $slide->getAttribute('property_name'), $slide->id),
                'url' => $project ? '/'.$project->getAttribute('slug') : null,
            ];
        })->all();
    }

    /** The banner's frame is tall: a wide upload gives way to the project's own photo. */
    private function bannerImage(Carousel $slide, ?Project $project): ?string
    {
        $file = $slide->getRawOriginal('image');
        $path = Storage::disk('public')->path('home/carousel/'.$file);
        $size = $file && is_file($path) ? getimagesize($path) : false;
        $photo = $project?->projectImages->first();

        return $photo && ! ($size && $size[0] < $size[1])
            ? asset($photo->image)
            : $slide->getAttribute('image');
    }

    /**
     * @return array<string, mixed>
     */
    private function directorCard(Director $director): array
    {
        return [
            'id' => $director->id,
            'name' => $director->name,
            'position' => $director->position,
            'bio' => $director->getAttribute('bio'),
            'email' => $director->getAttribute('email'),
            'phone' => $director->getAttribute('phone'),
            'linkedin_url' => $director->getAttribute('linkedin'),
            'photo' => Media::image($director->imageUrl(), $director->name),
        ];
    }

    /**
     * @return array<string, mixed>|null
     */
    private function aboutImage(?string $file, string $alt): ?array
    {
        return Media::image($file ? asset('storage/about/'.$file) : null, $alt);
    }

    /**
     * @return array<int, string>
     */
    private function lines(?string $text): array
    {
        return array_values(array_filter(array_map(trim(...), preg_split('/\R/', (string) $text) ?: [])));
    }
}
