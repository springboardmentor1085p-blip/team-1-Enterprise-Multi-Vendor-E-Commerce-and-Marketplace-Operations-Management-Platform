package com.karthi.ecommerce.Service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.karthi.ecommerce.DTO.ProductReviewRequestDto;
import com.karthi.ecommerce.DTO.ProductReviewResponseDto;
import com.karthi.ecommerce.Model.Product;
import com.karthi.ecommerce.Model.ProductReview;
import com.karthi.ecommerce.Model.User;
import com.karthi.ecommerce.Repository.OrderItemRepository;
import com.karthi.ecommerce.Repository.ProductRepository;
import com.karthi.ecommerce.Repository.ProductReviewRepository;
import com.karthi.ecommerce.Repository.UserRepository;

@Service
public class ReviewService {
    private final ProductReviewRepository reviewRepository;
    private final ProductRepository productRepository;
    private final UserRepository userRepository;
    private final OrderItemRepository orderItemRepository;

    public ReviewService(ProductReviewRepository reviewRepository, ProductRepository productRepository,
                         UserRepository userRepository, OrderItemRepository orderItemRepository) {
        this.reviewRepository = reviewRepository;
        this.productRepository = productRepository;
        this.userRepository = userRepository;
        this.orderItemRepository = orderItemRepository;
    }

    @Transactional(readOnly = true)
    public List<ProductReviewResponseDto> getProductReviews(Long productId) {
        if (!productRepository.existsById(productId)) throw new IllegalArgumentException("Product not found");
        return reviewRepository.findByProduct_ProductIdOrderByCreatedAtDesc(productId).stream().map(this::map).toList();
    }

    @Transactional
    public ProductReviewResponseDto save(Long productId, Long userId, ProductReviewRequestDto request) {
        Product product = productRepository.findById(productId)
                .orElseThrow(() -> new IllegalArgumentException("Product not found"));
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new IllegalArgumentException("User not found"));
        if (!orderItemRepository.hasUserPurchasedProduct(userId, productId)) {
            throw new IllegalStateException("Only verified purchasers can review this product");
        }
        ProductReview review = reviewRepository.findByProduct_ProductIdAndUser_UserId(productId, userId)
                .orElseGet(ProductReview::new);
        review.setProduct(product);
        review.setUser(user);
        review.setRating(request.rating());
        review.setComment(request.comment().trim());
        ProductReview saved = reviewRepository.save(review);
        refreshRating(product);
        return map(saved);
    }

    private void refreshRating(Product product) {
        List<ProductReview> reviews = reviewRepository.findByProduct_ProductId(product.getProductId());
        BigDecimal average = reviews.isEmpty() ? BigDecimal.ZERO : reviews.stream()
                .map(r -> BigDecimal.valueOf(r.getRating())).reduce(BigDecimal.ZERO, BigDecimal::add)
                .divide(BigDecimal.valueOf(reviews.size()), 2, RoundingMode.HALF_UP);
        product.setAverageRating(average);
        product.setReviewCount(reviews.size());
        productRepository.save(product);
    }

    private ProductReviewResponseDto map(ProductReview review) {
        return new ProductReviewResponseDto(review.getReviewId(), review.getProduct().getProductId(),
                review.getUser().getUserId(), review.getUser().getFullName(), review.getRating(),
                review.getComment(), review.getCreatedAt());
    }
}
