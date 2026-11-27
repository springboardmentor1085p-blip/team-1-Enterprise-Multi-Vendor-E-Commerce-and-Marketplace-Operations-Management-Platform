package com.karthi.ecommerce.Repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import com.karthi.ecommerce.Model.OrderItem;

@Repository
public interface OrderItemRepository extends JpaRepository<OrderItem, Long> {
    List<OrderItem> findByOrder_OrderId(Long orderId);
    List<OrderItem> findByVendor_VendorId(Long vendorId);
    List<OrderItem> findByVendor_VendorIdOrderByOrder_PlacedAtDesc(Long vendorId);

    @Query("SELECT COUNT(oi) > 0 FROM OrderItem oi " +
           "WHERE oi.order.user.userId = :userId " +
           "AND oi.variant.product.productId = :productId " +
           "AND oi.order.status IN (com.karthi.ecommerce.Enum.OrderStatus.CONFIRMED, " +
           "com.karthi.ecommerce.Enum.OrderStatus.PROCESSING, " +
           "com.karthi.ecommerce.Enum.OrderStatus.SHIPPED, " +
           "com.karthi.ecommerce.Enum.OrderStatus.DELIVERED)")
    boolean hasUserPurchasedProduct(@Param("userId") Long userId, @Param("productId") Long productId);
}
