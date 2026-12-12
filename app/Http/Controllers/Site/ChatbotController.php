<?php

namespace App\Http\Controllers\Site;

use App\Http\Controllers\Controller;
use App\Services\FieldLimits;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

/** Proxies the website's chat to Groq. Failures never expose internal details. */
class ChatbotController extends Controller
{
    public function __invoke(Request $request): JsonResponse
    {
        $request->validate(['message' => ['required', 'string', FieldLimits::max('chat.message')]]);

        $key = config('services.groq.key');

        if (! $key) {
            return $this->unavailable();
        }

        try {
            $response = Http::timeout(30)
                ->withToken($key)
                ->post('https://api.groq.com/openai/v1/chat/completions', [
                    'model' => 'llama-3.3-70b-versatile',
                    'messages' => [
                        [
                            'role' => 'system',
                            'content' => 'You are a helpful assistant for '.config('app.name').', a construction and real estate company in Bangladesh. Help clients with questions about services, projects, timelines and general inquiries. Be professional, friendly, and concise.',
                        ],
                        ['role' => 'user', 'content' => $request->input('message')],
                    ],
                    'max_tokens' => 500,
                    'temperature' => 0.7,
                ]);

            if ($response->failed()) {
                Log::error('Chat request failed', ['status' => $response->status(), 'body' => $response->body()]);

                return $this->unavailable();
            }

            return response()->json(['reply' => $response->json('choices.0.message.content') ?? 'Sorry, I could not process that.']);
        } catch (\Throwable $e) {
            report($e);

            return $this->unavailable();
        }
    }

    private function unavailable(): JsonResponse
    {
        return response()->json(['error' => 'The chat is unavailable right now.'], 503);
    }
}
