<?php

use App\Models\Media;
use App\Models\MediaUsage;
use App\Models\Page;
use App\Models\PageSection;
use App\Models\User;
use Illuminate\Database\QueryException;

beforeEach(function () {
    $this->admin = User::factory()->create();
    $this->page = Page::factory()->create(['title' => 'About', 'slug' => 'about']);
});

function sectionPayload(Page $page, array $sections, array $overrides = []): array
{
    return ['title' => $page->title, 'slug' => $page->slug, 'is_published' => true, 'sort_order' => 0, 'sections' => $sections, ...$overrides];
}

test('sections are created, ordered, hidden and their media usage is tracked', function () {
    $image = Media::factory()->create();

    $this->actingAs($this->admin)
        ->put(route('admin.pages.update', $this->page->id), sectionPayload($this->page, [
            ['id' => null, 'type' => 'rich_text', 'name' => 'Intro', 'is_enabled' => true, 'data' => ['heading' => 'Intro', 'body' => 'Hello', 'width' => 'narrow']],
            ['id' => null, 'type' => 'image_text', 'name' => null, 'is_enabled' => false, 'data' => ['heading' => 'Story', 'image' => $image->id, 'image_position' => 'left', 'unknown_key' => 'dropped']],
        ]))
        ->assertRedirect();

    $sections = $this->page->sections()->get();

    expect($sections->pluck('type')->all())->toBe(['rich_text', 'image_text'])
        ->and($sections[1]->is_enabled)->toBeFalse()
        ->and($sections[1]->data)->not->toHaveKey('unknown_key')
        ->and($sections[1]->data['image'])->toBe($image->id)
        ->and(MediaUsage::query()->where('usable_type', 'page_section')->value('media_id'))->toBe($image->id);
});

test('sections are reordered and removed sections are deleted', function () {
    $first = PageSection::factory()->for($this->page)->create(['sort_order' => 0]);
    $second = PageSection::factory()->for($this->page)->create(['sort_order' => 1, 'type' => 'cta', 'data' => ['heading' => 'Call us']]);
    $removed = PageSection::factory()->for($this->page)->create(['sort_order' => 2]);

    $this->actingAs($this->admin)
        ->put(route('admin.pages.update', $this->page->id), sectionPayload($this->page, [
            ['id' => $second->id, 'type' => 'cta', 'name' => null, 'is_enabled' => true, 'data' => ['heading' => 'Call us today']],
            ['id' => $first->id, 'type' => 'rich_text', 'name' => null, 'is_enabled' => true, 'data' => ['body' => 'Text']],
        ]))
        ->assertRedirect();

    expect($this->page->sections()->pluck('id')->all())->toBe([$second->id, $first->id])
        ->and($second->fresh()->data['heading'])->toBe('Call us today')
        ->and($removed->fresh())->toBeNull();
});

test('a section belonging to another page cannot be hijacked by id', function () {
    $otherPage = Page::factory()->create();
    $foreign = PageSection::factory()->for($otherPage)->create(['data' => ['heading' => 'Original', 'body' => 'Keep me', 'width' => 'narrow']]);

    $this->actingAs($this->admin)
        ->put(route('admin.pages.update', $this->page->id), sectionPayload($this->page, [
            ['id' => $foreign->id, 'type' => 'rich_text', 'name' => null, 'is_enabled' => true, 'data' => ['body' => 'Overwritten']],
        ]))
        ->assertRedirect();

    expect($foreign->fresh()->page_id)->toBe($otherPage->id)
        ->and($foreign->fresh()->data['body'])->toBe('Keep me');
});

test('section data is validated against the section type', function () {
    $this->actingAs($this->admin)
        ->put(route('admin.pages.update', $this->page->id), sectionPayload($this->page, [
            ['id' => null, 'type' => 'hero', 'name' => null, 'is_enabled' => true, 'data' => ['heading' => '', 'primary_cta_url' => 'javascript:alert(1)', 'overlay' => 500]],
            ['id' => null, 'type' => 'not_a_section', 'name' => null, 'is_enabled' => true, 'data' => []],
        ]))
        ->assertSessionHasErrors([
            'sections.0.data.heading' => 'The heading field is required.',
            'sections.0.data.primary_cta_url',
            'sections.0.data.overlay',
            'sections.1.type' => 'The selected section type is invalid.',
        ]);

    expect($this->page->sections()->count())->toBe(0);
});

test('page slugs cannot shadow built-in routes', function () {
    $this->actingAs($this->admin)
        ->post(route('admin.pages.store'), ['title' => 'Properties', 'slug' => 'properties', 'is_published' => true, 'sections' => []])
        ->assertSessionHasErrors(['slug' => 'The selected URL slug is invalid.']);
});

test('the homepage cannot be deleted', function () {
    $home = Page::factory()->homepage()->create();

    $this->actingAs($this->admin)->delete(route('admin.pages.destroy', $home->id))->assertRedirect();

    expect($home->fresh())->not->toBeNull();
});

test('only one homepage can exist', function () {
    Page::factory()->homepage()->create();

    expect(fn () => Page::factory()->homepage()->create(['slug' => 'home-2']))->toThrow(QueryException::class);
});

test('a new page can be created and published', function () {
    $this->actingAs($this->admin)
        ->post(route('admin.pages.store'), [
            'title' => 'Investor relations',
            'is_published' => true,
            'sections' => [['id' => null, 'type' => 'rich_text', 'name' => null, 'is_enabled' => true, 'data' => ['heading' => 'Investors', 'body' => 'Welcome', 'width' => 'wide']]],
        ])
        ->assertRedirect();

    $this->get('/investor-relations')->assertOk()->assertInertia(fn ($page) => $page->component('public/page')->has('sections', 1));
});
