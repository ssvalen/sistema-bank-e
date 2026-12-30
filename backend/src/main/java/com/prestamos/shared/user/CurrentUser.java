package com.prestamos.shared.user;

/** Identifica al colaborador que hace la petición, para dejar constancia de quién realiza cada operación */
public interface CurrentUser {

    /** Identificador en app_user. Lo crea si no existe. */
    long id();
}
