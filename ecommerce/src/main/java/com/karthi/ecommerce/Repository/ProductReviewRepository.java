package com.karthi.ecommerce.Repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.karthi.ecommerce.Model.ProductReview;

public interface ProductReviewRepository extends JpaRepository<ProductReview, Long> {
    List<ProductReview> findByProduct_ProductIdOrderByCreatedAtDesc(Long productId);
    Optional<ProductReview> findByProduct_ProductIdAndUser_UserId(Long productId, Long userId);
    long countByProduct_ProductId(Long productId);
    List<ProductReview> findByProduct_ProductId(Long productId);
}
