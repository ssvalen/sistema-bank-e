package com.prestamos.payments.domain;

import java.math.BigDecimal;

/** Indica que el abono cubre todo el saldo pendiente o lo supera */
public class PrepaymentExceedsBalanceException extends RuntimeException {

    private final BigDecimal balance;

    public PrepaymentExceedsBalanceException(BigDecimal balance) {
        super("El abono debe ser menor que el saldo pendiente de " + balance);
        this.balance = balance;
    }

    public BigDecimal balance() {
        return balance;
    }
}
