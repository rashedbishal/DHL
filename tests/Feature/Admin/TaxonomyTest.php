<?php

use App\Models\Config\Facility;
use App\Models\Config\Tag;
use App\Models\User;
use Inertia\Testing\AssertableInertia as Assert;

beforeEach(fn () => $this->actingAs(User::factory()->create()));

test('facilities can be added, listed, renamed and deleted', function () {
    $this->post(route('admin.facilities.store'), ['name' => 'Lift'])->assertSessionHasNoErrors();
    $facility = Facility::sole();

    $this->get('/admin/facilities?search=li')->assertOk()->assertInertia(fn (Assert $page) => $page
        ->where('rows.data.0.name', 'Lift')->where('rows.data.0.projects_count', 0));
    $this->put(route('admin.facilities.update', $facility->id), ['name' => 'Elevator']);
    expect($facility->fresh()->name)->toBe('Elevator');

    $this->from('/admin/facilities?page=1')->delete(route('admin.facilities.destroy', $facility->id))
        ->assertRedirect('/admin/facilities?page=1');
    expect(Facility::count())->toBe(0);
});

test('deleting from the edit screen returns to the list', function () {
    $tag = Tag::create(['name' => 'Lake View']);

    $this->from(route('admin.tags.edit', $tag->id))->delete(route('admin.tags.destroy', $tag->id))
        ->assertRedirect(route('admin.tags.index'));
});

test('tags have unique names and are searchable by description', function () {
    $this->post(route('admin.tags.store'), ['name' => 'Lake View', 'description' => 'Faces the lake'])->assertSessionHasNoErrors();
    $this->post(route('admin.tags.store'), ['name' => 'Lake View'])->assertSessionHasErrors('name');

    $this->get('/admin/tags?search=faces')->assertInertia(fn (Assert $page) => $page->has('rows.data', 1));
    $this->put(route('admin.tags.update', Tag::sole()->id), ['name' => 'Lake View', 'description' => 'By the lake'])
        ->assertSessionHasNoErrors();
});

test('names over the limit are rejected', function () {
    $this->post(route('admin.facilities.store'), ['name' => str_repeat('a', 41)])->assertSessionHasErrors('name');
    $this->get(route('admin.facilities.create'))->assertOk();
    $this->get(route('admin.tags.create'))->assertOk();
});
