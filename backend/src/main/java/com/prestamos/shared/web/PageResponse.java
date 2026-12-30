package com.prestamos.shared.web;

import java.util.List;
import java.util.function.Function;
import org.springframework.data.domain.Page;

/** Página de resultados con el total de elementos, común a todos los listados paginados */
public record PageResponse<T>(List<T> items, int page, int size, long total) {

    public static <E, T> PageResponse<T> from(Page<E> source, Function<? super E, ? extends T> mapper) {
        List<T> items = source.getContent().stream().<T>map(mapper).toList();
        return new PageResponse<>(items, source.getNumber(), source.getSize(), source.getTotalElements());
    }
}
