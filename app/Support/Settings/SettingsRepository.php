<?php

namespace App\Support\Settings;

use App\Models\Setting;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;

/**
 * Cached read/write access to site settings, falling back to registry defaults.
 */
class SettingsRepository
{
    private const CACHE_KEY = 'cms.settings';

    /** @var array<string, mixed>|null */
    private ?array $resolved = null;

    /**
     * All settings with defaults applied.
     *
     * @return array<string, mixed>
     */
    public function all(): array
    {
        if ($this->resolved !== null) {
            return $this->resolved;
        }

        $stored = Cache::rememberForever(self::CACHE_KEY, fn (): array => Setting::query()->pluck('value', 'key')->all());

        $values = [];

        foreach (SettingsRegistry::fields() as $key => $field) {
            $values[$key] = array_key_exists($key, $stored) && $stored[$key] !== null
                ? $stored[$key]
                : ($field->default ?? $field->sanitize(null));
        }

        return $this->resolved = $values;
    }

    public function get(string $key, mixed $default = null): mixed
    {
        return $this->all()[$key] ?? $default;
    }

    /**
     * Persist the given (already validated) values.
     *
     * @param  array<string, mixed>  $values
     */
    public function save(array $values): void
    {
        $fields = SettingsRegistry::fields();

        DB::transaction(function () use ($values, $fields): void {
            foreach ($values as $key => $value) {
                if (! isset($fields[$key])) {
                    continue;
                }

                $setting = Setting::query()->updateOrCreate(['key' => $key], ['value' => $fields[$key]->sanitize($value)]);
                $setting->syncMediaUsage();
            }
        });

        $this->flush();
    }

    public function flush(): void
    {
        Cache::forget(self::CACHE_KEY);
        $this->resolved = null;
    }
}
