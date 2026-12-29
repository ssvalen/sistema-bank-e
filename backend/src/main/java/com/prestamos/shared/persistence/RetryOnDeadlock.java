package com.prestamos.shared.persistence;

import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;
import java.lang.reflect.Method;
import org.hibernate.exception.LockAcquisitionException;
import org.springframework.dao.PessimisticLockingFailureException;
import org.springframework.resilience.annotation.Retryable;
import org.springframework.resilience.retry.MethodRetryPredicate;

/** Repite la transacción completa si SQL Server la eligió como víctima de un interbloqueo. */
@Target({ElementType.TYPE, ElementType.METHOD})
@Retention(RetentionPolicy.RUNTIME)
@Retryable(predicate = RetryOnDeadlock.DeadlockVictim.class, maxRetries = 5, delay = 50, jitter = 50)
public @interface RetryOnDeadlock {

    // Al leer una colección diferida, Spring no traduce la excepción de Hibernate.
    class DeadlockVictim implements MethodRetryPredicate {

        @Override
        public boolean shouldRetry(Method method, Throwable throwable) {
            return isCauseOf(throwable);
        }

        public static boolean isCauseOf(Throwable throwable) {
            for (Throwable t = throwable; t != null; t = t.getCause()) {
                if (t instanceof PessimisticLockingFailureException || t instanceof LockAcquisitionException) {
                    return true;
                }
            }
            return false;
        }
    }
}
