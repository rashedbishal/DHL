<?php

use App\Models\BlogCategory;
use App\Models\Post;

test('a category page lists only its published articles', function () {
    $news = BlogCategory::factory()->create(['name' => 'Market news']);
    $guides = BlogCategory::factory()->create();
    $match = Post::factory()->create(['blog_category_id' => $news->id]);
    Post::factory()->create(['blog_category_id' => $guides->id]);
    Post::factory()->draft()->create(['blog_category_id' => $news->id]);

    $this->get($news->publicPath())
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->component('public/blog/index')
            ->where('heading', 'Market news articles')
            ->where('category.name', 'Market news')
            ->has('posts.data', 1)
            ->where('posts.data.0.id', $match->id));
});

test('the category list only includes categories with published articles', function () {
    $guides = BlogCategory::factory()->create(['name' => 'Guides']);
    BlogCategory::factory()->create(['name' => 'Empty']);
    $draftOnly = BlogCategory::factory()->create(['name' => 'Drafts']);
    Post::factory()->create(['blog_category_id' => $guides->id]);
    Post::factory()->draft()->create(['blog_category_id' => $draftOnly->id]);

    $this->get('/blog')->assertInertia(fn ($page) => $page
        ->where('categories', [['name' => 'Guides', 'url' => $guides->publicPath(), 'active' => false]]));
});

test('the current category is marked active in the category list', function () {
    $guides = BlogCategory::factory()->create(['name' => 'Guides']);
    $news = BlogCategory::factory()->create(['name' => 'News']);
    Post::factory()->create(['blog_category_id' => $guides->id]);
    Post::factory()->create(['blog_category_id' => $news->id]);

    $this->get($guides->publicPath())->assertInertia(fn ($page) => $page
        ->where('categories.0.name', 'Guides')
        ->where('categories.0.active', true)
        ->where('categories.1.active', false));
});

test('article pages list related published articles from the same category', function () {
    $category = BlogCategory::factory()->create();
    $post = Post::factory()->create(['blog_category_id' => $category->id]);
    $related = Post::factory()->create(['blog_category_id' => $category->id]);
    Post::factory()->create(['blog_category_id' => BlogCategory::factory()->create()->id]);
    Post::factory()->draft()->create(['blog_category_id' => $category->id]);

    $this->get($post->publicPath())->assertInertia(fn ($page) => $page
        ->has('related', 1)
        ->where('related.0.id', $related->id));
});

test('article bodies are rendered as sanitized html', function () {
    $post = Post::factory()->create(['body' => "## Steps\n\n<script>alert(1)</script>"]);

    $this->get($post->publicPath())->assertInertia(fn ($page) => $page
        ->where('post.body_html', fn (string $html) => str_contains($html, '<h2>Steps</h2>') && ! str_contains($html, '<script')));
});

test('the blog is paginated nine articles per page with newest first', function () {
    Post::factory()->count(9)->create(['published_at' => now()->subDays(3)]);
    $oldest = Post::factory()->create(['published_at' => now()->subDays(10)]);

    $this->get('/blog')->assertInertia(fn ($page) => $page
        ->has('posts.data', 9)
        ->where('posts.meta.last_page', 2)
        ->where('posts.meta.total', 10));

    $this->get('/blog?page=2')->assertInertia(fn ($page) => $page
        ->has('posts.data', 1)
        ->where('posts.data.0.id', $oldest->id));
});
