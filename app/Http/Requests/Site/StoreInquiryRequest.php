<?php

namespace App\Http\Requests\Site;

use App\Enums\InquiryType;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreInquiryRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'type' => ['required', Rule::enum(InquiryType::class)],
            'name' => ['required', 'string', 'max:120'],
            'email' => ['required', 'string', 'email', 'max:255'],
            'phone' => ['nullable', 'string', 'max:40', 'regex:/^[0-9+()\-\s.]{6,40}$/'],
            'message' => ['nullable', 'required_if:type,general', 'string', 'max:3000'],
            'property_id' => [
                'nullable', 'integer',
                Rule::exists('properties', 'id')->where('is_published', true),
            ],
            'project_id' => [
                'nullable', 'integer',
                Rule::exists('projects', 'id')->where('is_published', true),
            ],
            'preferred_date' => ['nullable', 'required_if:type,viewing', 'date', 'after_or_equal:today', 'before:+1 year'],
            'preferred_time' => ['nullable', Rule::in(['morning', 'afternoon', 'evening'])],
            'website' => ['nullable', 'string', 'max:255'],
        ];
    }

    /**
     * The honeypot field is invisible to people; bots that fill it are ignored.
     */
    public function isLikelySpam(): bool
    {
        return filled($this->input('website'));
    }

    /**
     * @return array<string, string>
     */
    public function attributes(): array
    {
        return ['preferred_date' => 'preferred date', 'phone' => 'phone number'];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'message.required_if' => 'Please tell us how we can help.',
            'preferred_date.required_if' => 'Please choose a preferred viewing date.',
            'property_id.exists' => 'This property is no longer available.',
        ];
    }
}
