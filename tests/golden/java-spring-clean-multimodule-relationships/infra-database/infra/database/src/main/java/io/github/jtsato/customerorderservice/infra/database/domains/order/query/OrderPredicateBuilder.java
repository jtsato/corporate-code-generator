package io.github.jtsato.customerorderservice.infra.database.domains.order.query;

import com.querydsl.core.types.dsl.BooleanExpression;
import io.github.jtsato.customerorderservice.core.common.exception.FieldViolation;
import io.github.jtsato.customerorderservice.core.common.exception.ValidationException;
import io.github.jtsato.customerorderservice.infra.database.domains.order.entity.QOrderEntity;
import java.util.List;
import java.util.UUID;
import java.math.BigDecimal;


public final class OrderPredicateBuilder {
    private static final QOrderEntity ENTITY = QOrderEntity.orderEntity;
    private OrderPredicateBuilder() {
    }
    public static BooleanExpression idEquals(UUID id) { if (id == null) throw new ValidationException(List.of(new FieldViolation("id", "common.querydsl.order.id.required", "Order id is required."))); return ENTITY.id.eq(id); }
    public static BooleanExpression totalEquals(BigDecimal total) { if (total == null) throw new ValidationException(List.of(new FieldViolation("total", "common.querydsl.order.total.required", "Order total is required."))); return ENTITY.total.eq(total); }
    public static BooleanExpression statusEquals(String status) { if (status == null) throw new ValidationException(List.of(new FieldViolation("status", "common.querydsl.order.status.required", "Order status is required."))); return ENTITY.status.eq(status); }

}
