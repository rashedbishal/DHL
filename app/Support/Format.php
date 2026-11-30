<?php

namespace App\Support;

use App\Enums\PricePeriod;
use NumberFormatter;

class Format
{
    /**
     * Localised price string such as "$1,250,000" or "BDT 45,000 per month".
     */
    public static function price(?string $amount, string $currency, ?PricePeriod $period = null): ?string
    {
        if ($amount === null) {
            return null;
        }

        $formatter = new NumberFormatter(app()->getLocale(), NumberFormatter::CURRENCY);
        $formatter->setAttribute(NumberFormatter::FRACTION_DIGITS, fmod((float) $amount, 1.0) === 0.0 ? 0 : 2);
        $formatted = $formatter->formatCurrency((float) $amount, $currency) ?: $currency.' '.number_format((float) $amount);

        return $period ? $formatted.' '.$period->label() : $formatted;
    }

    public static function number(int|float|string|null $value): ?string
    {
        if ($value === null || $value === '') {
            return null;
        }

        $value = (float) $value;

        return fmod($value, 1.0) === 0.0 ? number_format($value) : rtrim(rtrim(number_format($value, 2), '0'), '.');
    }
}
