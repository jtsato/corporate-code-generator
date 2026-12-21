package io.github.jtsato.customerorderservice.infra.database.domains.customer.query;

import com.querydsl.core.types.dsl.BooleanExpression;
import io.github.jtsato.customerorderservice.core.common.exception.FieldViolation;
import io.github.jtsato.customerorderservice.core.common.exception.ValidationException;
import io.github.jtsato.customerorderservice.infra.database.domains.customer.entity.QCustomerEntity;
import java.util.List;
import java.util.UUID;


public final class CustomerPredicateBuilder {
    private static final QCustomerEntity ENTITY = QCustomerEntity.customerEntity;
    private CustomerPredicateBuilder() {
    }
    public static BooleanExpression idEquals(UUID id) { if (id == null) throw new ValidationException(List.of(new FieldViolation("id", "common.querydsl.customer.id.required", "Customer id is required."))); return ENTITY.id.eq(id); }
    public static BooleanExpression nameEquals(String name) { if (name == null) throw new ValidationException(List.of(new FieldViolation("name", "common.querydsl.customer.name.required", "Customer name is required."))); return ENTITY.name.eq(name); }
    public static BooleanExpression emailEquals(String email) { if (email == null) throw new ValidationException(List.of(new FieldViolation("email", "common.querydsl.customer.email.required", "Customer email is required."))); return ENTITY.email.eq(email); }

}
