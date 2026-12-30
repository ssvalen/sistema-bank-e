package com.prestamos.security;

import com.prestamos.shared.user.UserDirectory;
import org.springframework.stereotype.Service;

/** Resuelve el nombre visible de los colaboradores desde su registro local */
@Service
class AppUserDirectory implements UserDirectory {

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
}
