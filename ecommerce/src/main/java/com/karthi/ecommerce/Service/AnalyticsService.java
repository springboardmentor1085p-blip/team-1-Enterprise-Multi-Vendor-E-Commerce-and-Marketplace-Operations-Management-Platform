
package com.karthi.ecommerce.Service;

import java.math.BigDecimal;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import org.springframework.stereotype.Service;

import com.karthi.Enum.OrderStatus;
import com.karthi.ecommerce.Model.Order;
import com.karthi.ecommerce.Repository.OrderRepository;

@Service
public class AnalyticsService {

    private final OrderRepository orderRepository;

    public AnalyticsService(OrderRepository orderRepository) {
        this.orderRepository = orderRepository;
    }

    public Map<String, Object> getOrderAnalytics() {

        List<Order> orders = orderRepository.findAll();

        long totalOrders = orders.size();

        BigDecimal totalSales = orders.stream()
                .filter(order -> order.getStatus() != OrderStatus.CANCELLED
                        && order.getStatus() != OrderStatus.REFUNDED)
                .map(Order::getGrandTotal)
                .filter(total -> total != null)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        Map<String, Long> statusCounts = new LinkedHashMap<>();

        for (OrderStatus status : OrderStatus.values()) {
            long count = orders.stream()
                    .filter(order -> order.getStatus() == status)
                    .count();

            statusCounts.put(status.name(), count);
        }

        Map<String, Object> analytics = new LinkedHashMap<>();
        analytics.put("totalOrders", totalOrders);
        analytics.put("totalSales", totalSales);
        analytics.put("ordersByStatus", statusCounts);

        return analytics;
    }
}
