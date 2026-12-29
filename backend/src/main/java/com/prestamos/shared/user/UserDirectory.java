package com.prestamos.shared.user;

/** Consulta el nombre visible de un colaborador a partir de su identificador */
public interface UserDirectory {

    String displayName(long userId);
}
