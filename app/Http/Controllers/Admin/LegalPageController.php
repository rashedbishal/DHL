<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Admin\Concerns\ListsRecords;
use App\Http\Controllers\Admin\Concerns\SavesContent;
use App\Http\Controllers\Controller;
use App\Models\Config\LegalPage;
use App\Services\FieldLimits;
use App\Services\RichTextSanitizer;
use App\Support\Field;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;
use Inertia\Response;

/** Three fixed pages: privacy, terms and refund. */
class LegalPageController extends Controller
{
    use ListsRecords, SavesContent;

    private const META = [
        'title' => 'Legal pages',
        'singular' => 'Page',
        'description' => 'Privacy policy, terms of service and refund policy.',
        'route' => 'admin.legal-pages',
    ];

    public function index(Request $request): Response|RedirectResponse
    {
        $pages = LegalPage::query()->whereIn('slug', LegalPage::SLUGS)->orderBy('id')->paginate(self::PER_PAGE);

        return $this->listing($request, $pages, self::META, [
            ['key' => 'title', 'label' => 'Title'],
            ['key' => 'updated', 'label' => 'Last changed', 'type' => 'muted'],
        ], fn (LegalPage $page): array => [
            'title' => $page->getAttribute('title'),
            'updated' => $page->updated_at?->format('j M Y'),
        ], capabilities: ['create' => false, 'delete' => false]);
    }

    public function edit(int $id): Response
    {
        $page = LegalPage::query()->findOrFail($id);

        return $this->editor(
            ['title' => self::META['title'], 'singular' => 'Page', 'index' => route('admin.legal-pages.index', absolute: false)],
            ['id' => $page->id, 'title' => $page->getAttribute('title')],
            [['title' => 'Page', 'fields' => [
                Field::make('text', 'title', 'Title', 'legal.title', true),
                Field::make('richtext', 'content', 'Content', required: true),
            ]]],
            ['title' => $page->getAttribute('title'), 'content' => $page->getAttribute('content')],
        );
    }

    public function update(Request $request, int $id): RedirectResponse
    {
        $page = LegalPage::query()->findOrFail($id);

        $request->validate([
            'title' => ['required', 'string', FieldLimits::max('legal.title')],
            'content' => ['required', 'string', 'max:100000'],
        ]);

        $content = RichTextSanitizer::clean($request->input('content'));

        if (RichTextSanitizer::isBlank($content)) {
            throw ValidationException::withMessages(['content' => 'The content field is required.']);
        }

        $this->attempt(fn () => $page->update(['title' => $request->input('title'), 'content' => $content]), 'Page saved.');

        return back();
    }
}
