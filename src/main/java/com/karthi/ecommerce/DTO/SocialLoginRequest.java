package com.karthi.ecommerce.DTO;

import jakarta.validation.constraints.NotBlank;

public record SocialLoginRequest(@NotBlank String idToken) {}
