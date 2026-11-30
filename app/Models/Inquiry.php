<?php

namespace App\Models;

use App\Enums\InquiryType;
use Carbon\CarbonImmutable;
use Database\Factories\InquiryFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * @property int $id
 * @property InquiryType $type
 * @property string $name
 * @property string $email
 * @property string|null $phone
 * @property string|null $message
 * @property int|null $property_id
 * @property int|null $project_id
 * @property CarbonImmutable|null $preferred_date
 * @property string|null $preferred_time
 * @property string|null $source_url
 * @property string|null $ip_address
 * @property string|null $user_agent
 * @property CarbonImmutable|null $read_at
 * @property CarbonImmutable|null $created_at
 * @property-read Property|null $property
 * @property-read Project|null $project
 */
#[Fillable(['type', 'name', 'email', 'phone', 'message', 'property_id', 'project_id', 'preferred_date', 'preferred_time', 'source_url'])]
class Inquiry extends Model
{
    /** @use HasFactory<InquiryFactory> */
    use HasFactory;

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'type' => InquiryType::class,
            'preferred_date' => 'date',
            'read_at' => 'datetime',
        ];
    }

    /**
     * @return BelongsTo<Property, $this>
     */
    public function property(): BelongsTo
    {
        return $this->belongsTo(Property::class);
    }

    /**
     * @return BelongsTo<Project, $this>
     */
    public function project(): BelongsTo
    {
        return $this->belongsTo(Project::class);
    }
}
