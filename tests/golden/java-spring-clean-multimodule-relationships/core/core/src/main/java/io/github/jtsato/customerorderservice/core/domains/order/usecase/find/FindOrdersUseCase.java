package io.github.jtsato.customerorderservice.core.domains.order.usecase.find;

import io.github.jtsato.customerorderservice.core.domains.order.model.Order;
import java.util.List;

public interface FindOrdersUseCase {
    List<Order> execute();
}
