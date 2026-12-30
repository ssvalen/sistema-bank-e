package com.prestamos.clients.application;

/** Consecuencias de eliminar a un cliente, para informarlas antes de confirmar */
public record DeletionPreview(int applicationCount, int loanCount, DeletionOutcome outcome) {}
