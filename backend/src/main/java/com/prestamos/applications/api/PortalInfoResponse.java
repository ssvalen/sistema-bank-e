package com.prestamos.applications.api;

import com.prestamos.applications.application.PortalInfo;
import com.prestamos.applications.application.PortalSettings;
import com.prestamos.applications.application.PrivacyNotice;

/** Entidad, contacto y aviso de privacidad que el portal muestra antes de pedir datos */
record PortalInfoResponse(String entityName, String contactPhone, String contactEmail, boolean acceptingApplications,
                          PrivacyNotice privacyNotice) {

    static PortalInfoResponse from(PortalInfo info) {
        PortalSettings settings = info.settings();
        return new PortalInfoResponse(settings.entityName(), settings.contactPhone(), settings.contactEmail(),
                info.acceptingApplications(), info.notice());
    }
}
