package com.prestamos.shared.user;

/** Identifica al colaborador que hace la petición, para dejar constancia de quién realiza cada operación */
public interface CurrentUser {

    /** Identificador en app_user; lo crea si no existe. */
    long id();
}
