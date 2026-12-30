package com.prestamos.applications.application;

/** Datos generales del portal y si admite solicitudes nuevas en este momento */
public record PortalInfo(PortalSettings settings, boolean acceptingApplications, PrivacyNotice notice) {}
