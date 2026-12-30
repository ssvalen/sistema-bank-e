package com.prestamos.security;

import com.prestamos.shared.user.CurrentUser;
import com.prestamos.shared.user.UserDirectory;
import java.util.List;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

/** Informa a la interfaz el nombre y los roles del colaborador que inició sesión */
@RestController
class MeController {

    private final CurrentUser currentUser;
    private final UserDirectory users;

    MeController(CurrentUser currentUser, UserDirectory users) {
        this.currentUser = currentUser;
        this.users = users;
    }

    @GetMapping("/api/v1/me")
    Me me(Authentication authentication) {
        return new Me(users.displayName(currentUser.id()), Role.of(authentication.getAuthorities()));
    }

    record Me(String displayName, List<Role> roles) {}
}
