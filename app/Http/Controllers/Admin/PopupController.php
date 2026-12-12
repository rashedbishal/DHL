<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Admin\Concerns\SavesContent;
use App\Http\Controllers\Controller;
use App\Models\Releases\Popup;
use App\Support\Field;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Response;

class PopupController extends Controller
{
    use SavesContent;

    public function edit(): Response
    {
        $popup = $this->popup();

        return $this->editor(
            ['title' => 'Pop-up', 'singular' => 'Pop-up', 'description' => 'An image shown to visitors when they open the site.', 'index' => null],
            ['id' => $popup->id, 'title' => 'Pop-up'],
            [['title' => 'Pop-up', 'fields' => [
                Field::make('boolean', 'isEnabled', 'Show the pop-up'),
                Field::image('image', 'Image (leave empty to keep the current one)', 'popup', self::IMAGE_MAX_KB, $popup->getAttribute('imagePath')),
            ]]],
            ['isEnabled' => (bool) $popup->getAttribute('isEnabled'), 'image' => null],
            route('admin.popup.update', absolute: false),
        );
    }

    public function update(Request $request): RedirectResponse
    {
        $request->validate(['isEnabled' => ['nullable', 'boolean'], 'image' => $this->webpRules()]);
        $popup = $this->popup();

        $this->attempt(function () use ($request, $popup): void {
            $previous = $popup->getRawOriginal('imagePath');
            $popup->setAttribute('isEnabled', $request->boolean('isEnabled'));

            if ($file = $request->file('image')) {
                $popup->setAttribute('imagePath', $this->storeImage($file, 'popup', 'popup', 1200));
            }

            $popup->save();

            if ($request->hasFile('image')) {
                $this->deleteFile('popup', $previous);
            }
        }, 'Pop-up saved.');

        return back();
    }

    private function popup(): Popup
    {
        return Popup::query()->find(1) ?? Popup::forceCreate(['id' => 1, 'isEnabled' => false]);
    }
}
