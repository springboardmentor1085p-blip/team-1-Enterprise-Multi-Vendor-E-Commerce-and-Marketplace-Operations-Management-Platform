package com.karthi.ecommerce.DTO;

import java.math.BigDecimal;
import java.util.List;

import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

@Data
public class ProductRequestDto {

    @NotBlank(message = "Product name is required")
    private String name;

    private String description;

    @NotNull(message = "Category ID is required")
    private Long categoryId;

    private Long brandId;

    @Valid
    private List<VariantRequestDto> variants;

    private List<String> imageUrls;

    @Data
    public static class VariantRequestDto {
        @NotBlank(message = "SKU is required")
        private String sku;

        private String variantName;

        private String attributesJson;

        @NotNull(message = "Price is required")
        @DecimalMin(value = "0.01", message = "Price must be greater than zero")
        private BigDecimal price;

        @Min(value = 0, message = "Initial stock cannot be negative")
        private Integer initialStock;

        private Long warehouseId;
    }
}
