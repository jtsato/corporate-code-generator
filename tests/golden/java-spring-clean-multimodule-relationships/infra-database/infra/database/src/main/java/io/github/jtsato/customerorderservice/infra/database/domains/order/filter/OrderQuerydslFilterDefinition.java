package io.github.jtsato.customerorderservice.infra.database.domains.order.filter;

import io.github.jtsato.customerorderservice.infra.database.common.filter.*;
import io.github.jtsato.customerorderservice.core.common.filter.FilterOperator;
import io.github.jtsato.customerorderservice.infra.database.domains.order.entity.QOrderEntity;
import java.util.*;
import java.util.UUID;
import java.math.BigDecimal;


public final class OrderQuerydslFilterDefinition {
    private OrderQuerydslFilterDefinition() {
    }

    public static QuerydslFilterDefinition create() {
        var entity = QOrderEntity.orderEntity;
        var id = new LinkedHashMap<FilterOperator, QuerydslFilterFieldDefinition.Operation<UUID>>();
        id.put(FilterOperator.EQUALS, values -> entity.id.eq(values.get(0)));
        id.put(FilterOperator.NOT_EQUALS, values -> entity.id.ne(values.get(0)));
        id.put(FilterOperator.IN, values -> entity.id.in(values));
        id.put(FilterOperator.IS_NULL, values -> entity.id.isNull());
        id.put(FilterOperator.IS_NOT_NULL, values -> entity.id.isNotNull());
        var total = new LinkedHashMap<FilterOperator, QuerydslFilterFieldDefinition.Operation<BigDecimal>>();
        total.put(FilterOperator.EQUALS, values -> entity.total.eq(values.get(0)));
        total.put(FilterOperator.NOT_EQUALS, values -> entity.total.ne(values.get(0)));
        total.put(FilterOperator.GREATER_THAN, values -> entity.total.gt(values.get(0)));
        total.put(FilterOperator.GREATER_THAN_OR_EQUALS, values -> entity.total.goe(values.get(0)));
        total.put(FilterOperator.LESS_THAN, values -> entity.total.lt(values.get(0)));
        total.put(FilterOperator.LESS_THAN_OR_EQUALS, values -> entity.total.loe(values.get(0)));
        total.put(FilterOperator.IN, values -> entity.total.in(values));
        total.put(FilterOperator.IS_NULL, values -> entity.total.isNull());
        total.put(FilterOperator.IS_NOT_NULL, values -> entity.total.isNotNull());
        var status = new LinkedHashMap<FilterOperator, QuerydslFilterFieldDefinition.Operation<String>>();
        status.put(FilterOperator.EQUALS, values -> entity.status.eq(values.get(0)));
        status.put(FilterOperator.NOT_EQUALS, values -> entity.status.ne(values.get(0)));
        status.put(FilterOperator.CONTAINS, values -> entity.status.contains(values.get(0)));
        status.put(FilterOperator.STARTS_WITH, values -> entity.status.startsWith(values.get(0)));
        status.put(FilterOperator.ENDS_WITH, values -> entity.status.endsWith(values.get(0)));
        status.put(FilterOperator.IN, values -> entity.status.in(values));
        status.put(FilterOperator.IS_NULL, values -> entity.status.isNull());
        status.put(FilterOperator.IS_NOT_NULL, values -> entity.status.isNotNull());
        var customerId = new LinkedHashMap<FilterOperator, QuerydslFilterFieldDefinition.Operation<UUID>>();
        customerId.put(FilterOperator.EQUALS, values -> entity.customer.id.eq(values.get(0)));
        customerId.put(FilterOperator.NOT_EQUALS, values -> entity.customer.id.ne(values.get(0)));
        customerId.put(FilterOperator.IN, values -> entity.customer.id.in(values));
        customerId.put(FilterOperator.IS_NULL, values -> entity.customer.id.isNull());
        customerId.put(FilterOperator.IS_NOT_NULL, values -> entity.customer.id.isNotNull());
        return QuerydslFilterDefinition.of(List.of(QuerydslFilterFieldDefinition.of("id", UUID.class, id), QuerydslFilterFieldDefinition.of("total", BigDecimal.class, total), QuerydslFilterFieldDefinition.of("status", String.class, status), QuerydslFilterFieldDefinition.of("customerId", UUID.class, customerId)));
    }
}
