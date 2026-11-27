package com.karthi.ecommerce.DTO;

import java.time.OffsetDateTime;

public record ProductReviewResponseDto(Long reviewId, Long productId, Long userId, String customerName,
                                       int rating, String comment, OffsetDateTime createdAt) {}
