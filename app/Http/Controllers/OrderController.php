<?php
namespace App\Http\Controllers;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

class OrderController
{
    public function __invoke(Request $request)
    {
        $catalog = config('collection');
        $data = $request->validate([
            'customer' => ['required','string','max:120'],
            'phone' => ['required','string','regex:/^[+0-9 ()-]{6,30}$/'],
            'address' => ['required','string','max:500'],
            'gift_wrap' => ['sometimes','boolean'],
            'gift_note' => ['nullable','string','max:200'],
            'items' => ['required','array','min:1','max:12'],
            'items.*.id' => ['required','string',Rule::in(array_keys($catalog))],
            'items.*.size' => ['required',Rule::in(['S','M','L','XL'])],
            'items.*.qty' => ['required','integer','between:1,10'],
        ]);
        $lines = [];
        $total = 0;
        foreach ($data['items'] as $item) {
            $key = $item['id'].'-'.$item['size'];
            if (isset($lines[$key])) {
                throw ValidationException::withMessages(['items' => 'Each size should appear once.']);
            }
            $product = $catalog[$item['id']];
            $lines[$key] = $item + ['name' => $product['name'], 'price_cents' => $product['price']];
            $total += $product['price'] * $item['qty'];
        }
        $wrap = (bool) ($data['gift_wrap'] ?? false);
        if ($wrap) $total += 400;
        $reference = (string) Str::uuid();
        DB::table('orders')->insert([
            'reference' => $reference, 'customer' => $data['customer'], 'phone' => $data['phone'],
            'address' => $data['address'], 'items' => json_encode(array_values($lines), JSON_THROW_ON_ERROR),
            'total_cents' => $total, 'gift_wrap' => $wrap, 'gift_note' => $wrap ? ($data['gift_note'] ?? null) : null,
            'payment_method' => null, 'payment_status' => 'awaiting_selection', 'created_at' => now(), 'updated_at' => now(),
        ]);
        return response()->json(['reference' => $reference, 'total_cents' => $total], 201);
    }

    public function paymentPage(string $reference)
    {
        $order = DB::table('orders')->where('reference', $reference)->first();
        abort_unless($order, 404);
        return view('payment', ['order' => $order]);
    }

    public function choosePayment(Request $request, string $reference)
    {
        $data = $request->validate(['payment_method' => ['required', Rule::in(['Cash on Delivery', 'ABA Pay', 'ACLEDA', 'KHQR'])]]);
        $updated = DB::table('orders')->where('reference', $reference)->where('payment_status', 'awaiting_selection')->update([
            'payment_method' => $data['payment_method'], 'payment_status' => 'pending', 'updated_at' => now(),
        ]);
        if (!$updated) {
            $order = DB::table('orders')->where('reference', $reference)->first();
            if (!$order) return response()->json(['message' => 'Order not found.'], 404);
            if ($order->payment_method !== $data['payment_method']) return response()->json(['message' => 'A payment method has already been selected for this order.'], 409);
        }
        return response()->json(['reference' => $reference, 'payment_method' => $data['payment_method'], 'payment_status' => 'pending']);
    }
}
