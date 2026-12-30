package com.prestamos.payments.persistence;

import com.prestamos.shared.error.ApiException;
import com.prestamos.shared.error.ErrorCode;
import java.sql.SQLException;
import org.springframework.dao.CannotAcquireLockException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

/** Reserva una clave de idempotencia hasta el fin de la transacción, porque puede estar en dos tablas */
@Component
public class IdempotencyLock {

    static final int TIMEOUT_MILLIS = 5000;

    private static final int TIMED_OUT = -1;
    private static final int DEADLOCK_VICTIM = -3;
    private static final int DEADLOCK_ERROR = 1205;

    // El controlador usa transacciones implícitas, que solo empiezan al leer o escribir una tabla.
    private static final String ACQUIRE = """
            SET NOCOUNT ON;
            DECLARE @result INT, @started INT;
            SELECT TOP (1) @started = 1 FROM app_user;
            EXEC @result = sp_getapplock @Resource = ?, @LockMode = 'Exclusive', @LockOwner = 'Transaction',
                @LockTimeout = ?;
            SELECT @result;
            """;

    private final JdbcTemplate jdbc;

    IdempotencyLock(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    /** Debe ser el primer bloqueo de la operación, para que todas sigan el mismo orden. */
    @Transactional(propagation = Propagation.MANDATORY)
    public void acquire(String idempotencyKey) {
        Integer result = jdbc.queryForObject(ACQUIRE, Integer.class, "payment-key:" + idempotencyKey, TIMEOUT_MILLIS);
        if (result != null && result >= 0) {
            return;
        }
        if (result != null && result == TIMED_OUT) {
            // Sin reintento, porque quien llama ya esperó y puede repetir la petición con la misma clave.
            throw new ApiException(ErrorCode.VERSION_CONFLICT);
        }
        if (result != null && result == DEADLOCK_VICTIM) {
            throw new CannotAcquireLockException("Interbloqueo al reservar la clave",
                    new SQLException("Interbloqueo", "40001", DEADLOCK_ERROR));
        }
        throw new IllegalStateException("sp_getapplock devolvió " + result);
    }
}
