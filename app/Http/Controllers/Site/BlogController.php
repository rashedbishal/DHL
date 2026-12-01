<?php

namespace App\Http\Controllers\Site;

use App\Http\Controllers\Controller;
use App\Http\Controllers\Site\Concerns\ListingSeo;
use App\Http\Resources\PostCardResource;
use App\Models\BlogCategory;
use App\Models\Post;
use App\Services\Seo\SeoBuilder;
use App\Services\Seo\StructuredData;
use App\Support\Markdown;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class BlogController extends Controller
{
    use ListingSeo;

    public function index(Request $request): Response
    {
        return $this->listing($request, null);
    }

    public function category(Request $request, BlogCategory $category): Response
    {
        return $this->listing($request, $category->load('seo.ogImage'));
    }

    public function show(Post $post): Response
    {
        abort_unless($post->is_published && $post->published_at !== null && $post->published_at->isPast(), 404);

        $post->load(['coverImage', 'category', 'author', 'seo.ogImage']);

        $related = Post::query()->published()->whereKeyNot($post->id)
            ->when($post->blog_category_id, fn ($query) => $query->where('blog_category_id', $post->blog_category_id))
            ->with(['coverImage', 'category'])->latest('published_at')->limit(3)->get();

        $breadcrumbs = array_values(array_filter([
            ['name' => 'Home', 'url' => '/'],
            ['name' => 'Blog', 'url' => '/blog'],
            $post->category ? ['name' => $post->category->name, 'url' => $post->category->publicPath()] : null,
            ['name' => $post->title, 'url' => $post->publicPath()],
        ]));

        return Inertia::render('public/blog/show', [
            'post' => [
                ...(new PostCardResource($post))->resolve(),
                'body_html' => Markdown::toHtml($post->body),
                'author' => $post->author?->name,
                'updated_at' => $post->updated_at?->toIso8601String(),
            ],
            'related' => PostCardResource::collection($related)->resolve(),
            'seo' => SeoBuilder::make($post->title)
                ->type('article')
                ->description($post->excerpt ?: Markdown::excerpt($post->body))
                ->canonical(url()->to($post->publicPath()))
                ->image($post->coverImage, $post->title)
                ->withMeta($post->seo)
                ->breadcrumbs($breadcrumbs)
                ->schema(StructuredData::blogPosting($post))
                ->toArray(),
        ]);
    }

    private function listing(Request $request, ?BlogCategory $category): Response
    {
        $paginator = Post::query()->published()
            ->when($category, fn ($query) => $query->where('blog_category_id', $category->id))
            ->with(['coverImage', 'category'])
            ->latest('published_at')->latest('id')
            ->paginate(9);

        $title = $category ? $category->name.' articles' : 'Insights & news';
        $path = $category ? $category->publicPath() : '/blog';
        $breadcrumbs = [['name' => 'Home', 'url' => '/'], ['name' => 'Blog', 'url' => '/blog']];

        if ($category !== null) {
            $breadcrumbs[] = ['name' => $category->name, 'url' => $path];
        }

        $seo = SeoBuilder::make($title)
            ->description($category?->description ?: 'Market insights, guides and news.')
            ->withMeta($category?->seo)
            ->breadcrumbs($breadcrumbs)
            ->schema(StructuredData::webPage($title, null, 'CollectionPage'));

        $this->applyListingSeo($seo, $request, $paginator, $path, $title);

        return Inertia::render('public/blog/index', [
            'heading' => $title,
            'category' => $category ? ['name' => $category->name, 'description' => $category->description] : null,
            'categories' => BlogCategory::query()->whereHas('posts', fn ($query) => $query->published())->orderBy('name')->get(['id', 'name', 'slug'])
                ->map(fn (BlogCategory $item): array => ['name' => $item->name, 'url' => $item->publicPath(), 'active' => $item->is($category)])->all(),
            'posts' => [
                'data' => PostCardResource::collection($paginator->items())->resolve(),
                'meta' => ['current_page' => $paginator->currentPage(), 'last_page' => $paginator->lastPage(), 'total' => $paginator->total()],
                'links' => $paginator->linkCollection()->all(),
            ],
            'seo' => $seo->toArray(),
        ]);
    }
}
