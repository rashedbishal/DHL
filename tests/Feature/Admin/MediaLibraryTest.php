<?php

use App\Models\Media;
use App\Models\Property;
use App\Models\User;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;

beforeEach(function () {
    Storage::fake('public');
    $this->admin = User::factory()->create();
});

function uploadImage(int $width = 1200, int $height = 800, string $name = 'Lake View Living Room.jpg'): Media
{
    test()->actingAs(test()->admin)
        ->postJson(route('admin.media.store'), ['file' => UploadedFile::fake()->image($name, $width, $height), 'alt' => 'Living room'])
        ->assertCreated();

    return Media::query()->latest('id')->firstOrFail();
}

test('uploading an image stores it with a descriptive unique name and webp variants', function () {
    $media = uploadImage(1200, 800);

    expect($media->type->value)->toBe('image')
        ->and($media->mime_type)->toBe('image/jpeg')
        ->and($media->path)->toMatch('#^media/\d{4}/\d{2}/lake-view-living-room-[a-z0-9]{8}\.jpg$#')
        ->and($media->width)->toBe(1200)
        ->and($media->height)->toBe(800)
        ->and($media->alt)->toBe('Living room')
        ->and(array_keys($media->variants))->toBe([480, 960, 1200])
        ->and($media->uploaded_by)->toBe($this->admin->id);

    Storage::disk('public')->assertExists([$media->path, ...array_values($media->variants)]);
});

test('variants are never upscaled beyond the original width', function () {
    $media = uploadImage(400, 300);

    expect(array_keys($media->variants))->toBe([400]);
});

test('a file whose contents are not an allowed type is rejected regardless of its extension', function () {
    // A real file (not a fake) so the MIME type is sniffed from the contents, as in production.
    $path = tempnam(sys_get_temp_dir(), 'upload');
    file_put_contents($path, '<?php echo "pwned";');
    $disguised = new UploadedFile($path, 'photo.jpg', 'image/jpeg', null, true);

    $this->actingAs($this->admin)
        ->postJson(route('admin.media.store'), ['file' => $disguised])
        ->assertUnprocessable()
        ->assertJsonValidationErrors(['file' => 'Only JPG, PNG, WebP, AVIF, GIF images, MP4/WebM videos and PDF documents can be uploaded.']);

    expect(Media::query()->count())->toBe(0);
    Storage::disk('public')->assertDirectoryEmpty('/');
});

test('an image that cannot be decoded is rejected even when its declared type is allowed', function () {
    $this->actingAs($this->admin)
        ->postJson(route('admin.media.store'), ['file' => UploadedFile::fake()->createWithContent('photo.jpg', 'not really an image')])
        ->assertJsonValidationErrors(['file' => 'The image could not be read.']);

    expect(Media::query()->count())->toBe(0);
});

test('svg uploads are rejected', function () {
    $svg = '<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>';

    $this->actingAs($this->admin)
        ->postJson(route('admin.media.store'), ['file' => UploadedFile::fake()->createWithContent('logo.svg', $svg)])
        ->assertJsonValidationErrors('file');

    expect(Media::query()->count())->toBe(0);
});

test('folder names cannot contain path characters', function () {
    $this->actingAs($this->admin)
        ->postJson(route('admin.media.store'), ['file' => UploadedFile::fake()->image('a.jpg'), 'folder' => '../../etc'])
        ->assertJsonValidationErrors('folder');
});

test('replacing a file keeps its id and removes the old files', function () {
    $media = uploadImage(1000, 600);
    $oldFiles = [$media->path, ...array_values($media->variants)];

    $this->actingAs($this->admin)
        ->post(route('admin.media.replace', $media), ['file' => UploadedFile::fake()->image('new-view.png', 800, 800)])
        ->assertRedirect();

    $media->refresh();

    expect($media->mime_type)->toBe('image/png')
        ->and($media->width)->toBe(800)
        ->and($media->path)->toContain('new-view-');

    Storage::disk('public')->assertExists($media->path);
    Storage::disk('public')->assertMissing($oldFiles);
});

test('a replacement must be the same kind of media', function () {
    $media = uploadImage();

    $this->actingAs($this->admin)
        ->post(route('admin.media.replace', $media), ['file' => UploadedFile::fake()->create('brochure.pdf', 10, 'application/pdf')])
        ->assertSessionHasErrors(['file' => 'The replacement must be a image file.']);
});

test('media that is still used cannot be deleted', function () {
    $media = uploadImage();
    $property = Property::factory()->create(['thumbnail_id' => $media->id]);
    $property->syncMediaUsage();

    $this->actingAs($this->admin)->delete(route('admin.media.destroy', $media))->assertRedirect();

    expect($media->fresh())->not->toBeNull();
    Storage::disk('public')->assertExists($media->path);
});

test('unused media can be deleted along with all generated files', function () {
    $media = uploadImage();
    $files = [$media->path, ...array_values($media->variants)];

    $this->actingAs($this->admin)->delete(route('admin.media.destroy', $media))->assertRedirect();

    expect($media->fresh())->toBeNull();
    Storage::disk('public')->assertMissing($files);
});

test('alt text and folder can be updated', function () {
    $media = uploadImage();

    $this->actingAs($this->admin)
        ->patch(route('admin.media.update', $media), ['alt' => 'Terrace at sunset', 'title' => 'Terrace', 'folder' => 'Gulshan villa'])
        ->assertRedirect();

    expect($media->fresh()->only(['alt', 'title', 'folder']))->toBe(['alt' => 'Terrace at sunset', 'title' => 'Terrace', 'folder' => 'Gulshan villa']);
});

test('the picker browse endpoint filters by type and search', function () {
    uploadImage(name: 'kitchen.jpg');
    Media::factory()->document()->create(['original_name' => 'brochure.pdf']);

    $this->actingAs($this->admin)
        ->getJson(route('admin.media.browse', ['type' => 'image', 'search' => 'kitchen']))
        ->assertOk()
        ->assertJsonCount(1, 'data')
        ->assertJsonPath('data.0.original_name', 'kitchen.jpg');
});

test('documents and videos are stored without image variants', function (string $name, string $mime, string $type, string $extension) {
    $this->actingAs($this->admin)
        ->postJson(route('admin.media.store'), ['file' => UploadedFile::fake()->create($name, 50, $mime)])
        ->assertCreated()
        ->assertJsonPath('data.original_name', $name);

    $media = Media::query()->sole();

    expect($media->type->value)->toBe($type)
        ->and($media->mime_type)->toBe($mime)
        ->and($media->extension)->toBe($extension)
        ->and($media->path)->toEndWith('.'.$extension)
        ->and($media->variants)->toBeNull()
        ->and($media->width)->toBeNull()
        ->and($media->height)->toBeNull();

    Storage::disk('public')->assertExists($media->path);
})->with([
    'pdf document' => ['brochure.pdf', 'application/pdf', 'document', 'pdf'],
    'mp4 video' => ['tour.mp4', 'video/mp4', 'video', 'mp4'],
]);

test('the media library page lists files, folders and upload limits', function () {
    Media::factory()->create(['folder' => 'Villas']);
    Media::factory()->create(['folder' => 'Apartments']);
    Media::factory()->create();

    $this->actingAs($this->admin)
        ->get(route('admin.media.index'))
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->component('admin/media/index')
            ->has('media.data', 3)
            ->where('media.meta.total', 3)
            ->where('folders', ['Apartments', 'Villas'])
            ->where('limits', config('media.max_kilobytes')));
});

test('the media library can be filtered by folder', function () {
    $villa = Media::factory()->create(['folder' => 'Villas']);
    Media::factory()->create(['folder' => 'Apartments']);

    $this->actingAs($this->admin)
        ->get(route('admin.media.index', ['folder' => 'Villas']))
        ->assertInertia(fn ($page) => $page->has('media.data', 1)->where('media.data.0.id', $villa->id));

    $this->actingAs($this->admin)
        ->getJson(route('admin.media.browse', ['folder' => 'Villas']))
        ->assertJsonCount(1, 'data')
        ->assertJsonPath('data.0.id', $villa->id);
});
