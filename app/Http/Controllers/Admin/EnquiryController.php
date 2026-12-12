<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Admin\Concerns\ListsRecords;
use App\Http\Controllers\Controller;
use App\Models\Inquiry\Contact;
use App\Support\EnquirySpreadsheet;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Inertia\Inertia;
use Inertia\Response;
use PhpOffice\PhpSpreadsheet\Writer\Xlsx;
use Symfony\Component\HttpFoundation\StreamedResponse;

class EnquiryController extends Controller
{
    use ListsRecords;

    private const META = [
        'title' => 'Enquiries',
        'singular' => 'Enquiry',
        'description' => 'Messages sent from the website.',
        'route' => 'admin.enquiries',
    ];

    public function index(Request $request): Response|RedirectResponse
    {
        $search = $this->search($request);

        $enquiries = Contact::query()
            ->when($search !== '', fn ($query) => $query->where(fn ($query) => $query
                ->where('name', 'like', "%{$search}%")
                ->orWhere('email', 'like', "%{$search}%")
                ->orWhere('phone', 'like', "%{$search}%")))
            ->latest()
            ->orderByDesc('id')
            ->paginate(self::PER_PAGE)
            ->withQueryString();

        return $this->listing($request, $enquiries, self::META, [
            ['key' => 'name', 'label' => 'Name'],
            ['key' => 'email', 'label' => 'Email', 'type' => 'muted'],
            ['key' => 'phone', 'label' => 'Phone', 'type' => 'muted'],
            ['key' => 'received', 'label' => 'Received', 'type' => 'muted'],
        ], fn (Contact $enquiry): array => [
            'name' => $enquiry->getAttribute('name'),
            'email' => $enquiry->getAttribute('email'),
            'phone' => $enquiry->getAttribute('phone'),
            'received' => $enquiry->created_at?->format('j M Y'),
        ], capabilities: ['create' => false, 'delete' => false, 'row_link' => 'show'], extra: [
            'exportUrl' => route('admin.enquiries.export', absolute: false),
        ]);
    }

    public function show(int $id): Response
    {
        $enquiry = Contact::query()->findOrFail($id);

        return Inertia::render('admin/record', [
            'title' => $enquiry->getAttribute('name'),
            'back' => ['title' => 'Enquiries', 'url' => route('admin.enquiries.index', absolute: false)],
            'rows' => [
                ['label' => 'Email', 'value' => $enquiry->getAttribute('email')],
                ['label' => 'Phone', 'value' => $enquiry->getAttribute('phone')],
                ['label' => 'Received', 'value' => $enquiry->created_at?->format('j M Y, g:i A')],
            ],
            'body' => ['label' => 'Message', 'text' => $enquiry->getAttribute('message')],
            'download' => null,
            'deleteUrl' => null,
        ]);
    }

    public function export(Request $request): StreamedResponse
    {
        $request->validate([
            'from' => ['required', 'date_format:Y-m-d'],
            'to' => ['required', 'date_format:Y-m-d', 'after_or_equal:from'],
        ]);

        $enquiries = Contact::query()
            ->whereBetween('created_at', [
                Carbon::parse($request->string('from'))->startOfDay(),
                Carbon::parse($request->string('to'))->endOfDay(),
            ])
            ->orderByDesc('created_at')
            ->get();

        $writer = new Xlsx(EnquirySpreadsheet::build($enquiries));

        return response()->streamDownload(
            fn () => $writer->save('php://output'),
            "enquiries_{$request->string('from')}_to_{$request->string('to')}.xlsx",
            ['Content-Type' => 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'],
        );
    }
}
