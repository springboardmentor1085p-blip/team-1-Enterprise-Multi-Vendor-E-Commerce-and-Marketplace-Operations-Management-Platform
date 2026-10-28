
package com.karthi.ecommerce.Service;

import java.util.List;

import org.springframework.stereotype.Service;

import com.karthi.ecommerce.Model.Order;
import com.karthi.ecommerce.Repository.OrderRepository;

@Service
public class ReportService {

    private final OrderRepository orderRepository;

    public ReportService(OrderRepository orderRepository) {
        this.orderRepository = orderRepository;
    }

    public String generateOrderCsv() {

        List<Order> orders = orderRepository.findAll();

        StringBuilder csv = new StringBuilder();

        csv.append("Order ID,Order Number,Status,Subtotal,Discount,Tax,Shipping Fee,Grand Total,Placed At\n");

        for (Order order : orders) {
            csv.append(order.getOrderId()).append(",")
               .append(escapeCsv(order.getOrderNumber())).append(",")
               .append(order.getStatus()).append(",")
               .append(order.getSubtotal()).append(",")
               .append(order.getDiscount()).append(",")
               .append(order.getTax()).append(",")
               .append(order.getShippingFee()).append(",")
               .append(order.getGrandTotal()).append(",")
               .append(order.getPlacedAt())
               .append("\n");
        }

        return csv.toString();
    }

    private String escapeCsv(String value) {
        if (value == null) {
            return "";
        }

        return "\"" + value.replace("\"", "\"\"") + "\"";
    }
}
