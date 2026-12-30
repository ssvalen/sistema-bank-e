package com.prestamos.security;

import org.springframework.security.core.AuthenticationException;

/** Indica que no se pudo comprobar la sesión, por lo que la petición se deniega */
class IdentityUnavailableException extends AuthenticationException {

    IdentityUnavailableException(Throwable cause) {
        super("No se pudo comprobar la sesión", cause);
    }
}
