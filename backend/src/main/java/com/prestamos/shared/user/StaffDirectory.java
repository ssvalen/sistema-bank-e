package com.prestamos.shared.user;

import java.util.Collection;
import java.util.List;
import java.util.Map;

/** Consulta a los colaboradores para repartir el trabajo, sin leerlos uno por uno */
public interface StaffDirectory {

    /** Personas que entraron por última vez con un rol que decide solicitudes. */
    List<StaffMember> assignable();

    boolean canDecide(long userId);

    /** Usuario del sistema que figura como autor de lo enviado por el portal público. */
    long publicPortalId();

    Map<Long, String> displayNames(Collection<Long> userIds);
}
