<?php

namespace App\Rules;

use Closure;
use Illuminate\Contracts\Validation\ValidationRule;

/**
 * Accepts site-relative paths, fragments, and http(s)/mailto/tel URLs only.
 * Rejects `javascript:`, `data:` and other schemes that could execute script
 * when rendered inside an `href` attribute.
 */
class SafeUrl implements ValidationRule
{
    public function __construct(private bool $allowRelative = true) {}

    public function validate(string $attribute, mixed $value, Closure $fail): void
    {
        if (! is_string($value) || ! self::isSafe($value, $this->allowRelative)) {
            $fail('The :attribute must be a valid http(s) URL'.($this->allowRelative ? ' or a site path starting with "/".' : '.'));
        }
    }

    public static function isSafe(string $value, bool $allowRelative = true): bool
    {
        $value = trim($value);

        if ($value === '' || preg_match('/[\x00-\x1F\x7F\s]/', $value)) {
            return false;
        }

        if ($allowRelative && (str_starts_with($value, '#') || (str_starts_with($value, '/') && ! str_starts_with($value, '//')))) {
            return true;
        }

        if (preg_match('/^(mailto|tel):[^\s<>"]+$/i', $value)) {
            return $allowRelative;
        }

        return filter_var($value, FILTER_VALIDATE_URL) !== false
            && in_array(strtolower((string) parse_url($value, PHP_URL_SCHEME)), ['http', 'https'], true);
    }
}
