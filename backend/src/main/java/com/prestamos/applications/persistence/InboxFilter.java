package com.prestamos.applications.persistence;

import org.springframework.data.domain.Sort.Direction;

/** Vista, modelo y orden con los que se consulta el buzón, de la más antigua a la más reciente si no se indica */
public record InboxFilter(InboxView assignment, Long productId, InboxSort sort, Direction direction) {

    public InboxFilter {
        assignment = assignment == null ? InboxView.ALL : assignment;
        sort = sort == null ? InboxSort.CREATED : sort;
        direction = direction == null ? Direction.ASC : direction;
    }
}
