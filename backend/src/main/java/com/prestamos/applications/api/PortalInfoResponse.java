package com.prestamos.applications.api;

import com.prestamos.applications.application.PortalInfo;
import com.prestamos.applications.application.PortalSettings;

/** Entidad, contacto y disponibilidad que el portal muestra antes de pedir datos */
record PortalInfoResponse(String entityName, String contactPhone, String contactEmail, boolean acceptingApplications) {

    static PortalInfoResponse from(PortalInfo info) {
        PortalSettings settings = info.settings();
        return new PortalInfoResponse(settings.entityName(), settings.contactPhone(), settings.contactEmail(),
                info.acceptingApplications());
    }
}
