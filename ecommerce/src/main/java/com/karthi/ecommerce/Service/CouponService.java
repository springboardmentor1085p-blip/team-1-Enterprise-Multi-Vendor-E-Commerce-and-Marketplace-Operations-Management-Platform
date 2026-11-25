package com.karthi.ecommerce.Service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.OffsetDateTime;
import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.karthi.ecommerce.DTO.CouponRequestDto;
import com.karthi.ecommerce.DTO.CouponResponseDto;
import com.karthi.ecommerce.DTO.CouponValidationResponseDto;
import com.karthi.ecommerce.Model.Coupon;
import com.karthi.ecommerce.Model.CouponUsage;
import com.karthi.ecommerce.Model.Order;
import com.karthi.ecommerce.Model.User;
import com.karthi.ecommerce.Repository.CouponRepository;
import com.karthi.ecommerce.Repository.CouponUsageRepository;

/**
 * Handles coupon validation, discount calculation, redemption tracking, and admin CRUD.
 */
@Service
public class CouponService {

    private static final BigDecimal HUNDRED = new BigDecimal("100");

    private final CouponRepository couponRepository;
    private final CouponUsageRepository couponUsageRepository;

    public CouponService(CouponRepository couponRepository,
                         CouponUsageRepository couponUsageRepository) {
        this.couponRepository = couponRepository;
        this.couponUsageRepository = couponUsageRepository;
    }

    @Transactional(readOnly = true)
    public CouponValidationResponseDto validateCoupon(String rawCode, BigDecimal orderAmount, Long userId) {
        if (rawCode == null || rawCode.isBlank()) {
            return invalidResponse("", orderAmount, "Coupon code is required");
        }

        String code = rawCode.trim().toUpperCase();
        BigDecimal safeAmount = orderAmount != null ? orderAmount : BigDecimal.ZERO;

        Coupon coupon = couponRepository.findByCodeIgnoreCase(code).orElse(null);
        if (coupon == null) {
            return invalidResponse(code, safeAmount, "Invalid coupon code: " + code);
        }

        String eligibilityError = checkEligibility(coupon, safeAmount, userId);
        if (eligibilityError != null) {
            return invalidResponse(coupon.getCode(), safeAmount, eligibilityError);
        }

        BigDecimal discount = computeDiscount(coupon, safeAmount);
        BigDecimal finalAmount = safeAmount.subtract(discount).max(BigDecimal.ZERO).setScale(2, RoundingMode.HALF_UP);

        return CouponValidationResponseDto.builder()
                .valid(true)
                .code(coupon.getCode())
                .discountType(coupon.getDiscountType())
                .discountValue(coupon.getDiscountValue())
                .discountAmount(discount)
                .finalAmount(finalAmount)
                .message("Coupon applied! You save ₹" + discount.toPlainString())
                .build();
    }

    @Transactional(readOnly = true)
    public BigDecimal calculateDiscountOrThrow(String rawCode, BigDecimal orderAmount, Long userId) {
        CouponValidationResponseDto result = validateCoupon(rawCode, orderAmount, userId);
        if (!result.isValid()) {
            throw new IllegalArgumentException(result.getMessage());
        }
        return result.getDiscountAmount();
    }

    @Transactional
    public void recordRedemption(String rawCode, User user, Order order, BigDecimal discountApplied) {
        if (rawCode == null || rawCode.isBlank() || user == null || order == null) {
            return;
        }
        Coupon coupon = couponRepository.findByCodeIgnoreCase(rawCode.trim().toUpperCase())
                .orElseThrow(() -> new IllegalArgumentException("Coupon not found: " + rawCode));

        int used = coupon.getUsedCount() != null ? coupon.getUsedCount() : 0;
        coupon.setUsedCount(used + 1);
        couponRepository.save(coupon);

        CouponUsage usage = new CouponUsage();
        usage.setCoupon(coupon);
        usage.setUser(user);
        usage.setOrder(order);
        usage.setDiscountApplied(discountApplied != null ? discountApplied : BigDecimal.ZERO);
        couponUsageRepository.save(usage);
    }

    @Transactional(readOnly = true)
    public List<CouponResponseDto> getActiveCoupons() {
        OffsetDateTime now = OffsetDateTime.now();
        return couponRepository.findByIsActiveTrue().stream()
                .filter(c -> c.getValidFrom() == null || !now.isBefore(c.getValidFrom()))
                .filter(c -> c.getValidUntil() == null || !now.isAfter(c.getValidUntil()))
                .filter(c -> c.getUsageLimit() == null || (c.getUsedCount() != null ? c.getUsedCount() : 0) < c.getUsageLimit())
                .map(this::toDto)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<CouponResponseDto> getAllCoupons() {
        return couponRepository.findAll().stream().map(this::toDto).toList();
    }

    @Transactional
    public CouponResponseDto createCoupon(CouponRequestDto dto) {
        String normalizedCode = dto.getCode().trim().toUpperCase();
        if (couponRepository.findByCodeIgnoreCase(normalizedCode).isPresent()) {
            throw new IllegalArgumentException("Coupon code already exists: " + normalizedCode);
        }

        String type = dto.getDiscountType() != null ? dto.getDiscountType().trim().toUpperCase() : "PERCENTAGE";
        if (!"PERCENTAGE".equals(type) && !"FIXED".equals(type)) {
            throw new IllegalArgumentException("Discount type must be PERCENTAGE or FIXED");
        }

        Coupon coupon = new Coupon();
        coupon.setCode(normalizedCode);
        coupon.setDescription(dto.getDescription());
        coupon.setDiscountType(type);
        coupon.setDiscountValue(dto.getDiscountValue());
        coupon.setMinOrderAmount(dto.getMinOrderAmount() != null ? dto.getMinOrderAmount() : BigDecimal.ZERO);
        coupon.setMaxDiscountAmount(dto.getMaxDiscountAmount());
        coupon.setUsageLimit(dto.getUsageLimit());
        coupon.setPerUserLimit(dto.getPerUserLimit() != null ? dto.getPerUserLimit() : 1);
        coupon.setValidFrom(dto.getValidFrom());
        coupon.setValidUntil(dto.getValidUntil());
        coupon.setActive(dto.getIsActive() == null || dto.getIsActive());

        return toDto(couponRepository.save(coupon));
    }

    @Transactional
    public CouponResponseDto toggleCoupon(Long couponId) {
        Coupon coupon = couponRepository.findById(couponId)
                .orElseThrow(() -> new IllegalArgumentException("Coupon not found: " + couponId));
        coupon.setActive(!coupon.isActive());
        return toDto(couponRepository.save(coupon));
    }

    private String checkEligibility(Coupon coupon, BigDecimal orderAmount, Long userId) {
        if (!coupon.isActive()) {
            return "Coupon is currently inactive";
        }
        OffsetDateTime now = OffsetDateTime.now();
        if (coupon.getValidFrom() != null && now.isBefore(coupon.getValidFrom())) {
            return "Coupon is not valid yet";
        }
        if (coupon.getValidUntil() != null && now.isAfter(coupon.getValidUntil())) {
            return "Coupon has expired";
        }
        BigDecimal minAmount = coupon.getMinOrderAmount() != null ? coupon.getMinOrderAmount() : BigDecimal.ZERO;
        if (orderAmount.compareTo(minAmount) < 0) {
            return "Minimum order amount of ₹" + minAmount.toPlainString() + " required";
        }
        int used = coupon.getUsedCount() != null ? coupon.getUsedCount() : 0;
        if (coupon.getUsageLimit() != null && used >= coupon.getUsageLimit()) {
            return "Coupon usage limit has been reached";
        }
        if (userId != null && coupon.getPerUserLimit() != null) {
            long userUsage = couponUsageRepository.countByCoupon_CouponIdAndUser_UserId(coupon.getCouponId(), userId);
            if (userUsage >= coupon.getPerUserLimit()) {
                return "You have already used this coupon";
            }
        }
        return null;
    }

    private BigDecimal computeDiscount(Coupon coupon, BigDecimal orderAmount) {
        BigDecimal value = coupon.getDiscountValue() != null ? coupon.getDiscountValue() : BigDecimal.ZERO;
        BigDecimal discount;
        if ("PERCENTAGE".equalsIgnoreCase(coupon.getDiscountType())) {
            discount = orderAmount.multiply(value).divide(HUNDRED, 2, RoundingMode.HALF_UP);
            if (coupon.getMaxDiscountAmount() != null && discount.compareTo(coupon.getMaxDiscountAmount()) > 0) {
                discount = coupon.getMaxDiscountAmount();
            }
        } else {
            discount = value;
        }
        return discount.min(orderAmount).max(BigDecimal.ZERO).setScale(2, RoundingMode.HALF_UP);
    }

    private CouponValidationResponseDto invalidResponse(String code, BigDecimal orderAmount, String message) {
        BigDecimal safe = orderAmount != null ? orderAmount.setScale(2, RoundingMode.HALF_UP) : BigDecimal.ZERO;
        return CouponValidationResponseDto.builder()
                .valid(false)
                .code(code)
                .discountAmount(BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP))
                .finalAmount(safe)
                .message(message)
                .build();
    }

    private CouponResponseDto toDto(Coupon c) {
        return CouponResponseDto.builder()
                .couponId(c.getCouponId())
                .code(c.getCode())
                .description(c.getDescription())
                .discountType(c.getDiscountType())
                .discountValue(c.getDiscountValue())
                .minOrderAmount(c.getMinOrderAmount())
                .maxDiscountAmount(c.getMaxDiscountAmount())
                .usageLimit(c.getUsageLimit())
                .usedCount(c.getUsedCount())
                .perUserLimit(c.getPerUserLimit())
                .validFrom(c.getValidFrom())
                .validUntil(c.getValidUntil())
                .isActive(c.isActive())
                .build();
    }
}
