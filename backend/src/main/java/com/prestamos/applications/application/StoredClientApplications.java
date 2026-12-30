package com.prestamos.applications.application;

import com.prestamos.applications.ClientApplications;
import com.prestamos.applications.persistence.ApplicationRepository;
import com.prestamos.shared.error.ApiException;
import com.prestamos.shared.error.ErrorCode;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Resuelve la relación entre clientes y solicitudes a partir de los datos guardados */
@Service
class StoredClientApplications implements ClientApplications {

    private final ApplicationRepository applications;

    StoredClientApplications(ApplicationRepository applications) {
        this.applications = applications;
    }

    @Override
    @Transactional(readOnly = true)
    public List<Long> findApplicationIds(long clientId) {
        return applications.findIdsByClient(clientId);
    }

    @Override
    @Transactional(readOnly = true)
    public long clientIdOf(long applicationId) {
        return applications.findClientId(applicationId).orElseThrow(() -> new ApiException(ErrorCode.NOT_FOUND));
    }
}
