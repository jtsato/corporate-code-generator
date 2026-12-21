package io.github.jtsato.customerorderservice.core.domains.order.usecase.find;

import io.github.jtsato.customerorderservice.core.domains.order.model.Order;
import io.github.jtsato.customerorderservice.core.domains.order.model.OrderTombstone;
import java.util.UUID;

public interface FindDeletedOrderByIdUseCase {
    OrderTombstone execute(UUID id);
}
