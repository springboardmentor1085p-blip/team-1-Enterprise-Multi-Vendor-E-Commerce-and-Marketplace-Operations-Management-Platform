package com.karthi.ecommerce.DTO;

import java.math.BigDecimal;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

@Data
public class RefundRequestDto {

    @NotNull(message = "Order ID is required")
    private Long orderId;

    private Long orderItemId;

    @DecimalMin(value = "0.01", message = "Refund amount must be positive")
    private BigDecimal amount;

    @NotBlank(message = "Refund reason is required")
    private String reason;
}
