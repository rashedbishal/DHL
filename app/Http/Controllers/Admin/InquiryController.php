<?php

namespace App\Http\Controllers\Admin;

use App\Enums\InquiryType;
use App\Http\Controllers\Controller;
use App\Models\Inquiry;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class InquiryController extends Controller
{
    public function index(Request $request): Response
    {
        $request->validate([
            'search' => ['nullable', 'string', 'max:100'],
            'type' => ['nullable', Rule::enum(InquiryType::class)],
            'status' => ['nullable', Rule::in(['unread', 'read'])],
        ]);

        $paginator = Inquiry::query()
            ->with('property:id,title')
            ->when($request->string('search')->toString(), function ($query, string $search): void {
                $term = '%'.addcslashes($search, '%_\\').'%';
                $query->where(fn ($inner) => $inner->where('name', 'like', $term)->orWhere('email', 'like', $term)->orWhere('phone', 'like', $term));
            })
            ->when($request->query('type'), fn ($query, $type) => $query->where('type', $type))
            ->when($request->query('status') === 'unread', fn ($query) => $query->whereNull('read_at'))
            ->when($request->query('status') === 'read', fn ($query) => $query->whereNotNull('read_at'))
            ->latest('id')
            ->paginate(25)
            ->withQueryString();

        return Inertia::render('admin/resource/index', [
            'resource' => [
                'title' => 'Enquiries',
                'singular' => 'Enquiry',
                'description' => 'Messages sent through contact, property and viewing forms.',
                'capabilities' => ['create' => false, 'delete' => true, 'row_link' => 'show'],
                'routes' => ['index' => route('admin.inquiries.index', absolute: false), 'create' => null, 'base' => route('admin.inquiries.index', absolute: false)],
            ],
            'columns' => [
                ['key' => 'unread', 'label' => '', 'type' => 'dot'],
                ['key' => 'name', 'label' => 'Name'],
                ['key' => 'email', 'label' => 'Email', 'type' => 'muted'],
                ['key' => 'type', 'label' => 'Type', 'type' => 'badge'],
                ['key' => 'property', 'label' => 'Property', 'type' => 'muted'],
                ['key' => 'received', 'label' => 'Received', 'type' => 'muted'],
            ],
            'filters' => [
                ['name' => 'type', 'label' => 'Type', 'options' => InquiryType::options()],
                ['name' => 'status', 'label' => 'Status', 'options' => [['value' => 'unread', 'label' => 'Unread'], ['value' => 'read', 'label' => 'Read']]],
            ],
            'query' => $request->only(['search', 'type', 'status']),
            'rows' => [
                'data' => collect($paginator->items())->map(fn (Inquiry $inquiry): array => [
                    'id' => $inquiry->id,
                    'view_url' => null,
                    'can_delete' => true,
                    'unread' => $inquiry->read_at === null,
                    'name' => $inquiry->name,
                    'email' => $inquiry->email,
                    'type' => $inquiry->type->label(),
                    'property' => $inquiry->property?->title,
                    'received' => $inquiry->created_at?->format('j M Y, H:i'),
                ])->all(),
                'meta' => [
                    'current_page' => $paginator->currentPage(),
                    'last_page' => $paginator->lastPage(),
                    'total' => $paginator->total(),
                    'from' => $paginator->firstItem(),
                    'to' => $paginator->lastItem(),
                ],
                'links' => $paginator->linkCollection()->all(),
            ],
        ]);
    }

    public function show(Inquiry $inquiry): Response
    {
        if ($inquiry->read_at === null) {
            $inquiry->forceFill(['read_at' => now()])->save();
        }

        $inquiry->load(['property:id,title,slug', 'project:id,title,slug']);

        return Inertia::render('admin/inquiries/show', [
            'inquiry' => [
                'id' => $inquiry->id,
                'type' => $inquiry->type->label(),
                'name' => $inquiry->name,
                'email' => $inquiry->email,
                'phone' => $inquiry->phone,
                'message' => $inquiry->message,
                'preferred_date' => $inquiry->preferred_date?->format('l, j F Y'),
                'preferred_time' => $inquiry->preferred_time,
                'source_url' => $inquiry->source_url,
                'ip_address' => $inquiry->ip_address,
                'user_agent' => $inquiry->user_agent,
                'received' => $inquiry->created_at?->format('j M Y, H:i'),
                'property' => $inquiry->property ? [
                    'title' => $inquiry->property->title,
                    'url' => $inquiry->property->publicPath(),
                    'edit_url' => route('admin.properties.edit', $inquiry->property->id, absolute: false),
                ] : null,
                'project' => $inquiry->project ? ['title' => $inquiry->project->title, 'url' => $inquiry->project->publicPath()] : null,
            ],
        ]);
    }

    public function destroy(Inquiry $inquiry): RedirectResponse
    {
        $inquiry->delete();

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Enquiry deleted.']);

        return to_route('admin.inquiries.index');
    }
}
