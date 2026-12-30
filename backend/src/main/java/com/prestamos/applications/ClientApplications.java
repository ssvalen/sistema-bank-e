package com.prestamos.applications;

import java.util.List;

/** Relaciona cada cliente con sus solicitudes para los módulos que solo conocen uno de los dos */
// Lo implementa applications y lo usan clients y loans.
public interface ClientApplications {
    List<Long> findApplicationIds(long clientId);
    long clientIdOf(long applicationId);
}
