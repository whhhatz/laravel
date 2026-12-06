<?php
use App\Http\Controllers\OrderController;
use Illuminate\Support\Facades\Route;
Route::view('/', 'store');
Route::post('/orders', OrderController::class);
Route::get('/payment/{reference}', [OrderController::class, 'paymentPage'])->name('payment.page');
Route::post('/orders/{reference}/payment', [OrderController::class, 'choosePayment']);
