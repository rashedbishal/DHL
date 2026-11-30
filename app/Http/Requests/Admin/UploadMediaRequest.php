<?php

namespace App\Http\Requests\Admin;

use App\Services\MediaService;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Validator;

/**
 * Validates media uploads by their detected content type and per-type size limit.
 */
class UploadMediaRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user() !== null;
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        $allowed = array_keys(MediaService::allowedMimeTypes());
        $maxKilobytes = max(config('media.max_kilobytes'));

        return [
            'file' => ['required', 'file', 'mimetypes:'.implode(',', $allowed), 'max:'.$maxKilobytes],
            'folder' => ['nullable', 'string', 'max:100', 'regex:/^[\pL\pN _-]+$/u'],
            'alt' => ['nullable', 'string', 'max:255'],
        ];
    }

    /**
     * @return array<int, callable>
     */
    public function after(): array
    {
        return [function (Validator $validator): void {
            $file = $this->file('file');

            if ($validator->errors()->isNotEmpty() || $file === null) {
                return;
            }

            [$type] = MediaService::allowedMimeTypes()[(string) $file->getMimeType()] ?? [null];
            $limit = $type ? config('media.max_kilobytes.'.$type->value) : 0;

            if ($file->getSize() > $limit * 1024) {
                $validator->errors()->add('file', 'This '.$type?->value.' is larger than the '.round($limit / 1024).' MB limit.');
            }
        }];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'file.mimetypes' => 'Only JPG, PNG, WebP, AVIF, GIF images, MP4/WebM videos and PDF documents can be uploaded.',
        ];
    }
}
