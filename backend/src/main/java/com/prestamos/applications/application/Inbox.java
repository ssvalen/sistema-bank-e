package com.prestamos.applications.application;

import java.util.List;

/** Página del buzón con el total de cada vista y los modelos por los que se puede filtrar */
public record Inbox(List<Item> items, long total, Counts counts, List<ProductOption> products) {

    /** Solicitud del buzón con el nombre de su cliente */
    public record Item(ApplicationDetails details, String clientName) {}

    /** Solicitudes de cada vista, con las que la persona puede ver */
    public record Counts(long all, long unassigned, long assigned, long mine) {}

    /** Modelo con solicitudes visibles en el buzón */
    public record ProductOption(long id, String name) {}
}
