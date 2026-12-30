package com.prestamos.security;

import com.prestamos.shared.user.StaffDirectory;
import com.prestamos.shared.user.StaffMember;
import com.prestamos.shared.user.UserDirectory;
import java.util.Collection;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;

/** Resuelve desde el registro local los nombres de los colaboradores y quiénes pueden decidir solicitudes */
@Service
class AppUserDirectory implements UserDirectory, StaffDirectory {

    // No es un identificador posible en Keycloak, que usa UUID.
    private static final String PUBLIC_PORTAL = "system:public-portal";

    private final AppUserRepository users;

    AppUserDirectory(AppUserRepository users) {
        this.users = users;
    }

    @Override
    public String displayName(long userId) {
        return users.findById(userId)
                .map(AppUser::displayName)
                .orElseThrow(() -> new IllegalArgumentException("No existe el usuario " + userId));
    }

    @Override
    public List<StaffMember> assignable() {
        return users.findByCanDecideTrueOrderByDisplayNameAscIdAsc().stream()
                .map(user -> new StaffMember(user.id(), user.displayName()))
                .toList();
    }

    @Override
    public boolean canDecide(long userId) {
        return users.existsByIdAndCanDecideTrue(userId);
    }

    @Override
    public long publicPortalId() {
        return users.findByKeycloakSub(PUBLIC_PORTAL).orElseThrow().id();
    }

    @Override
    public Map<Long, String> displayNames(Collection<Long> userIds) {
        return users.findByIdIn(userIds).stream().collect(Collectors.toMap(AppUser::id, AppUser::displayName));
    }
}
