package com.prestamos.applications.persistence;

import org.springframework.data.domain.Sort.Direction;

/** Columnas por las que se ordena el buzón, una lista cerrada que nunca incluye texto recibido */
public enum InboxSort {
    CREATED("a.createdAt"),
    ID("a.id"),
    CLIENT(InboxSort.FIRST_NAME, InboxSort.LAST_NAME),
    PRODUCT("p.name"),
    AMOUNT("a.requestedAmount"),
    ASSIGNEE("u.displayName");

    // El nombre del cliente o, sin él, el que declaró el solicitante.
    static final String FIRST_NAME = "COALESCE(c.firstName, d.firstName)";
    static final String LAST_NAME = "COALESCE(c.lastName, d.lastName)";

    private final String[] paths;

    InboxSort(String... paths) {
        this.paths = paths;
    }

    String orderBy(Direction direction) {
        StringBuilder order = new StringBuilder();
        for (String path : paths) {
            order.append(path).append(' ').append(direction).append(this == ASSIGNEE ? " NULLS LAST, " : ", ");
        }
        // SQL Server no admite repetir una columna en el orden.
        return this == ID ? "a.id " + direction : order + "a.id ASC";
    }
}
