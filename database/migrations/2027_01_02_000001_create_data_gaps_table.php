<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /** Facts the site currently shows on an assumption, waiting for the client to confirm them. */
    public function up(): void
    {
        Schema::create('data_gaps', function (Blueprint $table) {
            $table->id();
            $table->string('topic', 150);
            // Empty means the gap concerns the whole website rather than one project.
            $table->foreignId('project_id')->nullable()->constrained()->cascadeOnDelete();
            $table->string('assumption', 500)->nullable();
            $table->string('needed', 500);
            $table->string('answer', 500)->nullable();
            $table->timestamp('resolved_at')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('data_gaps');
    }
};
