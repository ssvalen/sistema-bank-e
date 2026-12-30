package com.prestamos.applications.api;

import com.fasterxml.jackson.annotation.JsonUnwrapped;
import com.prestamos.applications.application.Inbox;
import com.prestamos.shared.web.PageQuery;
import java.util.List;

/** Página del buzón tal como la recibe la interfaz */
record InboxPage(List<Item> items, int page, int size, long total, Inbox.Counts counts,
                 List<Inbox.ProductOption> products) {

    static InboxPage from(Inbox inbox, PageQuery page, long userId) {
        List<Item> items = inbox.items().stream()
                .map(item -> new Item(ApplicationResponse.from(item.details(), userId), item.clientName()))
                .toList();
        return new InboxPage(items, page.page(), page.size(), inbox.total(), inbox.counts(), inbox.products());
    }

    /** Solicitud del buzón, que añade el nombre del cliente */
    record Item(@JsonUnwrapped ApplicationResponse application, String clientName) {}
}
