<?php

namespace App\Http\Requests\Admin;

class ReplaceMediaRequest extends UploadMediaRequest
{
    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return ['file' => parent::rules()['file']];
    }
}
