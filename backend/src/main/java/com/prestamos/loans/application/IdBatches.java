package com.prestamos.loans.application;

import java.util.Collection;
import java.util.List;
import java.util.stream.IntStream;
import java.util.stream.Stream;

/** Divide una lista de identificadores para no superar los 2100 parámetros por consulta de SQL Server */
final class IdBatches {

    private static final int SIZE = 1000;

    private IdBatches() {}

    static Stream<List<Long>> of(Collection<Long> ids) {
        List<Long> all = List.copyOf(ids);
        return IntStream.iterate(0, from -> from < all.size(), from -> from + SIZE)
                .mapToObj(from -> all.subList(from, Math.min(from + SIZE, all.size())));
    }
}
