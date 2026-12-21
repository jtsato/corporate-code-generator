package io.github.jtsato.customerorderservice.infra.database.domains.customer.filter;

import io.github.jtsato.customerorderservice.infra.database.common.filter.*;
import io.github.jtsato.customerorderservice.core.common.filter.FilterOperator;
import io.github.jtsato.customerorderservice.infra.database.domains.customer.entity.QCustomerEntity;
import java.util.*;
import java.util.UUID;


public final class CustomerQuerydslFilterDefinition {
    private CustomerQuerydslFilterDefinition() {
    }

    public static QuerydslFilterDefinition create() {
        var entity = QCustomerEntity.customerEntity;
        var id = new LinkedHashMap<FilterOperator, QuerydslFilterFieldDefinition.Operation<UUID>>();
        id.put(FilterOperator.EQUALS, values -> entity.id.eq(values.get(0)));
        id.put(FilterOperator.NOT_EQUALS, values -> entity.id.ne(values.get(0)));
        id.put(FilterOperator.IN, values -> entity.id.in(values));
        id.put(FilterOperator.IS_NULL, values -> entity.id.isNull());
        id.put(FilterOperator.IS_NOT_NULL, values -> entity.id.isNotNull());
        var name = new LinkedHashMap<FilterOperator, QuerydslFilterFieldDefinition.Operation<String>>();
        name.put(FilterOperator.EQUALS, values -> entity.name.eq(values.get(0)));
        name.put(FilterOperator.NOT_EQUALS, values -> entity.name.ne(values.get(0)));
        name.put(FilterOperator.CONTAINS, values -> entity.name.contains(values.get(0)));
        name.put(FilterOperator.STARTS_WITH, values -> entity.name.startsWith(values.get(0)));
        name.put(FilterOperator.ENDS_WITH, values -> entity.name.endsWith(values.get(0)));
        name.put(FilterOperator.IN, values -> entity.name.in(values));
        name.put(FilterOperator.IS_NULL, values -> entity.name.isNull());
        name.put(FilterOperator.IS_NOT_NULL, values -> entity.name.isNotNull());
        var email = new LinkedHashMap<FilterOperator, QuerydslFilterFieldDefinition.Operation<String>>();
        email.put(FilterOperator.EQUALS, values -> entity.email.eq(values.get(0)));
        email.put(FilterOperator.NOT_EQUALS, values -> entity.email.ne(values.get(0)));
        email.put(FilterOperator.CONTAINS, values -> entity.email.contains(values.get(0)));
        email.put(FilterOperator.STARTS_WITH, values -> entity.email.startsWith(values.get(0)));
        email.put(FilterOperator.ENDS_WITH, values -> entity.email.endsWith(values.get(0)));
        email.put(FilterOperator.IN, values -> entity.email.in(values));
        email.put(FilterOperator.IS_NULL, values -> entity.email.isNull());
        email.put(FilterOperator.IS_NOT_NULL, values -> entity.email.isNotNull());
        return QuerydslFilterDefinition.of(List.of(QuerydslFilterFieldDefinition.of("id", UUID.class, id), QuerydslFilterFieldDefinition.of("name", String.class, name), QuerydslFilterFieldDefinition.of("email", String.class, email)));
    }
}
