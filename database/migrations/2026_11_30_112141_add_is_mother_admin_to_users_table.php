<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     *
     * The column stores TRUE for the Mother Admin and NULL for everyone else.
     * Because NULLs are not considered equal by a unique index, the database
     * itself guarantees that at most one Mother Admin can ever exist.
     */
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->boolean('is_mother_admin')->nullable()->unique()->after('password');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->dropUnique(['is_mother_admin']);
            $table->dropColumn('is_mother_admin');
        });
    }
};
