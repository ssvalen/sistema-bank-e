package com.prestamos.applications.application;

import com.prestamos.applications.domain.Applicant;
import com.prestamos.applications.domain.PublicStatus;
import com.prestamos.applications.domain.Submission;
import com.prestamos.applications.domain.TrackingCode;
import com.prestamos.applications.persistence.ApplicantRepository;
import com.prestamos.clients.ClientDirectory;
import com.prestamos.shared.error.ApiException;
import com.prestamos.shared.error.ErrorCode;
import com.prestamos.shared.user.StaffDirectory;
import java.util.List;
import java.util.Map;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Atiende a los visitantes del portal y muestra al personal lo que declaró cada solicitante */
@Service
public class PortalService {

    private static final String UNIQUE_SUBMISSION = "uq_applicant_submission_hash";

    private final SubmissionRecorder recorder;
    private final ApplicantRepository applicants;
    private final ApplicationAccess access;
    private final ClientDirectory clients;
    private final StaffDirectory staff;
    private final PortalSettings settings;
    private final PrivacyNotice notice;

    PortalService(SubmissionRecorder recorder, ApplicantRepository applicants, ApplicationAccess access,
            ClientDirectory clients, StaffDirectory staff, PortalSettings settings, PrivacyNotice notice) {
        this.recorder = recorder;
        this.applicants = applicants;
        this.access = access;
        this.clients = clients;
        this.staff = staff;
        this.settings = settings;
        this.notice = notice;
    }

    public PortalInfo info() {
        return new PortalInfo(settings, recorder.hasRoom(), notice);
    }

    // Respaldo del bloqueo de la clave: si aun así chocan dos envíos, el segundo intento encuentra el primero.
    public PortalReceipt submit(Submission submission) {
        try {
            return recorder.record(submission);
        } catch (DataIntegrityViolationException ex) {
            if (!String.valueOf(ex.getMostSpecificCause().getMessage()).contains(UNIQUE_SUBMISSION)) {
                throw ex;
            }
            return recorder.record(submission);
        }
    }

    @Transactional(readOnly = true)
    public PublicStatus status(TrackingCode code) {
        long id = applicants.findApplicationId(code.hash())
                .orElseThrow(() -> new ApiException(ErrorCode.NOT_FOUND));
        return PublicStatus.of(access.get(id));
    }

    @Transactional(readOnly = true)
    public ApplicantDetails applicant(long applicationId) {
        access.get(applicationId);
        Applicant applicant = applicants.findById(applicationId)
                .orElseThrow(() -> new ApiException(ErrorCode.NOT_FOUND));
        Long verifiedBy = applicant.verifiedBy();
        Map<Long, String> names = staff.displayNames(verifiedBy == null ? List.of() : List.of(verifiedBy));
        return new ApplicantDetails(applicant, names.get(verifiedBy),
                clients.findActive(applicant.documentType(), applicant.documentNumber()).orElse(null));
    }
}
