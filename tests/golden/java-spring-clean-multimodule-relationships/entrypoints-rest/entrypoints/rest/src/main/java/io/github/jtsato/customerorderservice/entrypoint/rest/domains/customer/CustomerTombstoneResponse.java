package io.github.jtsato.customerorderservice.entrypoint.rest.domains.customer;

import io.github.jtsato.customerorderservice.core.domains.customer.model.CustomerTombstone;
import java.time.Instant;
import java.util.UUID;

import io.swagger.v3.oas.annotations.media.Schema;
@Schema(description = "CustomerTombstone response")
public record CustomerTombstoneResponse(
    @Schema(description = "Customer id.") UUID id,
    @Schema(description = "Customer name.") String name,
    @Schema(description = "Customer email.") String email,
    @Schema(description = "Customer deletion timestamp.") Instant deletedAt
) {
    public static CustomerTombstoneResponse from(CustomerTombstone customerTombstone) {
        return new CustomerTombstoneResponse(
            customerTombstone.getId(),
            customerTombstone.getName(),
            customerTombstone.getEmail(),
            customerTombstone.getDeletedAt()
        );
    }
}
