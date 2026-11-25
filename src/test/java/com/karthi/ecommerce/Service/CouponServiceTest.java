package com.karthi.ecommerce.Service;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.Optional;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import com.karthi.ecommerce.DTO.CouponValidationResponseDto;
import com.karthi.ecommerce.Model.Coupon;
import com.karthi.ecommerce.Model.CouponUsage;
import com.karthi.ecommerce.Model.Order;
import com.karthi.ecommerce.Model.User;
import com.karthi.ecommerce.Repository.CouponRepository;
import com.karthi.ecommerce.Repository.CouponUsageRepository;

@ExtendWith(MockitoExtension.class)
class CouponServiceTest {

    @Mock
    private CouponRepository couponRepository;

    @Mock
    private CouponUsageRepository couponUsageRepository;

    @InjectMocks
    private CouponService couponService;

    private Coupon welcome10;
    private Coupon save200;

    @BeforeEach
    void setUp() {
        welcome10 = new Coupon();
        welcome10.setCouponId(1L);
        welcome10.setCode("WELCOME10");
        welcome10.setDiscountType("PERCENTAGE");
        welcome10.setDiscountValue(new BigDecimal("10.00"));
        welcome10.setMinOrderAmount(BigDecimal.ZERO);
        welcome10.setMaxDiscountAmount(new BigDecimal("500.00"));
        welcome10.setPerUserLimit(5);
        welcome10.setUsedCount(0);
        welcome10.setActive(true);

        save200 = new Coupon();
        save200.setCouponId(2L);
        save200.setCode("SAVE200");
        save200.setDiscountType("FIXED");
        save200.setDiscountValue(new BigDecimal("200.00"));
        save200.setMinOrderAmount(new BigDecimal("999.00"));
        save200.setPerUserLimit(1);
        save200.setUsedCount(0);
        save200.setActive(true);
    }

    @Test
    void validateCoupon_percentageWithCap_returnsCappedDiscount() {
        when(couponRepository.findByCodeIgnoreCase("WELCOME10")).thenReturn(Optional.of(welcome10));
        when(couponUsageRepository.countByCoupon_CouponIdAndUser_UserId(1L, 10L)).thenReturn(0L);

        CouponValidationResponseDto res = couponService.validateCoupon("welcome10", new BigDecimal("10000.00"), 10L);

        assertTrue(res.isValid());
        assertEquals("WELCOME10", res.getCode());
        assertEquals(new BigDecimal("500.00"), res.getDiscountAmount());
        assertEquals(new BigDecimal("9500.00"), res.getFinalAmount());
    }

    @Test
    void validateCoupon_fixedBelowMinOrder_returnsInvalid() {
        when(couponRepository.findByCodeIgnoreCase("SAVE200")).thenReturn(Optional.of(save200));

        CouponValidationResponseDto res = couponService.validateCoupon("SAVE200", new BigDecimal("500.00"), 10L);

        assertFalse(res.isValid());
        assertEquals(new BigDecimal("0.00"), res.getDiscountAmount());
        assertTrue(res.getMessage().contains("Minimum order amount"));
    }

    @Test
    void validateCoupon_expired_returnsInvalid() {
        save200.setValidUntil(OffsetDateTime.now().minusDays(1));
        when(couponRepository.findByCodeIgnoreCase("SAVE200")).thenReturn(Optional.of(save200));

        CouponValidationResponseDto res = couponService.validateCoupon("SAVE200", new BigDecimal("1500.00"), 10L);

        assertFalse(res.isValid());
        assertEquals("Coupon has expired", res.getMessage());
    }

    @Test
    void validateCoupon_perUserLimitReached_returnsInvalid() {
        when(couponRepository.findByCodeIgnoreCase("SAVE200")).thenReturn(Optional.of(save200));
        when(couponUsageRepository.countByCoupon_CouponIdAndUser_UserId(2L, 10L)).thenReturn(1L);

        CouponValidationResponseDto res = couponService.validateCoupon("SAVE200", new BigDecimal("1500.00"), 10L);

        assertFalse(res.isValid());
        assertEquals("You have already used this coupon", res.getMessage());
    }

    @Test
    void recordRedemption_incrementsUsedCountAndSavesUsage() {
        when(couponRepository.findByCodeIgnoreCase("WELCOME10")).thenReturn(Optional.of(welcome10));

        User user = new User();
        user.setUserId(10L);
        Order order = new Order();
        order.setOrderId(99L);

        couponService.recordRedemption("WELCOME10", user, order, new BigDecimal("100.00"));

        assertEquals(1, welcome10.getUsedCount());
        verify(couponRepository).save(welcome10);
        verify(couponUsageRepository).save(any(CouponUsage.class));
    }
}
