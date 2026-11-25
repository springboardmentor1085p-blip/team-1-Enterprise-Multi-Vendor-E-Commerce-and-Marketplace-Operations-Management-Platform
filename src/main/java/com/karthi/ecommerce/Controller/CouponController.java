package com.karthi.ecommerce.Controller;

import java.util.List;

import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.karthi.ecommerce.DTO.CouponRequestDto;
import com.karthi.ecommerce.DTO.CouponResponseDto;
import com.karthi.ecommerce.DTO.CouponValidateRequestDto;
import com.karthi.ecommerce.DTO.CouponValidationResponseDto;
import com.karthi.ecommerce.Model.User;
import com.karthi.ecommerce.Repository.UserRepository;
import com.karthi.ecommerce.Service.CouponService;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/coupons")
public class CouponController {

    private final CouponService couponService;
    private final UserRepository userRepository;

    public CouponController(CouponService couponService, UserRepository userRepository) {
        this.couponService = couponService;
        this.userRepository = userRepository;
    }

    @PreAuthorize("isAuthenticated()")
    @PostMapping("/validate")
    public ResponseEntity<CouponValidationResponseDto> validateCoupon(
            @AuthenticationPrincipal UserDetails userDetails,
            @Valid @RequestBody CouponValidateRequestDto request) {
        Long userId = null;
        if (userDetails != null) {
            userId = userRepository.findByEmail(userDetails.getUsername())
                    .map(User::getUserId)
                    .orElse(null);
        }
        return ResponseEntity.ok(couponService.validateCoupon(request.getCode(), request.getOrderAmount(), userId));
    }

    @GetMapping("/active")
    public ResponseEntity<List<CouponResponseDto>> getActiveCoupons() {
        return ResponseEntity.ok(couponService.getActiveCoupons());
    }

    @PreAuthorize("hasAuthority('ROLE_ADMIN')")
    @GetMapping
    public ResponseEntity<List<CouponResponseDto>> getAllCoupons() {
        return ResponseEntity.ok(couponService.getAllCoupons());
    }

    @PreAuthorize("hasAuthority('ROLE_ADMIN')")
    @PostMapping
    public ResponseEntity<CouponResponseDto> createCoupon(@Valid @RequestBody CouponRequestDto request) {
        return ResponseEntity.ok(couponService.createCoupon(request));
    }

    @PreAuthorize("hasAuthority('ROLE_ADMIN')")
    @PatchMapping("/{couponId}/toggle")
    public ResponseEntity<CouponResponseDto> toggleCoupon(@PathVariable Long couponId) {
        return ResponseEntity.ok(couponService.toggleCoupon(couponId));
    }
}
