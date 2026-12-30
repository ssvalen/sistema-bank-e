package com.prestamos.applications.persistence;

import org.springframework.data.domain.Sort.Direction;

/** Columnas por las que se ordena el buzón, una lista cerrada que nunca incluye texto recibido */
public enum InboxSort {
    CREATED("a.createdAt"),
    ID("a.id"),
    CLIENT("c.firstName", "c.lastName"),
    PRODUCT("p.name"),
    AMOUNT("a.requestedAmount"),
    ASSIGNEE("u.displayName");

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
