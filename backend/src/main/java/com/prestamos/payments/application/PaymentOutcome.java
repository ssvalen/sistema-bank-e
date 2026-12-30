package com.prestamos.payments.application;

/** Recibo de una operación, que indica si ya existía por repetirse su clave */
record PaymentOutcome(PaymentView payment, boolean replayed) {}
